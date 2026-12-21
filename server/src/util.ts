// Small shared helpers.

import { addDays, format, parseISO } from 'date-fns';

export const nowIso = (): string => new Date().toISOString();

/** Local calendar date as YYYY-MM-DD (server TZ). */
export function todayStr(d: Date = new Date()): string {
  return format(d, 'yyyy-MM-dd');
}

/** Round to n decimals, returning a number. */
export const round = (n: number, dp = 1): number => {
  const f = 10 ** dp;
  return Math.round(n * f) / f;
};

/** YYYY-MM-DD shifted by n days (calendar days — DST-safe). */
export function addDaysStr(s: string, n: number): string {
  return format(addDays(parseISO(s), n), 'yyyy-MM-dd');
}

export const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));

/** True when s is a real YYYY-MM-DD calendar day (the client's local calendar date is authoritative).
 * The shape alone is not enough: '2026-02-30' parses to Invalid Date, and every date helper
 * downstream (addDaysStr, the trend's day numbers) then throws or turns into NaN. */
export const isDayStr = (s: unknown): s is string => {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
};

/** The day a request is about: missing means today (server TZ), a real day is itself, and
 * anything else (garbage, an impossible date, a repeated query param) is null, so the route
 * can answer 400 instead of crashing or storing a day that does not exist. */
export function dayOrToday(v: unknown): string | null {
  if (v == null || v === '') return todayStr();
  return isDayStr(v) ? v : null;
}

/** Coerce to a finite number, else null (Number() turns garbage into NaN, which `|| 0` hides). */
export const finiteNum = (v: unknown): number | null => {
  if (v == null || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
};

/** Local hour of day (0-23) from the request, else null. */
export const hourOfDay = (v: unknown): number | null => {
  const n = Number(v);
  return Number.isInteger(n) && n >= 0 && n <= 23 ? n : null;
};

// Title-case a name (restaurant, etc.) so "chipotle" and "Chipotle" canonicalize to one value.
// Small connector words stay lowercase unless they're the first word.
const SMALL_WORDS = new Set(['and', 'or', 'the', 'a', 'an', 'of', 'to', 'in', 'on', 'with', 'at', 'for', 'de', 'la', 'el', 'los', 'las', 'y']);
export function titleCase(s: string): string {
  const t = (s ?? '').trim().replace(/\s+/g, ' ');
  if (!t) return t;
  return t
    .split(' ')
    .map((w, i) => {
      const lw = w.toLowerCase();
      if (i > 0 && SMALL_WORDS.has(lw)) return lw;
      return lw.charAt(0).toUpperCase() + lw.slice(1);
    })
    .join(' ');
}

/** Drop a leading restaurant name the model sometimes repeats inside an item
 * ("Shake Shack Shack Burger" + "Shake Shack" → "Shack Burger"). Case-insensitive;
 * never empties the name. Item casing is preserved (keeps "ShackBurger"). */
export function stripRestaurantPrefix(name: string, restaurant: string): string {
  const n = (name ?? '').trim();
  const r = (restaurant ?? '').trim();
  if (!n || !r) return n;
  if (n.length > r.length + 1 && n.slice(0, r.length).toLowerCase() === r.toLowerCase() && n[r.length] === ' ') {
    return n.slice(r.length).trim();
  }
  return n;
}

/** Canonical display name for an "eating out" log entry. Names are stored denormalized as
 * "Restaurant · Item": this title-cases the restaurant segment ("shake shack" → "Shake Shack")
 * and de-stutters a brand the model baked into the item. Bare names (no " · ", e.g. a
 * saved-order quick-log) are left untouched so camelCase items like "ShackBurger" survive.
 * Idempotent. */
export function cleanDiningName(name: string): string {
  const raw = (name ?? '').trim();
  const sep = raw.indexOf(' · ');
  if (sep < 0) return raw;
  const rest = titleCase(raw.slice(0, sep));
  const item = stripRestaurantPrefix(raw.slice(sep + 3).trim(), rest);
  return item ? `${rest} · ${item}` : rest;
}

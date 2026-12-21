import { Router } from 'express';
import type { DB } from '../db/index';
import { DEFAULT_SETTINGS, getSettings, setSettings, type Settings } from '../settings';
import { finiteNum, isDayStr, todayStr } from '../util';

// Keys that may be cleared (null). Every other key keeps the type of its default.
const NULLABLE = new Set<keyof Settings>(['weight_start_lb', 'weight_target_lb', 'sex', 'age', 'height_cm']);
const ENUMS: Partial<Record<keyof Settings, readonly string[]>> = { units: ['lb', 'kg'], sex: ['female', 'male'] };
// Whole numbers with a fixed range.
const INT_RANGES: Partial<Record<keyof Settings, [number, number]>> = { weigh_in_hour: [0, 23], weigh_in_weekday: [0, 6] };

/**
 * One setting from the request, checked against the type of its default. Values used to be
 * stored as sent, so a string "false" read back as truthy (switching a toggle ON) and a
 * numeric string turned the goal arithmetic into string concatenation. Numeric strings
 * are accepted as numbers; anything else of the wrong type is refused.
 */
function checkSetting(k: keyof Settings, v: unknown): { ok: true; value: unknown } | { ok: false; error: string } {
  if (v === null) return NULLABLE.has(k) ? { ok: true, value: null } : { ok: false, error: 'cannot be empty' };
  const allowed = ENUMS[k];
  if (allowed) return typeof v === 'string' && allowed.includes(v) ? { ok: true, value: v } : { ok: false, error: `must be one of ${allowed.join(', ')}` };
  const def = DEFAULT_SETTINGS[k];
  if (typeof def === 'boolean') return typeof v === 'boolean' ? { ok: true, value: v } : { ok: false, error: 'must be true or false' };
  if (typeof def === 'string') return typeof v === 'string' ? { ok: true, value: v } : { ok: false, error: 'must be text' };
  // numbers (and the nullable numeric keys, whose default is null)
  const n = typeof v === 'number' ? v : typeof v === 'string' ? finiteNum(v) : null;
  if (n == null || !Number.isFinite(n)) return { ok: false, error: 'must be a number' };
  const range = INT_RANGES[k];
  if (range && !(Number.isInteger(n) && n >= range[0] && n <= range[1])) return { ok: false, error: `must be a whole number from ${range[0]} to ${range[1]}` };
  return { ok: true, value: n };
}

export function settingsRouter(db: DB): Router {
  const r = Router();
  const keys = Object.keys(DEFAULT_SETTINGS) as (keyof Settings)[];

  r.get('/', (_req, res) => res.json(getSettings(db)));

  r.put('/', (req, res) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const partial: Partial<Settings> = {};
    for (const k of keys) {
      if (!(k in body)) continue;
      const v = checkSetting(k, body[k]);
      if (!v.ok) return res.status(400).json({ error: `${k}: ${v.error}` });
      (partial as Record<string, unknown>)[k] = v.value;
    }
    res.json(setSettings(db, partial));
  });

  // The single payload the app turns into on-device local notifications.
  r.get('/reminders', (req, res) => {
    const s = getSettings(db);
    const horizon = 21;
    const today = isDayStr(req.query.date) ? req.query.date : todayStr();
    const workouts = db
      .prepare(
        "SELECT id, title, scheduled_date, planned_minutes FROM workouts " +
          'WHERE completed_at IS NULL AND scheduled_date IS NOT NULL AND scheduled_date >= ? ORDER BY scheduled_date ASC LIMIT 40',
      )
      .all(today);
    res.json({
      weigh_in_weekday: s.weigh_in_weekday,
      weigh_in_hour: s.weigh_in_hour,
      workout_reminders: s.workout_reminders,
      horizon_days: horizon,
      workouts,
    });
  });

  return r;
}

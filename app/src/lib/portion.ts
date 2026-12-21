// portion.ts — turn a portion's absolute numbers (what the AI, a menu or a label gives) into
// the per-100 g values the food log stores. The server multiplies them back by the logged
// grams, so they must be divided by the SAME grams that get logged.

export interface PortionTotals {
  kcal: number;
  protein: number;
  carb: number;
  fat: number;
}

export interface Per100g {
  kcal_100g: number;
  protein_100g: number;
  carb_100g: number;
  fat_100g: number;
}

const r2 = (n: number): number => Math.round(n * 100) / 100;

/** Per-100 g values for a portion of `grams` grams whose totals are `t`. Kept to two decimals:
 * whole numbers per 100 g put a label's 2 g of protein per 30 g serving at 2.1 g, and a 600 g
 * plate's protein off by up to 3 g. */
export function per100g(t: PortionTotals, grams: number): Per100g {
  if (!(grams > 0)) return { kcal_100g: 0, protein_100g: 0, carb_100g: 0, fat_100g: 0 };
  const f = 100 / grams;
  return { kcal_100g: r2(t.kcal * f), protein_100g: r2(t.protein * f), carb_100g: r2(t.carb * f), fat_100g: r2(t.fat * f) };
}

/** Whole grams to log for an estimated portion, but never 0 for a real one (the server
 * refuses 0 g, so a pinch of salt made "Log all" fail). */
export function logGrams(g: number): number {
  const r = Math.round(g);
  return r > 0 ? r : g > 0 ? 1 : 0;
}

/** An AI-estimated portion → the grams and per-100 g values to log. The per-100 g values are
 * divided by the grams that are actually logged, so the logged total is the AI's total. */
export function portionToLog(p: { grams: number; kcal: number; protein_g: number; carb_g: number; fat_g: number }): Per100g & { grams: number } {
  const grams = logGrams(p.grams);
  return { grams, ...per100g({ kcal: p.kcal, protein: p.protein_g, carb: p.carb_g, fat: p.fat_g }, grams) };
}

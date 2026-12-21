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

/** Grams to log for an estimated portion: to 0.1 g, and never 0 for a real one (the server
 * refuses 0 g, and the app skipped a pinch of salt). Whole grams were too coarse: per-100 g
 * divided by 1 g for a 1.4 g portion saved an energy density 40% too high with the new food. */
export function logGrams(g: number): number {
  if (!(g > 0)) return 0;
  return Math.max(0.1, Math.round(g * 10) / 10);
}

/** An AI-estimated portion → the grams and per-100 g values to log. The per-100 g values are
 * divided by the grams that are actually logged, so the logged total is the AI's total. */
export function portionToLog(p: { grams: number; kcal: number; protein_g: number; carb_g: number; fat_g: number }): Per100g & { grams: number } {
  const grams = logGrams(p.grams);
  return { grams, ...per100g({ kcal: p.kcal, protein: p.protein_g, carb: p.carb_g, fat: p.fat_g }, grams) };
}

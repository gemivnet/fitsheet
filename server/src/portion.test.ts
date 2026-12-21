// Tests for the app's per-100 g conversion (app/src/lib/portion.ts). The app has no test
// runner of its own; the helper is plain TypeScript, so the server's suite runs it.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { per100g, portionToLog } from '../../app/src/lib/portion';
import { round } from './util';

// What POST /api/food-log stores for a row (routes/foodLog.ts).
const logged = (x: { grams: number; kcal_100g: number; protein_100g: number; carb_100g: number; fat_100g: number }) => {
  const f = x.grams / 100;
  return { kcal: round(x.kcal_100g * f, 0), protein: round(x.protein_100g * f, 1), carb: round(x.carb_100g * f, 1), fat: round(x.fat_100g * f, 1) };
};

test('an AI portion logs the calories and macros the AI gave', () => {
  // a 4.5 g spoon of oil: 40 kcal, 4.5 g fat
  const oil = portionToLog({ grams: 4.5, kcal: 40, protein_g: 0, carb_g: 0, fat_g: 4.5 });
  assert.equal(oil.grams, 4.5);
  assert.deepEqual(logged(oil), { kcal: 40, protein: 0, carb: 0, fat: 4.5 });
  // a 600 g plate: 780 kcal, 45 g protein, 81 g carb, 27 g fat
  const plate = portionToLog({ grams: 600, kcal: 780, protein_g: 45, carb_g: 81, fat_g: 27 });
  assert.deepEqual(logged(plate), { kcal: 780, protein: 45, carb: 81, fat: 27 });
});

test('the per-100 g figure saved with the food is the portion\'s real density', () => {
  // 1.4 g at 10 kcal is 714 kcal per 100 g; dividing by whole grams (1 g) gave 1000
  const x = portionToLog({ grams: 1.4, kcal: 10, protein_g: 0, carb_g: 0, fat_g: 1 });
  assert.ok(Math.abs(x.kcal_100g - 714.29) < 0.01, `kcal_100g ${x.kcal_100g}`);
  assert.equal(logged(x).kcal, 10);
});

test('a portion under half a gram still logs (the server refuses 0 g)', () => {
  const pinch = portionToLog({ grams: 0.3, kcal: 0, protein_g: 0, carb_g: 0, fat_g: 0 });
  assert.ok(pinch.grams > 0);
});

test('per100g of a label serving keeps the macros the label states', () => {
  // label: per 30 g serving, 120 kcal, 2 g protein, 22 g carb, 2.5 g fat
  const p = per100g({ kcal: 120, protein: 2, carb: 22, fat: 2.5 }, 30);
  assert.deepEqual(logged({ grams: 30, ...p }), { kcal: 120, protein: 2, carb: 22, fat: 2.5 });
  assert.deepEqual(per100g({ kcal: 100, protein: 1, carb: 1, fat: 1 }, 0), { kcal_100g: 0, protein_100g: 0, carb_100g: 0, fat_100g: 0 });
});

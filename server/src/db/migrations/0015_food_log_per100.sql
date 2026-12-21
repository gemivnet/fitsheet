-- Keep the per-100 g values a log row was entered with, so editing the amount recomputes
-- from them instead of rescaling already-rounded kcal/macros (1 g -> 100 g multiplied the
-- rounding error by 100). NULL on rows logged before this migration: those still rescale.
ALTER TABLE food_log ADD COLUMN kcal_100g REAL;
ALTER TABLE food_log ADD COLUMN protein_100g REAL;
ALTER TABLE food_log ADD COLUMN carb_100g REAL;
ALTER TABLE food_log ADD COLUMN fat_100g REAL;

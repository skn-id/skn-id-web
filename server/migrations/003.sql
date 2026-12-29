-- Keep whole-rupee legacy columns for existing verified records.
ALTER TABLE catalog ADD COLUMN price_paise INTEGER CHECK(price_paise>=0);
ALTER TABLE sources ADD COLUMN price_paise INTEGER CHECK(price_paise>=0);
ALTER TABLE sources ADD COLUMN size TEXT;
ALTER TABLE sources ADD COLUMN quantity INTEGER CHECK(quantity>0);
ALTER TABLE sources ADD COLUMN shipping TEXT;
ALTER TABLE sources ADD COLUMN note TEXT;
PRAGMA user_version=3;

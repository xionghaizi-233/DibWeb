-- up
ALTER TABLE products ADD COLUMN extra JSON NULL;

-- down
ALTER TABLE products DROP COLUMN extra;

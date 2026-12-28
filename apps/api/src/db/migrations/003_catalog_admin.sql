-- up
CREATE TABLE IF NOT EXISTS brands (
  id VARCHAR(64) NOT NULL PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  en_name VARCHAR(120) NOT NULL DEFAULT '',
  code VARCHAR(60) NOT NULL DEFAULT '',
  logo VARCHAR(500) NOT NULL DEFAULT '',
  sort_order INT NOT NULL DEFAULT 0,
  enabled TINYINT(1) NOT NULL DEFAULT 1,
  certified TINYINT(1) NOT NULL DEFAULT 0,
  shipping_rule VARCHAR(40) NOT NULL DEFAULT '全国包邮',
  description VARCHAR(500) NOT NULL DEFAULT '',
  created_at VARCHAR(32) NOT NULL,
  KEY idx_brands_order (sort_order, id),
  KEY idx_brands_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS attachment_types (
  id VARCHAR(64) NOT NULL PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  code VARCHAR(40) NOT NULL,
  description VARCHAR(300) NOT NULL DEFAULT '',
  sort_order INT NOT NULL DEFAULT 0,
  enabled TINYINT(1) NOT NULL DEFAULT 1,
  created_at VARCHAR(32) NOT NULL,
  UNIQUE KEY uk_attachment_types_code (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS product_attachments (
  id VARCHAR(64) NOT NULL PRIMARY KEY,
  product_id VARCHAR(64) NOT NULL,
  type_code VARCHAR(40) NOT NULL DEFAULT 'MANUAL',
  name VARCHAR(200) NOT NULL,
  filename VARCHAR(200) NOT NULL DEFAULT '',
  url VARCHAR(500) NOT NULL,
  mime VARCHAR(80) NOT NULL DEFAULT '',
  size INT UNSIGNED NOT NULL DEFAULT 0,
  enabled TINYINT(1) NOT NULL DEFAULT 1,
  sort_order INT NOT NULL DEFAULT 0,
  created_at VARCHAR(32) NOT NULL,
  KEY idx_attachments_product (product_id),
  KEY idx_attachments_type (type_code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS import_records (
  id VARCHAR(64) NOT NULL PRIMARY KEY,
  filename VARCHAR(200) NOT NULL,
  sheet_name VARCHAR(80) NOT NULL DEFAULT '',
  total_rows INT NOT NULL DEFAULT 0,
  success_rows INT NOT NULL DEFAULT 0,
  failed_rows INT NOT NULL DEFAULT 0,
  status VARCHAR(24) NOT NULL DEFAULT 'done',
  errors JSON NULL,
  created_at VARCHAR(32) NOT NULL,
  operator VARCHAR(64) NOT NULL DEFAULT 'admin',
  KEY idx_imports_created (created_at DESC)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS category_dictionary (
  id VARCHAR(64) NOT NULL PRIMARY KEY,
  parent_id VARCHAR(64) NULL,
  name VARCHAR(120) NOT NULL,
  level TINYINT UNSIGNED NOT NULL,
  code VARCHAR(60) NOT NULL DEFAULT '',
  description VARCHAR(300) NOT NULL DEFAULT '',
  sort_order INT NOT NULL DEFAULT 0,
  KEY idx_cat_dict_parent (parent_id),
  KEY idx_cat_dict_order (level, sort_order, id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE products
  ADD COLUMN sku_code VARCHAR(80) NOT NULL DEFAULT '',
  ADD COLUMN catalog_no VARCHAR(80) NOT NULL DEFAULT '',
  ADD COLUMN english_name VARCHAR(255) NOT NULL DEFAULT '',
  ADD COLUMN brand_id VARCHAR(64) NOT NULL DEFAULT '',
  ADD COLUMN sales_unit VARCHAR(40) NOT NULL DEFAULT '',
  ADD COLUMN spec VARCHAR(120) NOT NULL DEFAULT '',
  ADD COLUMN list_price DECIMAL(12,2) NULL,
  ADD COLUMN price_text VARCHAR(80) NOT NULL DEFAULT '',
  ADD COLUMN cas_no VARCHAR(40) NOT NULL DEFAULT '',
  ADD COLUMN stock INT NOT NULL DEFAULT 999,
  ADD COLUMN lead_time VARCHAR(40) NOT NULL DEFAULT '1周内',
  ADD COLUMN shipping_rule VARCHAR(40) NOT NULL DEFAULT '',
  ADD COLUMN recommended TINYINT(1) NOT NULL DEFAULT 0,
  ADD COLUMN promo TINYINT(1) NOT NULL DEFAULT 0,
  ADD COLUMN image_url VARCHAR(500) NOT NULL DEFAULT '',
  ADD KEY idx_products_sku (sku_code),
  ADD KEY idx_products_catalog_no (catalog_no),
  ADD KEY idx_products_brand (brand_id);

ALTER TABLE categories
  ADD COLUMN code VARCHAR(60) NOT NULL DEFAULT '',
  ADD COLUMN description VARCHAR(300) NOT NULL DEFAULT '',
  ADD COLUMN enabled TINYINT(1) NOT NULL DEFAULT 1;

-- down
DROP TABLE IF EXISTS category_dictionary;
DROP TABLE IF EXISTS import_records;
DROP TABLE IF EXISTS product_attachments;
DROP TABLE IF EXISTS attachment_types;
DROP TABLE IF EXISTS brands;
ALTER TABLE categories
  DROP COLUMN code, DROP COLUMN description, DROP COLUMN enabled;
ALTER TABLE products
  DROP INDEX idx_products_sku, DROP INDEX idx_products_catalog_no, DROP INDEX idx_products_brand,
  DROP COLUMN sku_code, DROP COLUMN catalog_no, DROP COLUMN english_name, DROP COLUMN brand_id,
  DROP COLUMN sales_unit, DROP COLUMN spec, DROP COLUMN list_price, DROP COLUMN price_text,
  DROP COLUMN cas_no, DROP COLUMN stock, DROP COLUMN lead_time, DROP COLUMN shipping_rule,
  DROP COLUMN recommended, DROP COLUMN promo, DROP COLUMN image_url;

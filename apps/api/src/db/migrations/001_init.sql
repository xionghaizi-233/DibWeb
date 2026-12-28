-- up
CREATE TABLE IF NOT EXISTS schema_migrations (
  name VARCHAR(120) NOT NULL PRIMARY KEY,
  applied_at VARCHAR(40) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS meta (
  `key` VARCHAR(80) NOT NULL PRIMARY KEY,
  value TEXT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS site_settings (
  id TINYINT UNSIGNED NOT NULL PRIMARY KEY,
  data JSON NOT NULL,
  updated_at VARCHAR(40) NOT NULL,
  CONSTRAINT chk_site_settings_id CHECK (id = 1)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS stats (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  sort_order INT NOT NULL DEFAULT 0,
  eyebrow VARCHAR(20) NOT NULL DEFAULT '',
  value DECIMAL(14,4) NOT NULL DEFAULT 0,
  decimals TINYINT UNSIGNED NOT NULL DEFAULT 0,
  suffix VARCHAR(16) NOT NULL DEFAULT '',
  label VARCHAR(120) NOT NULL,
  KEY idx_stats_order (sort_order, id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS products (
  id VARCHAR(64) NOT NULL PRIMARY KEY,
  sort_order INT NOT NULL DEFAULT 0,
  icon VARCHAR(40) NOT NULL,
  title VARCHAR(120) NOT NULL,
  carousel_summary VARCHAR(255) NOT NULL DEFAULT '',
  description TEXT NOT NULL,
  tags JSON NOT NULL,
  active TINYINT(1) NOT NULL DEFAULT 1,
  KEY idx_products_order (sort_order, id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS advantages (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  sort_order INT NOT NULL DEFAULT 0,
  title VARCHAR(120) NOT NULL,
  description VARCHAR(500) NOT NULL DEFAULT '',
  KEY idx_advantages_order (sort_order, id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS process_steps (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  sort_order INT NOT NULL DEFAULT 0,
  icon VARCHAR(40) NOT NULL,
  step_label VARCHAR(40) NOT NULL,
  title VARCHAR(120) NOT NULL,
  description VARCHAR(500) NOT NULL DEFAULT '',
  KEY idx_process_steps_order (sort_order, id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS qc_series (
  range_key VARCHAR(8) NOT NULL,
  sort_order INT NOT NULL,
  label VARCHAR(60) NOT NULL,
  value DECIMAL(8,4) NOT NULL,
  PRIMARY KEY (range_key, sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS ring_metrics (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  sort_order INT NOT NULL DEFAULT 0,
  percent DECIMAL(6,3) NOT NULL,
  title VARCHAR(120) NOT NULL,
  description VARCHAR(255) NOT NULL DEFAULT '',
  KEY idx_ring_metrics_order (sort_order, id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS certifications (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  sort_order INT NOT NULL DEFAULT 0,
  icon VARCHAR(40) NOT NULL,
  title VARCHAR(120) NOT NULL,
  description VARCHAR(500) NOT NULL DEFAULT '',
  KEY idx_certifications_order (sort_order, id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS news (
  id VARCHAR(80) NOT NULL PRIMARY KEY,
  sort_order INT NOT NULL DEFAULT 0,
  category VARCHAR(32) NOT NULL,
  date VARCHAR(10) NOT NULL,
  title VARCHAR(255) NOT NULL,
  summary VARCHAR(1000) NOT NULL DEFAULT '',
  detail TEXT NOT NULL,
  published TINYINT(1) NOT NULL DEFAULT 1,
  KEY idx_news_order (sort_order, id),
  KEY idx_news_category (category),
  KEY idx_news_date (date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS inquiries (
  id VARCHAR(40) NOT NULL PRIMARY KEY,
  created_at VARCHAR(32) NOT NULL,
  type VARCHAR(32) NOT NULL,
  name VARCHAR(80) NOT NULL,
  contact VARCHAR(120) NOT NULL,
  extra_label VARCHAR(80) NOT NULL DEFAULT '',
  extra VARCHAR(300) NOT NULL DEFAULT '',
  message TEXT NOT NULL,
  status VARCHAR(24) NOT NULL DEFAULT 'new',
  note VARCHAR(500) NOT NULL DEFAULT '',
  KEY idx_inquiries_created (created_at DESC),
  KEY idx_inquiries_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS admins (
  id TINYINT UNSIGNED NOT NULL PRIMARY KEY,
  username VARCHAR(64) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  salt VARCHAR(128) NOT NULL,
  created_at VARCHAR(40) NOT NULL,
  updated_at VARCHAR(40) NOT NULL,
  CONSTRAINT chk_admins_id CHECK (id = 1)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- down
DROP TABLE IF EXISTS admins;
DROP TABLE IF EXISTS inquiries;
DROP TABLE IF EXISTS news;
DROP TABLE IF EXISTS certifications;
DROP TABLE IF EXISTS ring_metrics;
DROP TABLE IF EXISTS qc_series;
DROP TABLE IF EXISTS process_steps;
DROP TABLE IF EXISTS advantages;
DROP TABLE IF EXISTS products;
DROP TABLE IF EXISTS stats;
DROP TABLE IF EXISTS site_settings;
DROP TABLE IF EXISTS meta;
DROP TABLE IF EXISTS schema_migrations;

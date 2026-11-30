-- Campus Store database schema (MySQL 8)
-- Matches the ER diagram (D3): 10 tables.
-- Run this whole file once in MySQL Workbench (File > Open SQL Script, then the lightning-bolt button).

CREATE DATABASE IF NOT EXISTS campus_store
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE campus_store;

-- 1. users -----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  user_id        INT AUTO_INCREMENT PRIMARY KEY,
  name           VARCHAR(100) NOT NULL,
  email          VARCHAR(150) NOT NULL UNIQUE,
  phone          VARCHAR(15),
  password_hash  VARCHAR(255) NOT NULL,
  department     VARCHAR(100),
  year           TINYINT,
  hostel         VARCHAR(100),
  profile_image  VARCHAR(500),
  role           ENUM('student', 'admin') NOT NULL DEFAULT 'student',
  is_verified    BOOLEAN NOT NULL DEFAULT FALSE,
  is_blocked     BOOLEAN NOT NULL DEFAULT FALSE,
  block_reason   VARCHAR(255),
  otp_code       VARCHAR(6),
  otp_expires_at DATETIME,
  push_token     VARCHAR(255),
  created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 2. categories --------------------------------------------------------------
CREATE TABLE IF NOT EXISTS categories (
  category_id INT AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(60) NOT NULL UNIQUE,
  icon        VARCHAR(60),
  is_active   BOOLEAN NOT NULL DEFAULT TRUE
);

-- 3. products ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS products (
  product_id     INT AUTO_INCREMENT PRIMARY KEY,
  seller_id      INT NOT NULL,
  buyer_id       INT NULL,
  category_id    INT NOT NULL,
  title          VARCHAR(120) NOT NULL,
  description    TEXT,
  price          DECIMAL(10, 2) NOT NULL CHECK (price >= 0),
  item_condition ENUM('New', 'Like new', 'Good', 'Fair') NOT NULL,
  is_negotiable  BOOLEAN NOT NULL DEFAULT FALSE,
  status         ENUM('Active', 'Reserved', 'Sold', 'Hidden', 'Expired') NOT NULL DEFAULT 'Active',
  created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (seller_id) REFERENCES users(user_id),
  FOREIGN KEY (buyer_id) REFERENCES users(user_id),
  FOREIGN KEY (category_id) REFERENCES categories(category_id),
  INDEX idx_products_status_created (status, created_at),
  FULLTEXT INDEX ft_products_search (title, description)
);

-- 4. product_images (max 5 per product, enforced in the API) -----------------
CREATE TABLE IF NOT EXISTS product_images (
  image_id   INT AUTO_INCREMENT PRIMARY KEY,
  product_id INT NOT NULL,
  image_url  VARCHAR(500) NOT NULL,
  sort_order TINYINT NOT NULL DEFAULT 0,
  FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE CASCADE
);

-- 5. wishlist ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS wishlist (
  wishlist_id INT AUTO_INCREMENT PRIMARY KEY,
  user_id     INT NOT NULL,
  product_id  INT NOT NULL,
  saved_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_wishlist (user_id, product_id),
  FOREIGN KEY (user_id) REFERENCES users(user_id),
  FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE CASCADE
);

-- 6. conversations (one per buyer per listing) -------------------------------
CREATE TABLE IF NOT EXISTS conversations (
  conversation_id INT AUTO_INCREMENT PRIMARY KEY,
  product_id      INT NOT NULL,
  buyer_id        INT NOT NULL,
  seller_id       INT NOT NULL,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_message_at DATETIME NULL,
  UNIQUE KEY uq_conversation (product_id, buyer_id),
  FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE CASCADE,
  FOREIGN KEY (buyer_id) REFERENCES users(user_id),
  FOREIGN KEY (seller_id) REFERENCES users(user_id)
);

-- 7. messages ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS messages (
  message_id      INT AUTO_INCREMENT PRIMARY KEY,
  conversation_id INT NOT NULL,
  sender_id       INT NOT NULL,
  content         TEXT NOT NULL,
  is_read         BOOLEAN NOT NULL DEFAULT FALSE,
  sent_at         DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (conversation_id) REFERENCES conversations(conversation_id) ON DELETE CASCADE,
  FOREIGN KEY (sender_id) REFERENCES users(user_id),
  INDEX idx_messages_conversation (conversation_id, sent_at)
);

-- 8. reports (a listing OR a user is reported) -------------------------------
CREATE TABLE IF NOT EXISTS reports (
  report_id    INT AUTO_INCREMENT PRIMARY KEY,
  reporter_id  INT NOT NULL,
  product_id   INT NULL,
  reported_id  INT NULL,
  reason       ENUM('Spam', 'Fake', 'Prohibited item', 'Abuse', 'Other') NOT NULL,
  note         VARCHAR(500),
  status       ENUM('Open', 'Resolved', 'Dismissed') NOT NULL DEFAULT 'Open',
  resolved_by  INT NULL,
  action_taken VARCHAR(100),
  created_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (reporter_id) REFERENCES users(user_id),
  FOREIGN KEY (product_id) REFERENCES products(product_id) ON DELETE SET NULL,
  FOREIGN KEY (reported_id) REFERENCES users(user_id),
  FOREIGN KEY (resolved_by) REFERENCES users(user_id)
  -- Rule: product_id OR reported_id must be set when a report is created.
  -- MySQL can't CHECK a column that has ON DELETE SET NULL, so the API enforces it (FR-7.1).
);

-- 9. notifications -----------------------------------------------------------
CREATE TABLE IF NOT EXISTS notifications (
  notification_id INT AUTO_INCREMENT PRIMARY KEY,
  user_id         INT NOT NULL,
  type            VARCHAR(40) NOT NULL,
  message         VARCHAR(255) NOT NULL,
  is_read         BOOLEAN NOT NULL DEFAULT FALSE,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(user_id)
);

-- 10. blocked_users ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS blocked_users (
  block_id   INT AUTO_INCREMENT PRIMARY KEY,
  blocker_id INT NOT NULL,
  blocked_id INT NOT NULL,
  blocked_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_block (blocker_id, blocked_id),
  FOREIGN KEY (blocker_id) REFERENCES users(user_id),
  FOREIGN KEY (blocked_id) REFERENCES users(user_id)
);

-- Starting categories ------------------------------------------------------------
INSERT IGNORE INTO categories (name, icon) VALUES
  ('Books', 'book'),
  ('Electronics', 'laptop'),
  ('Cycles', 'bike'),
  ('Hostel', 'bed'),
  ('Lab gear', 'flask'),
  ('Other', 'tag');

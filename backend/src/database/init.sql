-- ============================================================
-- Drive-In POS — Database Schema
-- ============================================================

-- ENUMS
CREATE TYPE user_role AS ENUM (
  'admin',
  'cashier',
  'waiter',
  'sandwiches_staff',
  'pizza_staff',
  'grills_staff'
);

CREATE TYPE order_status AS ENUM (
  'pending',
  'preparing',
  'ready',
  'paid',
  'delivered',
  'cancelled'
);

CREATE TYPE item_status AS ENUM (
  'new',
  'preparing',
  'ready'
);

CREATE TYPE department_key AS ENUM (
  'sandwiches',
  'pizza',
  'grills'
);

CREATE TYPE payment_method AS ENUM (
  'cash',
  'card',
  'apple_pay',
  'google_pay'
);

-- ============================================================
-- TABLES
-- ============================================================

CREATE TABLE departments (
  id         SERIAL PRIMARY KEY,
  key        department_key NOT NULL UNIQUE,
  name_en    VARCHAR(100) NOT NULL,
  name_ar    VARCHAR(100) NOT NULL,
  color      VARCHAR(20) DEFAULT '#6B7280',
  is_active  BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE users (
  id            SERIAL PRIMARY KEY,
  username      VARCHAR(50) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  name_en       VARCHAR(100) NOT NULL,
  name_ar       VARCHAR(100) NOT NULL,
  role          user_role NOT NULL,
  department_id INT REFERENCES departments(id) ON DELETE SET NULL,
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  last_login_at TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE products (
  id             SERIAL PRIMARY KEY,
  department_id  INT NOT NULL REFERENCES departments(id) ON DELETE RESTRICT,
  name_en        VARCHAR(150) NOT NULL,
  name_ar        VARCHAR(150) NOT NULL,
  description_en TEXT,
  description_ar TEXT,
  price          NUMERIC(10, 3) NOT NULL,
  image_url      VARCHAR(500),
  is_available   BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order     INT NOT NULL DEFAULT 0,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE product_extras (
  id            SERIAL PRIMARY KEY,
  product_id    INT REFERENCES products(id) ON DELETE CASCADE,
  name_en       VARCHAR(150) NOT NULL,
  name_ar       VARCHAR(150) NOT NULL,
  price         NUMERIC(10, 3) NOT NULL DEFAULT 0,
  is_available  BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order    INT NOT NULL DEFAULT 0,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE SEQUENCE order_number_seq START 1000;

CREATE TABLE orders (
  id           SERIAL PRIMARY KEY,
  order_number INT NOT NULL UNIQUE DEFAULT nextval('order_number_seq'),
  waiter_id    INT REFERENCES users(id) ON DELETE SET NULL,
  car_number   VARCHAR(20),
  car_color    VARCHAR(50),
  car_type     VARCHAR(50),
  customer_name VARCHAR(100),
  notes        TEXT,
  status       order_status NOT NULL DEFAULT 'pending',
  total_amount NUMERIC(10, 3) NOT NULL DEFAULT 0,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE order_items (
  id            SERIAL PRIMARY KEY,
  order_id      INT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id    INT NOT NULL REFERENCES products(id) ON DELETE RESTRICT,
  department_id INT NOT NULL REFERENCES departments(id) ON DELETE RESTRICT,
  product_name  VARCHAR(150) NOT NULL,
  quantity      INT NOT NULL DEFAULT 1,
  unit_price    NUMERIC(10, 3) NOT NULL,
  notes         TEXT,
  status        item_status NOT NULL DEFAULT 'new',
  extras_json   JSONB,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE order_item_extras (
  id             SERIAL PRIMARY KEY,
  order_item_id  INT NOT NULL REFERENCES order_items(id) ON DELETE CASCADE,
  extra_id       INT NOT NULL REFERENCES product_extras(id) ON DELETE RESTRICT,
  extra_name_en  VARCHAR(150) NOT NULL,
  extra_name_ar  VARCHAR(150) NOT NULL,
  extra_price    NUMERIC(10, 3) NOT NULL
);

CREATE TABLE payments (
  id             SERIAL PRIMARY KEY,
  order_id       INT NOT NULL UNIQUE REFERENCES orders(id) ON DELETE RESTRICT,
  cashier_id     INT REFERENCES users(id) ON DELETE SET NULL,
  amount_paid    NUMERIC(10, 3) NOT NULL,
  change_amount  NUMERIC(10, 3) NOT NULL DEFAULT 0,
  payment_method payment_method NOT NULL,
  invoice_number VARCHAR(50) UNIQUE,
  paid_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- INDEXES
-- ============================================================

CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_created_at ON orders(created_at DESC);
CREATE INDEX idx_order_items_order_id ON order_items(order_id);
CREATE INDEX idx_order_items_dept_status ON order_items(department_id, status);
CREATE INDEX idx_products_department ON products(department_id, is_available);
CREATE INDEX idx_users_role ON users(role);

-- ============================================================
-- TRIGGERS
-- ============================================================

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_departments_updated_at BEFORE UPDATE ON departments FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_products_updated_at BEFORE UPDATE ON products FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_product_extras_updated_at BEFORE UPDATE ON product_extras FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_orders_updated_at BEFORE UPDATE ON orders FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_order_items_updated_at BEFORE UPDATE ON order_items FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- ============================================================
-- SEED DATA
-- ============================================================

INSERT INTO departments (key, name_en, name_ar, color) VALUES
  ('sandwiches', 'Sandwiches', 'ساندويشات', '#F59E0B'),
  ('pizza',      'Pizza',      'بيتزا',     '#EF4444'),
  ('grills',     'Grills',     'مشويات',    '#10B981');

-- Password: admin123
INSERT INTO users (username, password_hash, name_en, name_ar, role) VALUES
  ('admin', '$2b$10$EpVBMwahmrSkiya2R.92KOnDdQHyJ0Dh7S6dElPAj7J.Kgp.cHnwS', 'Admin', 'المدير', 'admin');

-- Sample products
INSERT INTO products (department_id, name_en, name_ar, description_ar, price, sort_order) VALUES
  (1, 'Chicken Shawarma', 'شاورما دجاج', 'شاورما دجاج مع صلصة الثوم', 1.500, 1),
  (1, 'Meat Shawarma', 'شاورما لحم', 'شاورما لحم مع الخضار', 2.000, 2),
  (1, 'Falafel Sandwich', 'ساندويش فلافل', 'فلافل مقلية مع الخضار', 0.800, 3),
  (2, 'Pepperoni Pizza', 'بيتزا بيبروني', 'بيتزا بيبروني بالجبنة', 3.500, 1),
  (2, 'Margherita Pizza', 'بيتزا مرغريتا', 'بيتزا بالجبنة والطماطم', 2.800, 2),
  (2, 'Mixed Pizza', 'بيتزا مكس', 'بيتزا متنوعة بالخضار واللحم', 4.000, 3),
  (3, 'Mixed Grills', 'مشاوي مشكلة', 'تشكيلة من أفضل المشويات', 5.000, 1),
  (3, 'Grilled Chicken', 'دجاج مشوي', 'دجاج مشوي على الفحم', 3.000, 2),
  (3, 'Kofta', 'كفتة', 'كفتة لحم مشوية', 2.500, 3);

INSERT INTO product_extras (product_id, name_en, name_ar, price) VALUES
  (1, 'Extra Garlic Sauce', 'صلصة ثوم إضافية', 0.100),
  (1, 'Extra Pickles', 'مخللات إضافية', 0.100),
  (2, 'Extra Meat', 'لحم إضافي', 0.500),
  (4, 'Extra Cheese', 'جبنة إضافية', 0.300),
  (4, 'Extra Pepperoni', 'بيبروني إضافي', 0.400);

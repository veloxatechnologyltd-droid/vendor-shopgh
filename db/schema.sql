-- Vendor Shop Ghana schema. Safe to re-run (idempotent).

CREATE TABLE IF NOT EXISTS products (
  id          text PRIMARY KEY,
  name        text NOT NULL,
  description text NOT NULL DEFAULT '',
  price       numeric(10, 2) NOT NULL CHECK (price > 0),
  image_url   text NOT NULL DEFAULT '',
  active      boolean NOT NULL DEFAULT true,
  sort_order  integer NOT NULL DEFAULT 0,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS orders (
  id           text PRIMARY KEY,
  created_at   timestamptz NOT NULL DEFAULT now(),
  name         text NOT NULL,
  phone        text NOT NULL,
  location     text NOT NULL,
  product_id   text,
  product_name text NOT NULL,
  quantity     integer NOT NULL CHECK (quantity > 0),
  unit_price   numeric(10, 2) NOT NULL,
  total        numeric(12, 2) NOT NULL,
  status       text NOT NULL DEFAULT 'new'
               CHECK (status IN ('new', 'called', 'confirmed', 'delivered', 'cancelled')),
  notes        text NOT NULL DEFAULT '',
  admin_notes  text NOT NULL DEFAULT '',
  utm_source   text NOT NULL DEFAULT '',
  utm_medium   text NOT NULL DEFAULT '',
  utm_campaign text NOT NULL DEFAULT '',
  utm_content  text NOT NULL DEFAULT '',
  utm_term     text NOT NULL DEFAULT '',
  fbclid       text NOT NULL DEFAULT '',
  landing_page text NOT NULL DEFAULT ''
);

CREATE INDEX IF NOT EXISTS orders_created_at_idx ON orders (created_at DESC);
CREATE INDEX IF NOT EXISTS orders_status_idx ON orders (status, created_at DESC);

-- Cart orders: one order can hold several products.
-- items = [{ "productId", "name", "price", "quantity" }]. product_name holds a readable
-- summary ("2 × A, 1 × B"), quantity the total units, unit_price is null for mixed orders.
ALTER TABLE orders ADD COLUMN IF NOT EXISTS items jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE orders ALTER COLUMN unit_price DROP NOT NULL;

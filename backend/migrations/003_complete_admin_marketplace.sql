-- Production domain completion for admin, marketplace orders, AMIS and subscriptions.

CREATE SEQUENCE IF NOT EXISTS order_number_seq START 1;

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS active BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

ALTER TABLE farms
  ADD COLUMN IF NOT EXISTS active BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

ALTER TABLE crops
  ADD COLUMN IF NOT EXISTS active BOOLEAN NOT NULL DEFAULT TRUE,
  ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

ALTER TABLE listings
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'active',
  ADD COLUMN IF NOT EXISTS minimum_order_quantity NUMERIC(12,3) NOT NULL DEFAULT 1,
  ADD COLUMN IF NOT EXISTS delivery_charge NUMERIC(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS moderation_reason TEXT,
  ADD COLUMN IF NOT EXISTS moderated_by UUID REFERENCES users(id),
  ADD COLUMN IF NOT EXISTS moderated_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

ALTER TABLE listings DROP CONSTRAINT IF EXISTS listings_status_check;
ALTER TABLE listings ADD CONSTRAINT listings_status_check
  CHECK (status IN ('active','inactive','rejected','deleted'));

UPDATE listings SET status=CASE WHEN active THEN 'active' ELSE 'inactive' END
WHERE status IS NULL OR status NOT IN ('active','inactive','rejected','deleted');

ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS order_number TEXT,
  ADD COLUMN IF NOT EXISTS subtotal NUMERIC(14,2),
  ADD COLUMN IF NOT EXISTS delivery_charges NUMERIC(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS shipping_name TEXT,
  ADD COLUMN IF NOT EXISTS shipping_phone TEXT,
  ADD COLUMN IF NOT EXISTS shipping_province TEXT,
  ADD COLUMN IF NOT EXISTS shipping_district TEXT,
  ADD COLUMN IF NOT EXISTS shipping_city TEXT,
  ADD COLUMN IF NOT EXISTS buyer_note TEXT,
  ADD COLUMN IF NOT EXISTS seller_note TEXT,
  ADD COLUMN IF NOT EXISTS courier TEXT,
  ADD COLUMN IF NOT EXISTS tracking_number TEXT,
  ADD COLUMN IF NOT EXISTS cancellation_reason TEXT,
  ADD COLUMN IF NOT EXISTS rejection_reason TEXT,
  ADD COLUMN IF NOT EXISTS inventory_restored_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS idempotency_key TEXT,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_status_check;
ALTER TABLE orders ADD CONSTRAINT orders_status_check
  CHECK (status IN ('pending','confirmed','processing','shipped','delivered','completed','rejected','cancelled'));

UPDATE orders
SET subtotal=COALESCE(subtotal, quantity * unit_price),
    total=COALESCE(total, quantity * unit_price + COALESCE(delivery_charges,0)),
    order_number=COALESCE(order_number, 'AGR-' || EXTRACT(YEAR FROM created_at)::int || '-' || LPAD(nextval('order_number_seq')::text, 6, '0'));

CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_order_number ON orders(order_number);
CREATE UNIQUE INDEX IF NOT EXISTS idx_orders_buyer_idempotency
  ON orders(buyer_id,idempotency_key) WHERE idempotency_key IS NOT NULL;

CREATE TABLE IF NOT EXISTS inventory_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id UUID NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  order_id UUID REFERENCES orders(id) ON DELETE SET NULL,
  event_type TEXT NOT NULL CHECK (event_type IN ('reserve','restore','adjust','commit')),
  quantity NUMERIC(12,3) NOT NULL,
  actor_id UUID REFERENCES users(id),
  reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_inventory_restore_once
  ON inventory_events(order_id,event_type) WHERE event_type='restore';

CREATE TABLE IF NOT EXISTS order_internal_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES users(id),
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE order_status_history
  ADD COLUMN IF NOT EXISTS metadata JSONB NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE subscription_plans
  ADD COLUMN IF NOT EXISTS billing_period TEXT NOT NULL DEFAULT 'monthly',
  ADD COLUMN IF NOT EXISTS daily_scan_limit INTEGER,
  ADD COLUMN IF NOT EXISTS amis_full_access BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS amis_export BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS sort_order INTEGER NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

ALTER TABLE subscriptions
  ADD COLUMN IF NOT EXISTS billing_cycle TEXT NOT NULL DEFAULT 'monthly',
  ADD COLUMN IF NOT EXISTS payment_id UUID REFERENCES subscription_payments(id),
  ADD COLUMN IF NOT EXISTS approved_by UUID REFERENCES users(id),
  ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS discount_amount NUMERIC(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS paid_amount NUMERIC(10,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS complimentary BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS cancelled_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS cancellation_reason TEXT,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

CREATE TABLE IF NOT EXISTS subscription_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  subscription_id UUID REFERENCES subscriptions(id) ON DELETE SET NULL,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  plan_id UUID REFERENCES subscription_plans(id),
  action TEXT NOT NULL,
  starts_at TIMESTAMPTZ,
  ends_at TIMESTAMPTZ,
  amount NUMERIC(10,2),
  discount_amount NUMERIC(10,2) DEFAULT 0,
  actor_id UUID REFERENCES users(id),
  reason TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE subscription_payments
  ADD COLUMN IF NOT EXISTS protected_file_key TEXT,
  ADD COLUMN IF NOT EXISTS required_amount NUMERIC(10,2),
  ADD COLUMN IF NOT EXISTS resubmission_of UUID REFERENCES subscription_payments(id),
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

ALTER TABLE ai_usage_records
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'pending',
  ADD COLUMN IF NOT EXISTS request_id TEXT,
  ADD COLUMN IF NOT EXISTS completed_at TIMESTAMPTZ;
CREATE UNIQUE INDEX IF NOT EXISTS idx_ai_usage_request ON ai_usage_records(request_id)
  WHERE request_id IS NOT NULL;

ALTER TABLE amis_price_records
  ADD COLUMN IF NOT EXISTS original_input JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS normalized_key TEXT,
  ADD COLUMN IF NOT EXISTS deleted_by UUID REFERENCES users(id);

ALTER TABLE amis_import_batches
  ALTER COLUMN uploaded_by DROP NOT NULL,
  ADD COLUMN IF NOT EXISTS published_by UUID REFERENCES users(id),
  ADD COLUMN IF NOT EXISTS published_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS rolled_back_by UUID REFERENCES users(id),
  ADD COLUMN IF NOT EXISTS rolled_back_at TIMESTAMPTZ;

CREATE TABLE IF NOT EXISTS amis_import_rows (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id UUID NOT NULL REFERENCES amis_import_batches(id) ON DELETE CASCADE,
  row_number INTEGER NOT NULL,
  original_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  normalized_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  validation_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (validation_status IN ('pending','valid','invalid','duplicate','conflict','published')),
  errors JSONB NOT NULL DEFAULT '[]'::jsonb,
  duplicate_record_id UUID REFERENCES amis_price_records(id),
  published_record_id UUID REFERENCES amis_price_records(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_amis_import_rows_batch ON amis_import_rows(batch_id,row_number);

ALTER TABLE audit_logs
  ADD COLUMN IF NOT EXISTS request_id TEXT,
  ADD COLUMN IF NOT EXISTS reason TEXT,
  ADD COLUMN IF NOT EXISTS before_data JSONB,
  ADD COLUMN IF NOT EXISTS after_data JSONB,
  ADD COLUMN IF NOT EXISTS user_agent TEXT,
  ADD COLUMN IF NOT EXISTS success BOOLEAN NOT NULL DEFAULT TRUE;

CREATE TABLE IF NOT EXISTS app_settings (
  key TEXT PRIMARY KEY,
  value TEXT,
  description TEXT,
  public BOOLEAN NOT NULL DEFAULT FALSE,
  updated_by UUID REFERENCES users(id),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
ALTER TABLE app_settings
  ADD COLUMN IF NOT EXISTS description TEXT,
  ADD COLUMN IF NOT EXISTS public BOOLEAN NOT NULL DEFAULT FALSE;

CREATE INDEX IF NOT EXISTS idx_users_role_active ON users(role,active);
CREATE INDEX IF NOT EXISTS idx_listings_admin ON listings(status,deleted_at,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_admin ON orders(status,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_subscriptions_active ON subscriptions(status,ends_at);
CREATE INDEX IF NOT EXISTS idx_subscription_payments_review ON subscription_payments(status,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_usage_daily ON ai_usage_records(user_id,usage_date,status);
CREATE INDEX IF NOT EXISTS idx_audit_logs_actor_date ON audit_logs(actor_id,created_at DESC);

INSERT INTO subscription_plans
  (code,name,description,price_monthly,price_yearly,features,active,daily_scan_limit,amis_full_access,amis_export,sort_order,billing_period)
VALUES
  ('free','Free','Basic access',0,0,'["3 AI scans per day","Basic marketplace","Latest AMIS prices"]',true,3,false,false,1,'free'),
  ('premium','Premium','Advanced farming intelligence',4000,48000,'["50 AI scans per day","Full AMIS dashboard","Trends and comparisons"]',true,50,true,false,2,'monthly'),
  ('pro','Pro','Complete professional access',10000,120000,'["Fair-use unlimited AI scans","Full AMIS dashboard","AMIS export"]',true,NULL,true,true,3,'monthly')
ON CONFLICT (code) DO UPDATE SET
  name=EXCLUDED.name,
  description=EXCLUDED.description,
  price_monthly=EXCLUDED.price_monthly,
  features=EXCLUDED.features,
  daily_scan_limit=EXCLUDED.daily_scan_limit,
  amis_full_access=EXCLUDED.amis_full_access,
  amis_export=EXCLUDED.amis_export,
  sort_order=EXCLUDED.sort_order,
  billing_period=EXCLUDED.billing_period,
  updated_at=NOW();

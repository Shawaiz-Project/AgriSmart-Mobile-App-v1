-- Migration 002: Extended schema for subscriptions, payments, AMIS imports, orders, AI usage
-- Applied on top of 001_initial.sql

-- ============================================================
-- 1. SUBSCRIPTION PLAN FEATURES
-- ============================================================
CREATE TABLE IF NOT EXISTS subscription_plan_features (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id UUID NOT NULL REFERENCES subscription_plans(id) ON DELETE CASCADE,
  feature_key TEXT NOT NULL,
  feature_value TEXT,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_plan_features_plan ON subscription_plan_features(plan_id);

-- ============================================================
-- 2. PAYMENT METHODS (JazzCash, Easypaisa, Bank Transfer)
-- ============================================================
CREATE TABLE IF NOT EXISTS payment_methods (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  method_type TEXT NOT NULL CHECK (method_type IN ('jazzcash','easypaisa','bank_transfer')),
  account_title TEXT,
  account_number TEXT,
  iban TEXT,
  bank_name TEXT,
  branch_name TEXT,
  instructions TEXT,
  qr_code_url TEXT,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- 3. SUBSCRIPTION DISCOUNTS
-- ============================================================
CREATE TABLE IF NOT EXISTS subscription_discounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id UUID NOT NULL REFERENCES subscription_plans(id) ON DELETE CASCADE,
  discount_type TEXT NOT NULL CHECK (discount_type IN ('percentage','fixed')),
  discount_value NUMERIC(10,2) NOT NULL DEFAULT 0,
  start_date DATE,
  end_date DATE,
  first_year_only BOOLEAN NOT NULL DEFAULT FALSE,
  new_users_only BOOLEAN NOT NULL DEFAULT FALSE,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  promotional_label TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_discounts_plan ON subscription_discounts(plan_id);

-- ============================================================
-- 4. SUBSCRIPTION PAYMENTS (Manual Payment Proofs)
-- ============================================================
CREATE TABLE IF NOT EXISTS subscription_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  plan_id UUID NOT NULL REFERENCES subscription_plans(id),
  payment_method_id UUID REFERENCES payment_methods(id),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','under_review','approved','rejected','cancelled','expired')),
  screenshot_url TEXT,
  screenshot_checksum TEXT,
  transaction_ref TEXT,
  sender_account_name TEXT,
  sender_account_number TEXT,
  paid_amount NUMERIC(10,2),
  original_price NUMERIC(10,2),
  discount_amount NUMERIC(10,2) DEFAULT 0,
  final_amount NUMERIC(10,2),
  billing_period TEXT DEFAULT 'monthly',
  payment_date DATE,
  notes TEXT,
  rejection_reason TEXT,
  reviewed_by UUID REFERENCES users(id),
  reviewed_at TIMESTAMPTZ,
  approved_amount NUMERIC(10,2),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_sub_payments_user ON subscription_payments(user_id);
CREATE INDEX IF NOT EXISTS idx_sub_payments_status ON subscription_payments(status);

-- ============================================================
-- 5. AI USAGE RECORDS
-- ============================================================
CREATE TABLE IF NOT EXISTS ai_usage_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  scan_id UUID REFERENCES disease_scans(id),
  usage_type TEXT NOT NULL DEFAULT 'scan' CHECK (usage_type IN ('scan','chat')),
  plan_code TEXT,
  usage_date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_ai_usage_user_date ON ai_usage_records(user_id, usage_date);

-- ============================================================
-- 6. AMIS PRICE RECORDS (Normalized)
-- ============================================================
CREATE TABLE IF NOT EXISTS amis_price_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  commodity TEXT NOT NULL,
  variety TEXT,
  market TEXT,
  city TEXT,
  district TEXT,
  province TEXT,
  price_date DATE NOT NULL DEFAULT CURRENT_DATE,
  minimum_price NUMERIC(12,2),
  maximum_price NUMERIC(12,2),
  average_price NUMERIC(12,2),
  unit TEXT NOT NULL DEFAULT 'kg',
  quantity NUMERIC(12,3),
  source_name TEXT NOT NULL DEFAULT 'AMIS',
  published BOOLEAN NOT NULL DEFAULT FALSE,
  import_batch_id UUID,
  created_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_amis_prices_commodity ON amis_price_records(commodity);
CREATE INDEX IF NOT EXISTS idx_amis_prices_date ON amis_price_records(price_date);
CREATE INDEX IF NOT EXISTS idx_amis_prices_market ON amis_price_records(market);
CREATE INDEX IF NOT EXISTS idx_amis_prices_published ON amis_price_records(published);
CREATE UNIQUE INDEX IF NOT EXISTS idx_amis_prices_dedup
  ON amis_price_records(commodity, COALESCE(variety,''), COALESCE(market,''), price_date, unit, source_name)
  WHERE deleted_at IS NULL;

-- ============================================================
-- 7. AMIS IMPORT BATCHES
-- ============================================================
CREATE TABLE IF NOT EXISTS amis_import_batches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  original_filename TEXT NOT NULL,
  stored_file_path TEXT,
  mime_type TEXT,
  file_checksum TEXT,
  source_type TEXT NOT NULL CHECK (source_type IN ('csv','xls','xlsx','pdf','image','manual','sync')),
  uploaded_by UUID NOT NULL REFERENCES users(id),
  upload_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  total_rows INTEGER DEFAULT 0,
  valid_rows INTEGER DEFAULT 0,
  invalid_rows INTEGER DEFAULT 0,
  duplicate_rows INTEGER DEFAULT 0,
  published_rows INTEGER DEFAULT 0,
  import_status TEXT NOT NULL DEFAULT 'uploaded' CHECK (import_status IN ('uploaded','parsing','parsed','mapping','validated','publishing','published','rolled_back','failed')),
  error_log TEXT,
  mapping_config JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_import_batches_user ON amis_import_batches(uploaded_by);

-- ============================================================
-- 8. AMIS IMPORT ERRORS
-- ============================================================
CREATE TABLE IF NOT EXISTS amis_import_errors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id UUID NOT NULL REFERENCES amis_import_batches(id) ON DELETE CASCADE,
  row_number INTEGER,
  error_type TEXT NOT NULL CHECK (error_type IN ('validation','duplicate','conflict','parse')),
  error_message TEXT,
  row_data JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_import_errors_batch ON amis_import_errors(batch_id);

-- ============================================================
-- 9. AMIS SOURCE DOCUMENTS
-- ============================================================
CREATE TABLE IF NOT EXISTS amis_source_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  batch_id UUID REFERENCES amis_import_batches(id) ON DELETE SET NULL,
  original_filename TEXT NOT NULL,
  stored_file_path TEXT NOT NULL,
  mime_type TEXT,
  file_checksum TEXT,
  extraction_confidence NUMERIC(5,2),
  extraction_status TEXT DEFAULT 'pending' CHECK (extraction_status IN ('pending','processing','completed','failed','reviewed')),
  uploaded_by UUID NOT NULL REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================
-- 10. ORDER STATUS HISTORY
-- ============================================================
CREATE TABLE IF NOT EXISTS order_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  from_status TEXT,
  to_status TEXT NOT NULL,
  changed_by UUID REFERENCES users(id),
  reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_order_history_order ON order_status_history(order_id);

-- ============================================================
-- 11. INVENTORY RESERVATIONS
-- ============================================================
CREATE TABLE IF NOT EXISTS inventory_reservations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id UUID NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  quantity NUMERIC(12,3) NOT NULL,
  status TEXT NOT NULL DEFAULT 'reserved' CHECK (status IN ('reserved','committed','released')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  released_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_reservations_listing ON inventory_reservations(listing_id);

-- ============================================================
-- 12. LISTING REPORTS
-- ============================================================
CREATE TABLE IF NOT EXISTS listing_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id UUID NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  reporter_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reason TEXT NOT NULL,
  details TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','reviewed','resolved','dismissed')),
  reviewed_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_reports_listing ON listing_reports(listing_id);

-- ============================================================
-- 13. ALTER ORDERS — Add missing statuses + columns
-- ============================================================
ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_status_check;
ALTER TABLE orders ADD CONSTRAINT orders_status_check
  CHECK (status IN ('pending','confirmed','processing','shipped','delivered','completed','rejected','cancelled'));

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='orders' AND column_name='rejection_reason') THEN
    ALTER TABLE orders ADD COLUMN rejection_reason TEXT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='orders' AND column_name='cancellation_reason') THEN
    ALTER TABLE orders ADD COLUMN cancellation_reason TEXT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='orders' AND column_name='delivery_charges') THEN
    ALTER TABLE orders ADD COLUMN delivery_charges NUMERIC(10,2) DEFAULT 0;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='orders' AND column_name='order_number') THEN
    ALTER TABLE orders ADD COLUMN order_number TEXT;
  END IF;
END $$;

-- ============================================================
-- 14. ALTER SUBSCRIPTIONS — Add payment columns
-- ============================================================
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='subscriptions' AND column_name='payment_id') THEN
    ALTER TABLE subscriptions ADD COLUMN payment_id UUID REFERENCES subscription_payments(id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='subscriptions' AND column_name='approved_by') THEN
    ALTER TABLE subscriptions ADD COLUMN approved_by UUID REFERENCES users(id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='subscriptions' AND column_name='approved_at') THEN
    ALTER TABLE subscriptions ADD COLUMN approved_at TIMESTAMPTZ;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='subscriptions' AND column_name='discount_amount') THEN
    ALTER TABLE subscriptions ADD COLUMN discount_amount NUMERIC(10,2) DEFAULT 0;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='subscriptions' AND column_name='paid_amount') THEN
    ALTER TABLE subscriptions ADD COLUMN paid_amount NUMERIC(10,2) DEFAULT 0;
  END IF;
END $$;

-- ============================================================
-- 15. ALTER SUBSCRIPTION_PLANS — Add scan limit + plan code fields
-- ============================================================
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='subscription_plans' AND column_name='daily_scan_limit') THEN
    ALTER TABLE subscription_plans ADD COLUMN daily_scan_limit INTEGER DEFAULT 3;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='subscription_plans' AND column_name='amis_full_access') THEN
    ALTER TABLE subscription_plans ADD COLUMN amis_full_access BOOLEAN DEFAULT FALSE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='subscription_plans' AND column_name='amis_export') THEN
    ALTER TABLE subscription_plans ADD COLUMN amis_export BOOLEAN DEFAULT FALSE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='subscription_plans' AND column_name='sort_order') THEN
    ALTER TABLE subscription_plans ADD COLUMN sort_order INTEGER DEFAULT 0;
  END IF;
END $$;

-- ============================================================
-- 16. APPLICATION SETTINGS (key-value store)
-- ============================================================
CREATE TABLE IF NOT EXISTS app_settings (
  key TEXT PRIMARY KEY,
  value TEXT,
  updated_by UUID REFERENCES users(id),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

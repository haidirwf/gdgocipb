-- OpsMate Multi-Tenant PostgreSQL Schema & Row Level Security
-- Covers all 21 core entities in PRD Section 7 + supplier communication log + atomic RPCs

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 1. PROFILES, BUSINESSES & MEMBERSHIPS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  phone TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.businesses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  segment TEXT NOT NULL DEFAULT 'retail' CHECK (segment IN ('retail', 'fnb', 'distributor', 'raw_material', 'manufacturer')),
  currency TEXT NOT NULL DEFAULT 'IDR',
  address TEXT,
  phone TEXT,
  email TEXT,
  agent_auto_quote_limit NUMERIC(14,2) NOT NULL DEFAULT 15000000,
  approval_expiry_minutes INTEGER NOT NULL DEFAULT 120,
  gemini_model TEXT NOT NULL DEFAULT 'gemini-2.5-flash',
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.business_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('owner', 'admin', 'staff')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (business_id, user_id)
);

CREATE INDEX idx_business_members_user ON public.business_members(user_id);
CREATE INDEX idx_business_members_business ON public.business_members(business_id);

-- ============================================================================
-- 2. CATEGORIES, PRODUCTS, INVENTORY & STOCK MOVEMENTS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (business_id, name)
);

CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  sku TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  unit TEXT NOT NULL DEFAULT 'pcs',
  min_stock_threshold NUMERIC(12,2) NOT NULL DEFAULT 10 CHECK (min_stock_threshold >= 0),
  purchase_price NUMERIC(14,2) NOT NULL CHECK (purchase_price >= 0),
  selling_price NUMERIC(14,2) NOT NULL CHECK (selling_price >= 0),
  expiry_date DATE,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (business_id, sku)
);

CREATE INDEX idx_products_business ON public.products(business_id);

CREATE TABLE IF NOT EXISTS public.inventory (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  quantity_on_hand NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (quantity_on_hand >= 0),
  reserved_quantity NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (reserved_quantity >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (business_id, product_id)
);

CREATE INDEX idx_inventory_business ON public.inventory(business_id);

CREATE TABLE IF NOT EXISTS public.stock_movements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  movement_type TEXT NOT NULL CHECK (movement_type IN ('sale', 'purchase_receipt', 'adjustment', 'return', 'initial')),
  quantity_delta NUMERIC(12,2) NOT NULL,
  quantity_after NUMERIC(12,2) NOT NULL,
  reference_type TEXT,
  reference_id UUID,
  notes TEXT,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_stock_movements_business_created ON public.stock_movements(business_id, created_at DESC);

-- ============================================================================
-- 3. SALES & SALE ITEMS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.sales (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  invoice_number TEXT NOT NULL,
  customer_name TEXT,
  channel TEXT NOT NULL DEFAULT 'manual' CHECK (channel IN ('manual', 'csv_import', 'pos')),
  status TEXT NOT NULL DEFAULT 'completed' CHECK (status IN ('completed', 'refunded', 'partially_refunded', 'cancelled')),
  total_revenue NUMERIC(14,2) NOT NULL CHECK (total_revenue >= 0),
  total_cogs NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (total_cogs >= 0),
  sold_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  notes TEXT,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (business_id, invoice_number)
);

CREATE INDEX idx_sales_business_date ON public.sales(business_id, sold_at DESC);

CREATE TABLE IF NOT EXISTS public.sale_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  sale_id UUID NOT NULL REFERENCES public.sales(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  quantity NUMERIC(12,2) NOT NULL CHECK (quantity > 0),
  unit_price NUMERIC(14,2) NOT NULL CHECK (unit_price >= 0),
  unit_cost NUMERIC(14,2) NOT NULL CHECK (unit_cost >= 0),
  subtotal NUMERIC(14,2) NOT NULL CHECK (subtotal >= 0)
);

CREATE INDEX idx_sale_items_sale ON public.sale_items(sale_id);
CREATE INDEX idx_sale_items_product ON public.sale_items(business_id, product_id);

-- ============================================================================
-- 4. SUPPLIERS, CATALOG, COMMUNICATIONS, QUOTATIONS, PO & GOODS RECEIPTS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.suppliers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  contact_person TEXT,
  email TEXT,
  phone TEXT,
  channel_type TEXT NOT NULL DEFAULT 'email' CHECK (channel_type IN ('email', 'webhook', 'whatsapp_bridge')),
  webhook_url TEXT,
  city TEXT,
  payment_terms TEXT NOT NULL DEFAULT 'Net 14',
  delivery_lead_days INTEGER NOT NULL DEFAULT 3 CHECK (delivery_lead_days >= 0),
  on_time_rate NUMERIC(5,2) NOT NULL DEFAULT 95.0,
  fill_rate NUMERIC(5,2) NOT NULL DEFAULT 98.0,
  is_verified BOOLEAN NOT NULL DEFAULT true,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_suppliers_business ON public.suppliers(business_id);

CREATE TABLE IF NOT EXISTS public.supplier_products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  supplier_id UUID NOT NULL REFERENCES public.suppliers(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  unit_price NUMERIC(14,2) NOT NULL CHECK (unit_price >= 0),
  min_order_qty NUMERIC(12,2) NOT NULL DEFAULT 1 CHECK (min_order_qty > 0),
  lead_time_days INTEGER NOT NULL DEFAULT 3,
  is_available BOOLEAN NOT NULL DEFAULT true,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (business_id, supplier_id, product_id)
);

CREATE TABLE IF NOT EXISTS public.quotations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  supplier_id UUID NOT NULL REFERENCES public.suppliers(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  requested_qty NUMERIC(12,2) NOT NULL CHECK (requested_qty > 0),
  quoted_unit_price NUMERIC(14,2) NOT NULL CHECK (quoted_unit_price >= 0),
  delivery_days INTEGER NOT NULL DEFAULT 3,
  valid_until DATE,
  status TEXT NOT NULL DEFAULT 'received' CHECK (status IN ('requested', 'received', 'selected', 'rejected', 'expired')),
  channel_reference TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_quotations_business ON public.quotations(business_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.purchase_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  po_number TEXT NOT NULL,
  supplier_id UUID NOT NULL REFERENCES public.suppliers(id) ON DELETE RESTRICT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN (
    'draft', 'pending_approval', 'approved', 'submitted',
    'partially_received', 'received', 'cancelled', 'delivery_failed'
  )),
  total_amount NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (total_amount >= 0),
  expected_delivery_date DATE,
  shipment_tracking_code TEXT,
  external_dispatch_status TEXT,
  external_dispatch_id TEXT,
  idempotency_key TEXT,
  created_by_agent_task_id UUID,
  approved_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  approved_at TIMESTAMPTZ,
  submitted_at TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (business_id, po_number),
  UNIQUE (business_id, idempotency_key)
);

CREATE INDEX idx_po_business_status ON public.purchase_orders(business_id, status);

CREATE TABLE IF NOT EXISTS public.purchase_order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  purchase_order_id UUID NOT NULL REFERENCES public.purchase_orders(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  quantity_ordered NUMERIC(12,2) NOT NULL CHECK (quantity_ordered > 0),
  quantity_received NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (quantity_received >= 0),
  unit_price NUMERIC(14,2) NOT NULL CHECK (unit_price >= 0),
  subtotal NUMERIC(14,2) NOT NULL CHECK (subtotal >= 0)
);

CREATE INDEX idx_po_items_po ON public.purchase_order_items(purchase_order_id);

CREATE TABLE IF NOT EXISTS public.goods_receipts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  purchase_order_id UUID NOT NULL REFERENCES public.purchase_orders(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  quantity_expected NUMERIC(12,2) NOT NULL,
  quantity_received NUMERIC(12,2) NOT NULL CHECK (quantity_received >= 0),
  discrepancy_qty NUMERIC(12,2) GENERATED ALWAYS AS (quantity_received - quantity_expected) STORED,
  condition_notes TEXT,
  received_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  received_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_goods_receipts_po ON public.goods_receipts(purchase_order_id);

-- ============================================================================
-- 5. FINANCIALS: EXPENSES & PAYMENTS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  category TEXT NOT NULL,
  description TEXT NOT NULL,
  amount NUMERIC(14,2) NOT NULL CHECK (amount >= 0),
  expense_date DATE NOT NULL DEFAULT CURRENT_DATE,
  reference_po_id UUID REFERENCES public.purchase_orders(id) ON DELETE SET NULL,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_expenses_business_date ON public.expenses(business_id, expense_date DESC);

CREATE TABLE IF NOT EXISTS public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  purchase_order_id UUID REFERENCES public.purchase_orders(id) ON DELETE SET NULL,
  supplier_id UUID REFERENCES public.suppliers(id) ON DELETE SET NULL,
  amount NUMERIC(14,2) NOT NULL CHECK (amount > 0),
  payment_method TEXT NOT NULL DEFAULT 'bank_transfer',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'failed')),
  paid_at TIMESTAMPTZ,
  reference_number TEXT,
  idempotency_key TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (business_id, idempotency_key)
);

CREATE INDEX idx_payments_business ON public.payments(business_id, created_at DESC);

-- ============================================================================
-- 6. AI AGENT: TASKS, TOOL LOGS, APPROVALS & NOTIFICATIONS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.agent_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  instruction TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'queued' CHECK (status IN (
    'queued', 'running', 'awaiting_approval', 'completed', 'failed', 'cancelled'
  )),
  plan_steps JSONB NOT NULL DEFAULT '[]'::jsonb,
  summary TEXT,
  error_message TEXT,
  model_used TEXT,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ
);

CREATE INDEX idx_agent_tasks_business ON public.agent_tasks(business_id, started_at DESC);

CREATE TABLE IF NOT EXISTS public.agent_tool_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  task_id UUID NOT NULL REFERENCES public.agent_tasks(id) ON DELETE CASCADE,
  tool_name TEXT NOT NULL,
  input_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  output_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  status TEXT NOT NULL CHECK (status IN ('success', 'error', 'blocked_for_approval')),
  duration_ms INTEGER NOT NULL DEFAULT 0,
  error_message TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_agent_tool_logs_task ON public.agent_tool_logs(task_id, created_at ASC);

CREATE TABLE IF NOT EXISTS public.approvals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  task_id UUID REFERENCES public.agent_tasks(id) ON DELETE SET NULL,
  action_type TEXT NOT NULL CHECK (action_type IN (
    'submit_purchase_order', 'record_payment', 'inventory_adjustment', 'external_commitment', 'config_change'
  )),
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  target_entity_id UUID,
  supplier_name TEXT,
  amount NUMERIC(14,2) DEFAULT 0,
  payload_snapshot JSONB NOT NULL,
  payload_hash TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'expired', 'executed', 'failed')),
  expires_at TIMESTAMPTZ NOT NULL,
  decided_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  decided_at TIMESTAMPTZ,
  decision_notes TEXT,
  execution_result JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_approvals_business_status ON public.approvals(business_id, status, created_at DESC);

CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_id UUID NOT NULL REFERENCES public.businesses(id) ON DELETE CASCADE,
  type TEXT NOT NULL CHECK (type IN ('low_stock', 'approval_required', 'po_update', 'agent_completed', 'anomaly')),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  severity TEXT NOT NULL DEFAULT 'info' CHECK (severity IN ('info', 'warning', 'critical', 'success')),
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_notifications_business ON public.notifications(business_id, is_read, created_at DESC);

-- ============================================================================
-- 7. MULTI-TENANT HELPER FUNCTIONS & ROW LEVEL SECURITY (RLS)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.is_business_member(target_business_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.business_members
    WHERE business_id = target_business_id
      AND user_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION public.is_business_admin(target_business_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.business_members
    WHERE business_id = target_business_id
      AND user_id = auth.uid()
      AND role IN ('owner', 'admin')
  );
$$;

-- Enable RLS across all 21 tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.businesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sale_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.supplier_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quotations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchase_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.purchase_order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.goods_receipts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agent_tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agent_tool_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "profiles_select_self" ON public.profiles
  FOR SELECT USING (id = auth.uid());
CREATE POLICY "profiles_upsert_self" ON public.profiles
  FOR ALL USING (id = auth.uid()) WITH CHECK (id = auth.uid());

-- Businesses policies
CREATE POLICY "businesses_select_member" ON public.businesses
  FOR SELECT USING (public.is_business_member(id));
CREATE POLICY "businesses_insert_authenticated" ON public.businesses
  FOR INSERT WITH CHECK (auth.uid() IS NOT NULL);
CREATE POLICY "businesses_update_admin" ON public.businesses
  FOR UPDATE USING (public.is_business_admin(id));

-- Business members policies
CREATE POLICY "members_select_same_business" ON public.business_members
  FOR SELECT USING (public.is_business_member(business_id));
CREATE POLICY "members_manage_admin" ON public.business_members
  FOR ALL USING (public.is_business_admin(business_id) OR user_id = auth.uid())
  WITH CHECK (public.is_business_admin(business_id) OR user_id = auth.uid());

-- Macro-style strict business-scoped policies for operational tables
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'categories', 'products', 'inventory', 'stock_movements',
    'sales', 'sale_items', 'suppliers', 'supplier_products',
    'quotations', 'purchase_orders', 'purchase_order_items',
    'goods_receipts', 'expenses', 'payments',
    'agent_tasks', 'agent_tool_logs', 'notifications'
  ] LOOP
    EXECUTE format(
      'CREATE POLICY "%s_member_select" ON public.%I FOR SELECT USING (public.is_business_member(business_id));',
      tbl, tbl
    );
    EXECUTE format(
      'CREATE POLICY "%s_member_insert" ON public.%I FOR INSERT WITH CHECK (public.is_business_member(business_id));',
      tbl, tbl
    );
    EXECUTE format(
      'CREATE POLICY "%s_member_update" ON public.%I FOR UPDATE USING (public.is_business_member(business_id));',
      tbl, tbl
    );
    EXECUTE format(
      'CREATE POLICY "%s_admin_delete" ON public.%I FOR DELETE USING (public.is_business_admin(business_id));',
      tbl, tbl
    );
  END LOOP;
END $$;

-- Approvals: all members can view, ONLY Owner/Admin can approve/reject
CREATE POLICY "approvals_member_select" ON public.approvals
  FOR SELECT USING (public.is_business_member(business_id));
CREATE POLICY "approvals_member_insert" ON public.approvals
  FOR INSERT WITH CHECK (public.is_business_member(business_id));
CREATE POLICY "approvals_admin_update" ON public.approvals
  FOR UPDATE USING (public.is_business_admin(business_id));

-- ============================================================================
-- 8. TRANSACTION-SAFE ATOMIC STOCK & SALE RPCs
-- ============================================================================

CREATE OR REPLACE FUNCTION public.record_sale_transaction(
  p_business_id UUID,
  p_invoice_number TEXT,
  p_customer_name TEXT,
  p_channel TEXT,
  p_items JSONB
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_sale_id UUID;
  v_total_revenue NUMERIC(14,2) := 0;
  v_total_cogs NUMERIC(14,2) := 0;
  v_item JSONB;
  v_product RECORD;
  v_qty NUMERIC(12,2);
  v_unit_price NUMERIC(14,2);
  v_new_qty NUMERIC(12,2);
BEGIN
  IF NOT public.is_business_member(p_business_id) THEN
    RAISE EXCEPTION 'Unauthorized business access';
  END IF;

  INSERT INTO public.sales (business_id, invoice_number, customer_name, channel, total_revenue, total_cogs, created_by)
  VALUES (p_business_id, p_invoice_number, p_customer_name, p_channel, 0, 0, auth.uid())
  RETURNING id INTO v_sale_id;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_qty := (v_item->>'quantity')::NUMERIC;
    SELECT p.id, p.purchase_price, p.selling_price, i.quantity_on_hand
    INTO v_product
    FROM public.products p
    JOIN public.inventory i ON i.product_id = p.id AND i.business_id = p.business_id
    WHERE p.id = (v_item->>'product_id')::UUID AND p.business_id = p_business_id
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Product not found in business inventory';
    END IF;
    IF v_product.quantity_on_hand < v_qty THEN
      RAISE EXCEPTION 'Insufficient stock for product %', v_product.id;
    END IF;

    v_unit_price := COALESCE((v_item->>'unit_price')::NUMERIC, v_product.selling_price);
    v_new_qty := v_product.quantity_on_hand - v_qty;

    UPDATE public.inventory
    SET quantity_on_hand = v_new_qty, updated_at = now()
    WHERE business_id = p_business_id AND product_id = v_product.id;

    INSERT INTO public.sale_items (business_id, sale_id, product_id, quantity, unit_price, unit_cost, subtotal)
    VALUES (p_business_id, v_sale_id, v_product.id, v_qty, v_unit_price, v_product.purchase_price, v_qty * v_unit_price);

    INSERT INTO public.stock_movements (business_id, product_id, movement_type, quantity_delta, quantity_after, reference_type, reference_id, notes, created_by)
    VALUES (p_business_id, v_product.id, 'sale', -v_qty, v_new_qty, 'sale', v_sale_id, 'Penjualan ' || p_invoice_number, auth.uid());

    v_total_revenue := v_total_revenue + (v_qty * v_unit_price);
    v_total_cogs := v_total_cogs + (v_qty * v_product.purchase_price);
  END LOOP;

  UPDATE public.sales
  SET total_revenue = v_total_revenue, total_cogs = v_total_cogs
  WHERE id = v_sale_id;

  RETURN v_sale_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.receive_goods_transaction(
  p_business_id UUID,
  p_purchase_order_id UUID,
  p_receipts JSONB
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_item JSONB;
  v_po_item RECORD;
  v_recv_qty NUMERIC(12,2);
  v_new_stock NUMERIC(12,2);
  v_all_received BOOLEAN;
BEGIN
  IF NOT public.is_business_member(p_business_id) THEN
    RAISE EXCEPTION 'Unauthorized business access';
  END IF;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_receipts)
  LOOP
    v_recv_qty := (v_item->>'quantity_received')::NUMERIC;
    SELECT * INTO v_po_item
    FROM public.purchase_order_items
    WHERE purchase_order_id = p_purchase_order_id
      AND product_id = (v_item->>'product_id')::UUID
      AND business_id = p_business_id
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'PO item not found';
    END IF;

    UPDATE public.purchase_order_items
    SET quantity_received = quantity_received + v_recv_qty
    WHERE id = v_po_item.id;

    UPDATE public.inventory
    SET quantity_on_hand = quantity_on_hand + v_recv_qty, updated_at = now()
    WHERE business_id = p_business_id AND product_id = v_po_item.product_id
    RETURNING quantity_on_hand INTO v_new_stock;

    INSERT INTO public.goods_receipts (
      business_id, purchase_order_id, product_id,
      quantity_expected, quantity_received, condition_notes, received_by
    ) VALUES (
      p_business_id, p_purchase_order_id, v_po_item.product_id,
      v_po_item.quantity_ordered - v_po_item.quantity_received,
      v_recv_qty, v_item->>'condition_notes', auth.uid()
    );

    INSERT INTO public.stock_movements (
      business_id, product_id, movement_type, quantity_delta, quantity_after,
      reference_type, reference_id, notes, created_by
    ) VALUES (
      p_business_id, v_po_item.product_id, 'purchase_receipt', v_recv_qty, v_new_stock,
      'purchase_order', p_purchase_order_id, 'Penerimaan barang PO', auth.uid()
    );
  END LOOP;

  SELECT bool_and(quantity_received >= quantity_ordered) INTO v_all_received
  FROM public.purchase_order_items
  WHERE purchase_order_id = p_purchase_order_id;

  UPDATE public.purchase_orders
  SET status = CASE WHEN v_all_received THEN 'received' ELSE 'partially_received' END
  WHERE id = p_purchase_order_id AND business_id = p_business_id;
END;
$$;

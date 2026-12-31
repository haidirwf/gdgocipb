-- ============================================================================
-- Keloola Demo Seed SQL — Kopi & Roastery Nusantara
-- Target User UID: b9e87525-3a86-4a1c-adb5-403da03879b3 (raka@kopinusantara.id)
-- Aman dijalankan ulang (idempotent) di Supabase SQL Editor.
-- ============================================================================

DO $$
DECLARE
  v_user_id UUID := 'b9e87525-3a86-4a1c-adb5-403da03879b3';
  v_biz_id  UUID := '10000000-0000-4000-8000-000000000001';

  -- Categories
  v_cat1 UUID := '20000000-0000-4000-8000-000000000001';
  v_cat2 UUID := '20000000-0000-4000-8000-000000000002';
  v_cat3 UUID := '20000000-0000-4000-8000-000000000003';
  v_cat4 UUID := '20000000-0000-4000-8000-000000000004';

  -- Products
  v_p1 UUID := '30000000-0000-4000-8000-000000000001'; -- Kopi Arabika Gayo
  v_p2 UUID := '30000000-0000-4000-8000-000000000002'; -- Susu UHT Barista
  v_p3 UUID := '30000000-0000-4000-8000-000000000003'; -- Sirup Gula Aren
  v_p4 UUID := '30000000-0000-4000-8000-000000000004'; -- Oat Milk Barista
  v_p5 UUID := '30000000-0000-4000-8000-000000000005'; -- Cup PET 16oz
  v_p6 UUID := '30000000-0000-4000-8000-000000000006'; -- Bubuk Matcha Uji
  v_p7 UUID := '30000000-0000-4000-8000-000000000007'; -- Sirup Vanilla Bourbon
  v_p8 UUID := '30000000-0000-4000-8000-000000000008'; -- Kopi Robusta Temanggung

  -- Suppliers
  v_s1 UUID := '40000000-0000-4000-8000-000000000001';
  v_s2 UUID := '40000000-0000-4000-8000-000000000002';
  v_s3 UUID := '40000000-0000-4000-8000-000000000003';
  v_s4 UUID := '40000000-0000-4000-8000-000000000004';
  v_s5 UUID := '40000000-0000-4000-8000-000000000005';

  -- Purchase Orders & Agent Task
  v_po1  UUID := '50000000-0000-4000-8000-000000000001';
  v_po2  UUID := '50000000-0000-4000-8000-000000000002';
  v_task UUID := '60000000-0000-4000-8000-000000000001';
  v_apr  UUID := '70000000-0000-4000-8000-000000000001';

  -- Loop vars for 14 days sales history
  v_day INT;
  v_sale_id UUID;
  v_sold_at TIMESTAMPTZ;
  v_inv_no TEXT;
BEGIN
  -- 1. Profile
  INSERT INTO public.profiles (id, full_name, email, phone)
  VALUES (v_user_id, 'Raka Pratama', 'raka@kopinusantara.id', '+62 812-8899-0011')
  ON CONFLICT (id) DO UPDATE
    SET full_name = EXCLUDED.full_name,
        email = EXCLUDED.email,
        phone = EXCLUDED.phone;

  -- 2. Business
  INSERT INTO public.businesses (
    id, name, segment, currency, address, phone, email,
    agent_auto_quote_limit, approval_expiry_minutes, gemini_model, created_by
  )
  VALUES (
    v_biz_id,
    'Kopi & Roastery Nusantara',
    'fnb',
    'IDR',
    'Jl. Pajajaran No. 88, Bogor Tengah, Jawa Barat',
    '+62 251-8321-900',
    'ops@kopinusantara.id',
    15000000,
    120,
    'gemini-3.5-flash-lite',
    v_user_id
  )
  ON CONFLICT (id) DO UPDATE
    SET name = EXCLUDED.name,
        gemini_model = EXCLUDED.gemini_model;

  -- 3. Membership (Owner)
  INSERT INTO public.business_members (business_id, user_id, role)
  VALUES (v_biz_id, v_user_id, 'owner')
  ON CONFLICT (business_id, user_id) DO UPDATE SET role = 'owner';

  -- 4. Categories
  INSERT INTO public.categories (id, business_id, name, description) VALUES
    (v_cat1, v_biz_id, 'Biji & Bubuk Minuman', 'Bahan baku utama kopi dan teh premium'),
    (v_cat2, v_biz_id, 'Dairy & Plant Milk', 'Susu UHT, oat milk, dan krimer'),
    (v_cat3, v_biz_id, 'Sirup & Pemanis', 'Gula aren cair, sirup rasa, dan madu'),
    (v_cat4, v_biz_id, 'Kemasan & Cup', 'Gelas PET, tutup, dan sedotan ramah lingkungan')
  ON CONFLICT (id) DO NOTHING;

  -- 5. Products
  INSERT INTO public.products (
    id, business_id, category_id, sku, name, description, unit,
    min_stock_threshold, purchase_price, selling_price, expiry_date
  ) VALUES
    (v_p1, v_biz_id, v_cat1, 'KOP-ARB-01', 'Biji Kopi Arabika Gayo (1 kg)', 'Medium roast single origin Aceh Gayo untuk espresso base.', 'kg', 15, 145000, 245000, CURRENT_DATE + 140),
    (v_p2, v_biz_id, v_cat2, 'DRY-UHT-02', 'Susu UHT Full Cream Barista (1 L)', 'Susu UHT lemak penuh khusus microfoam latte art.', 'liter', 30, 18500, 32000, CURRENT_DATE + 45),
    (v_p3, v_biz_id, v_cat3, 'SYR-ARN-03', 'Sirup Gula Aren Organik (1 L)', 'Gula aren cair murni untuk kopi susu gula aren.', 'botol', 12, 36000, 68000, CURRENT_DATE + 90),
    (v_p4, v_biz_id, v_cat2, 'DRY-OAT-04', 'Oat Milk Barista Edition (1 L)', 'Susu nabati oat rendah gula untuk minuman spesialti.', 'liter', 15, 34000, 58000, CURRENT_DATE + 75),
    (v_p5, v_biz_id, v_cat4, 'PKG-CUP-05', 'Cup PET 16oz + Flat Lid (Pack 50)', 'Kemasan gelas minuman dingin tebal food-grade.', 'pack', 20, 28000, 45000, NULL),
    (v_p6, v_biz_id, v_cat1, 'TEA-MTC-06', 'Bubuk Matcha Uji Ceremonial (500 g)', 'Bubuk matcha impor grade kafe tanpa gula tambahan.', 'pack', 6, 185000, 310000, CURRENT_DATE + 180),
    (v_p7, v_biz_id, v_cat3, 'SYR-VAN-07', 'Sirup Vanilla Bourbon (750 ml)', 'Sirup vanilla aromatik untuk flavoured latte.', 'botol', 6, 92000, 155000, CURRENT_DATE + 220),
    (v_p8, v_biz_id, v_cat1, 'KOP-ROB-08', 'Biji Kopi Robusta Temanggung (1 kg)', 'Dark roast robusta body tebal untuk house blend.', 'kg', 10, 88000, 152000, CURRENT_DATE + 160)
  ON CONFLICT (id) DO NOTHING;

  -- 6. Inventory (4 SKU sengaja di bawah batas minimum untuk memicu deteksi proaktif AI)
  INSERT INTO public.inventory (business_id, product_id, quantity_on_hand) VALUES
    (v_biz_id, v_p1, 12),
    (v_biz_id, v_p2, 28),
    (v_biz_id, v_p3, 9),
    (v_biz_id, v_p4, 14),
    (v_biz_id, v_p5, 42),
    (v_biz_id, v_p6, 18),
    (v_biz_id, v_p7, 36),
    (v_biz_id, v_p8, 26)
  ON CONFLICT (business_id, product_id) DO NOTHING;

  -- 7. Suppliers
  INSERT INTO public.suppliers (
    id, business_id, name, contact_person, email, phone, channel_type,
    city, payment_terms, delivery_lead_days, on_time_rate, fill_rate, is_verified, notes
  ) VALUES
    (v_s1, v_biz_id, 'PT Roastery Gayo Mandiri', 'Hendra Wijaya', 'sales@gayomandiri.co.id', '+62 812-3456-7890', 'email', 'Bandung', 'Net 14', 2, 97.5, 99.0, true, 'Supplier utama biji kopi single origin & bubuk matcha.'),
    (v_s2, v_biz_id, 'CV Sumber Dairy Nusantara', 'Siti Rahmawati', 'order@sumberdairy.id', '+62 811-2233-4455', 'email', 'Bogor', 'Net 7', 1, 96.0, 97.5, true, 'Pengiriman cold-chain wilayah Jabodetabek.'),
    (v_s3, v_biz_id, 'Koperasi Aren Organik Banten', 'Budi Santoso', 'procurement@arenbanten.id', '+62 813-9988-7766', 'whatsapp_bridge', 'Serang', 'COD / Net 7', 2, 94.0, 98.0, true, 'Sirup gula aren organik & pemanis alami.'),
    (v_s4, v_biz_id, 'PT Kemasan Prima Indonesia', 'Dewi Lestari', 'b2b@kemasanprima.co.id', '+62 815-6677-8899', 'webhook', 'Tangerang', 'Net 30', 3, 92.5, 96.0, true, 'Diskon grosir untuk pesanan kemasan di atas 50 pack.'),
    (v_s5, v_biz_id, 'UD Grosir Bahan Kafe Jakarta', 'Arif Pratama', 'cs@grosirkafejkt.id', '+62 819-4455-2211', 'email', 'Jakarta Selatan', 'Net 7', 1, 91.0, 94.5, true, 'Distributor multi-kategori pengiriman cepat.')
  ON CONFLICT (id) DO NOTHING;

  -- 8. Supplier Products Catalog
  INSERT INTO public.supplier_products (business_id, supplier_id, product_id, unit_price, min_order_qty, lead_time_days, is_available) VALUES
    (v_biz_id, v_s1, v_p1, 142000, 15, 2, true),
    (v_biz_id, v_s5, v_p1, 149000, 10, 1, true),
    (v_biz_id, v_s2, v_p2, 18000, 48, 1, true),
    (v_biz_id, v_s5, v_p2, 19200, 24, 1, true),
    (v_biz_id, v_s2, v_p4, 33000, 24, 1, true),
    (v_biz_id, v_s5, v_p4, 35500, 12, 1, true),
    (v_biz_id, v_s3, v_p3, 34500, 20, 2, true),
    (v_biz_id, v_s5, v_p3, 38000, 10, 1, true),
    (v_biz_id, v_s4, v_p5, 26500, 30, 3, true),
    (v_biz_id, v_s1, v_p6, 180000, 5, 2, true),
    (v_biz_id, v_s3, v_p7, 89000, 10, 2, true),
    (v_biz_id, v_s1, v_p8, 85000, 15, 2, true)
  ON CONFLICT (business_id, supplier_id, product_id) DO NOTHING;

  -- 9. Quotations
  INSERT INTO public.quotations (
    id, business_id, supplier_id, product_id, requested_qty, quoted_unit_price,
    delivery_days, valid_until, status, channel_reference, notes
  ) VALUES
    ('41000000-0000-4000-8000-000000000001', v_biz_id, v_s1, v_p1, 50, 140000, 2, CURRENT_DATE + 14, 'received', 'EMAIL-QT-8821', 'Harga promo kontrak bulanan, gratis ongkir Bandung-Bogor.'),
    ('41000000-0000-4000-8000-000000000002', v_biz_id, v_s5, v_p1, 50, 148500, 1, CURRENT_DATE + 10, 'received', 'EMAIL-QT-8822', 'Siap kirim same-day jika konfirmasi sebelum 14.00.'),
    ('41000000-0000-4000-8000-000000000003', v_biz_id, v_s2, v_p2, 120, 17800, 1, CURRENT_DATE + 12, 'received', 'EMAIL-QT-8825', 'Batch produksi baru, masa simpan minimal 6 bulan.'),
    ('41000000-0000-4000-8000-000000000004', v_biz_id, v_s3, v_p3, 40, 34000, 2, CURRENT_DATE + 14, 'received', 'WA-QT-9014', 'Kualitas organik tersertifikasi, kemasan botol 1L.')
  ON CONFLICT (id) DO NOTHING;

  -- 10. 14 Days of Realistic Sales History (for Deterministic Forecasting & Charts)
  FOR v_day IN 0..13 LOOP
    v_sold_at := now() - (v_day || ' days')::interval;
    v_inv_no := 'INV-SEED-' || to_char(v_sold_at, 'YYYYMMDD') || '-' || lpad((14 - v_day)::text, 3, '0');

    IF NOT EXISTS (
      SELECT 1 FROM public.sales WHERE business_id = v_biz_id AND invoice_number = v_inv_no
    ) THEN
      INSERT INTO public.sales (
        business_id, invoice_number, customer_name, channel, status,
        total_revenue, total_cogs, sold_at, created_by
      )
      VALUES (
        v_biz_id,
        v_inv_no,
        CASE WHEN v_day % 2 = 0 THEN 'Penjualan Harian Outlet Utama' ELSE 'Pesanan B2B Kafe Mitra' END,
        CASE WHEN v_day % 4 = 0 THEN 'csv_import' ELSE 'manual' END,
        'completed',
        (4 * 245000) + (12 * 32000) + (3 * 68000) + (4 * 58000) + (3 * 45000),
        (4 * 145000) + (12 * 18500) + (3 * 36000) + (4 * 34000) + (3 * 28000),
        v_sold_at,
        v_user_id
      )
      RETURNING id INTO v_sale_id;

      INSERT INTO public.sale_items (business_id, sale_id, product_id, quantity, unit_price, unit_cost, subtotal) VALUES
        (v_biz_id, v_sale_id, v_p1, 4, 245000, 145000, 980000),
        (v_biz_id, v_sale_id, v_p2, 12, 32000, 18500, 384000),
        (v_biz_id, v_sale_id, v_p3, 3, 68000, 36000, 204000),
        (v_biz_id, v_sale_id, v_p4, 4, 58000, 34000, 232000),
        (v_biz_id, v_sale_id, v_p5, 3, 45000, 28000, 135000);
    END IF;
  END LOOP;

  -- 11. Purchase Orders + Items
  INSERT INTO public.purchase_orders (
    id, business_id, po_number, supplier_id, status, total_amount,
    expected_delivery_date, shipment_tracking_code, external_dispatch_status,
    external_dispatch_id, idempotency_key, approved_by, approved_at, submitted_at, notes
  ) VALUES (
    v_po1, v_biz_id, 'PO-20261221-001', v_s4, 'submitted', 1325000,
    CURRENT_DATE + 1, 'KPI-LOG-77482', 'confirmed:webhook', 'WH-KPI-001',
    'IDEM-SEED-PO-001', v_user_id, now() - interval '3 days', now() - interval '3 days',
    'Pengiriman tahap 1 ke gudang Bogor.'
  ) ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.purchase_order_items (
    id, business_id, purchase_order_id, product_id, quantity_ordered, quantity_received, unit_price, subtotal
  ) VALUES (
    '51000000-0000-4000-8000-000000000001', v_biz_id, v_po1, v_p5, 50, 0, 26500, 1325000
  ) ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.purchase_orders (
    id, business_id, po_number, supplier_id, status, total_amount,
    expected_delivery_date, idempotency_key, created_by_agent_task_id, notes
  ) VALUES (
    v_po2, v_biz_id, 'PO-20261226-002', v_s2, 'pending_approval', 2136000,
    CURRENT_DATE + 2, 'IDEM-SEED-PO-002', v_task,
    'Restock otomatis untuk menjaga stok Susu UHT aman 10 hari.'
  ) ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.purchase_order_items (
    id, business_id, purchase_order_id, product_id, quantity_ordered, quantity_received, unit_price, subtotal
  ) VALUES (
    '51000000-0000-4000-8000-000000000002', v_biz_id, v_po2, v_p2, 120, 0, 17800, 2136000
  ) ON CONFLICT (id) DO NOTHING;

  -- 12. Expenses & Payments
  INSERT INTO public.expenses (id, business_id, category, description, amount, expense_date, created_by) VALUES
    ('80000000-0000-4000-8000-000000000001', v_biz_id, 'Sewa & Utilitas', 'Listrik, air, dan internet outlet bulanan', 3850000, CURRENT_DATE - 12, v_user_id),
    ('80000000-0000-4000-8000-000000000002', v_biz_id, 'Gaji Operasional', 'Payroll barista dan staf gudang', 11400000, CURRENT_DATE - 6, v_user_id),
    ('80000000-0000-4000-8000-000000000003', v_biz_id, 'Logistik & Kemasan', 'Pengiriman B2B & pemeliharaan chiller', 1450000, CURRENT_DATE - 3, v_user_id)
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.payments (
    id, business_id, purchase_order_id, supplier_id, amount,
    payment_method, status, paid_at, reference_number, idempotency_key
  ) VALUES (
    '81000000-0000-4000-8000-000000000001', v_biz_id, v_po1, v_s4, 1325000,
    'bank_transfer', 'confirmed', now() - interval '2 days', 'TRF-BCA-882910', 'IDEM-SEED-PAY-001'
  ) ON CONFLICT (id) DO NOTHING;

  -- 13. Stock Movements Sample
  INSERT INTO public.stock_movements (
    id, business_id, product_id, movement_type, quantity_delta, quantity_after, reference_type, notes, created_by
  ) VALUES
    ('82000000-0000-4000-8000-000000000001', v_biz_id, v_p1, 'sale', -4, 12, 'sale', 'Pengurangan stok otomatis dari penjualan harian', v_user_id),
    ('82000000-0000-4000-8000-000000000002', v_biz_id, v_p2, 'sale', -12, 28, 'sale', 'Pengurangan stok otomatis dari penjualan harian', v_user_id),
    ('82000000-0000-4000-8000-000000000003', v_biz_id, v_p5, 'purchase_receipt', 30, 42, 'purchase_order', 'Penerimaan barang PO sebelumnya terverifikasi', v_user_id)
  ON CONFLICT (id) DO NOTHING;

  -- 14. Seeded Agent Task, Tool Logs & Pending HITL Approval
  INSERT INTO public.agent_tasks (
    id, business_id, created_by, instruction, status, plan_steps, summary, model_used
  ) VALUES (
    v_task,
    v_biz_id,
    v_user_id,
    'Pantau stok Susu UHT dan siapkan draft PO dari supplier tercepat & termurah.',
    'awaiting_approval',
    '[
      {"id":"st-1","title":"Membaca posisi stok aktual & batas aman tiap SKU","toolName":"get_inventory","status":"completed","durationMs":42,"detail":"8 SKU aktif dibaca; Susu UHT tersisa 28 L (di bawah minimum 30 L)."},
      {"id":"st-2","title":"Menghitung proyeksi kebutuhan 10 hari (deterministik)","toolName":"calculate_demand","status":"completed","durationMs":31,"detail":"Kecepatan 12 L/hari -> proyeksi 10 hari butuh 120 liter."},
      {"id":"st-3","title":"Membandingkan penawaran & skor reliabilitas supplier","toolName":"compare_quotations","status":"completed","durationMs":35,"detail":"CV Sumber Dairy Nusantara unggul (Rp 17.800/L, H+1) dibanding alternatif."},
      {"id":"st-4","title":"Menyusun draft PO & menjeda eksekusi di Gerbang HITL","toolName":"create_purchase_order","status":"awaiting_approval","durationMs":68,"detail":"PO-20261226-002 senilai Rp 2.136.000 menunggu otorisasi Owner."}
    ]'::jsonb,
    'Draft PO-20261226-002 untuk 120 liter Susu UHT dari CV Sumber Dairy Nusantara (Rp 2.136.000) menunggu persetujuan Owner.',
    'gemini-3.5-flash-lite'
  ) ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.agent_tool_logs (
    id, business_id, task_id, tool_name, input_payload, output_payload, status, duration_ms
  ) VALUES
    ('61000000-0000-4000-8000-000000000001', v_biz_id, v_task, 'get_inventory', '{"business_id":"10000000-0000-4000-8000-000000000001"}'::jsonb, '{"total_skus":8,"low_stock_skus":4}'::jsonb, 'success', 42),
    ('61000000-0000-4000-8000-000000000002', v_biz_id, v_task, 'calculate_demand', '{"horizon_days":10,"product_id":"30000000-0000-4000-8000-000000000002"}'::jsonb, '{"avg_daily_demand":12,"projected_10d":120}'::jsonb, 'success', 31),
    ('61000000-0000-4000-8000-000000000003', v_biz_id, v_task, 'create_purchase_order', '{"supplier_id":"40000000-0000-4000-8000-000000000002","total_amount":2136000}'::jsonb, '{"po_number":"PO-20261226-002","requires_human_approval":true}'::jsonb, 'blocked_for_approval', 68)
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.approvals (
    id, business_id, task_id, action_type, title, summary, target_entity_id,
    supplier_name, amount, payload_snapshot, payload_hash, status, expires_at
  ) VALUES (
    v_apr,
    v_biz_id,
    v_task,
    'submit_purchase_order',
    'Kirim Purchase Order PO-20261226-002',
    'Pengadaan 120 liter Susu UHT Full Cream Barista ke CV Sumber Dairy Nusantara (Estimasi tiba 1 hari, Net 7).',
    v_po2,
    'CV Sumber Dairy Nusantara',
    2136000,
    jsonb_build_object(
      'poId', v_po2,
      'poNumber', 'PO-20261226-002',
      'supplierId', v_s2,
      'supplierName', 'CV Sumber Dairy Nusantara',
      'totalAmount', 2136000
    ),
    'SEED-PO-002-HASH',
    'pending',
    now() + interval '24 hours'
  ) ON CONFLICT (id) DO NOTHING;

  -- 15. Notifications
  INSERT INTO public.notifications (id, business_id, type, title, message, severity, is_read) VALUES
    ('90000000-0000-4000-8000-000000000001', v_biz_id, 'approval_required', 'Persetujuan PO Dibutuhkan', 'PO-20261226-002 (CV Sumber Dairy Nusantara — Rp 2.136.000) menunggu konfirmasi Owner.', 'warning', false),
    ('90000000-0000-4000-8000-000000000002', v_biz_id, 'low_stock', '4 SKU di Bawah Batas Aman', 'Biji Kopi Arabika Gayo, Susu UHT, Sirup Gula Aren, dan Oat Milk membutuhkan restock segera.', 'critical', false)
  ON CONFLICT (id) DO NOTHING;
END $$;

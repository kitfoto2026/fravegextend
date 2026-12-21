CREATE TABLE public.store_carts (token_hash text PRIMARY KEY, items jsonb NOT NULL DEFAULT '[]'::jsonb, updated_at timestamptz NOT NULL DEFAULT now());
GRANT ALL ON public.store_carts TO service_role;
ALTER TABLE public.store_carts ENABLE ROW LEVEL SECURITY;
CREATE TABLE public.newsletter_subscriptions (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), email text NOT NULL UNIQUE, created_at timestamptz NOT NULL DEFAULT now());
GRANT INSERT ON public.newsletter_subscriptions TO anon, authenticated;
GRANT ALL ON public.newsletter_subscriptions TO service_role;
ALTER TABLE public.newsletter_subscriptions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Visitors subscribe with valid email" ON public.newsletter_subscriptions FOR INSERT TO anon, authenticated WITH CHECK (length(email) BETWEEN 5 AND 254 AND email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$');
CREATE FUNCTION public.read_store_cart(cart_token text) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$ BEGIN IF cart_token !~ '^[a-f0-9]{64}$' THEN RAISE EXCEPTION 'Invalid cart'; END IF; RETURN coalesce((SELECT items FROM public.store_carts WHERE token_hash = encode(extensions.digest(cart_token, 'sha256'),'hex')), '[]'::jsonb); END $$;
CREATE FUNCTION public.write_store_cart(cart_token text, cart_items jsonb) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$ DECLARE item jsonb; BEGIN IF cart_token !~ '^[a-f0-9]{64}$' OR jsonb_typeof(cart_items) <> 'array' OR jsonb_array_length(cart_items) > 100 THEN RAISE EXCEPTION 'Invalid cart'; END IF; FOR item IN SELECT value FROM jsonb_array_elements(cart_items) LOOP IF jsonb_typeof(item->'id') <> 'string' OR length(item->>'id') > 200 OR (item->>'qty') !~ '^[0-9]+$' OR (item->>'qty')::int NOT BETWEEN 1 AND 99 THEN RAISE EXCEPTION 'Invalid cart item'; END IF; END LOOP; INSERT INTO public.store_carts(token_hash,items) VALUES (encode(extensions.digest(cart_token,'sha256'),'hex'),cart_items) ON CONFLICT(token_hash) DO UPDATE SET items=excluded.items,updated_at=now(); END $$;
REVOKE ALL ON FUNCTION public.read_store_cart(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.write_store_cart(text,jsonb) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.read_store_cart(text) TO anon,authenticated;
GRANT EXECUTE ON FUNCTION public.write_store_cart(text,jsonb) TO anon,authenticated;
CREATE TABLE public.checkout_links (
  product_id text PRIMARY KEY,
  url text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.checkout_links TO anon, authenticated;
GRANT ALL ON public.checkout_links TO service_role;
ALTER TABLE public.checkout_links ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read checkout links" ON public.checkout_links FOR SELECT TO anon, authenticated USING (true);

CREATE TABLE public.tracking_settings (
  id smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  meta_pixel_id text NOT NULL DEFAULT '',
  meta_enabled boolean NOT NULL DEFAULT false,
  google_tag_id text NOT NULL DEFAULT '',
  google_ads_conversion_id text NOT NULL DEFAULT '',
  google_ads_conversion_label text NOT NULL DEFAULT '',
  google_enabled boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.tracking_settings TO anon, authenticated;
GRANT ALL ON public.tracking_settings TO service_role;
ALTER TABLE public.tracking_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read tracking settings" ON public.tracking_settings FOR SELECT TO anon, authenticated USING (true);
INSERT INTO public.tracking_settings (id) VALUES (1);
DROP POLICY IF EXISTS "Public read checkout links" ON public.checkout_links;
DROP POLICY IF EXISTS "Public read tracking settings" ON public.tracking_settings;
REVOKE ALL ON public.checkout_links FROM anon, authenticated;
REVOKE ALL ON public.tracking_settings FROM anon, authenticated;
GRANT ALL ON public.checkout_links TO service_role;
GRANT ALL ON public.tracking_settings TO service_role;
CREATE TABLE public.product_prices (
 product_id text PRIMARY KEY,
 price numeric(14,2) NOT NULL CHECK (price > 0),
 updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.product_prices TO service_role;
ALTER TABLE public.product_prices ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.product_prices IS 'Per-product selling price overrides; server-only reads and authenticated shared-password admin writes.';
CREATE TABLE public.tracked_orders (
  order_id text PRIMARY KEY,
  platform text NOT NULL DEFAULT 'appmax',
  shopify_order_id text,
  product text,
  value numeric(14,2),
  currency text NOT NULL DEFAULT 'BRL',
  payment_status text NOT NULL,
  last_event text NOT NULL,
  campaign jsonb NOT NULL DEFAULT '{}'::jsonb,
  customer jsonb NOT NULL DEFAULT '{}'::jsonb,
  approved_at timestamptz,
  meta_status text NOT NULL DEFAULT 'not_applicable',
  meta_error text,
  google_status text NOT NULL DEFAULT 'not_applicable',
  google_error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.tracked_orders TO service_role;
ALTER TABLE public.tracked_orders ENABLE ROW LEVEL SECURITY;
CREATE INDEX tracked_orders_created_idx ON public.tracked_orders (created_at DESC);

CREATE TABLE public.integration_secrets (
  key text PRIMARY KEY,
  value text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.integration_secrets TO service_role;
ALTER TABLE public.integration_secrets ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.tracking_settings ADD COLUMN IF NOT EXISTS meta_test_event_code text NOT NULL DEFAULT '';
ALTER TABLE public.tracking_settings ADD COLUMN IF NOT EXISTS meta_capi_enabled boolean NOT NULL DEFAULT false;
ALTER TABLE public.tracked_orders ADD COLUMN IF NOT EXISTS provider_order_id text;
ALTER TABLE public.tracked_orders ADD COLUMN IF NOT EXISTS approval_source_time text;
CREATE OR REPLACE FUNCTION public.record_appmax_confirmation(p_order jsonb) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.tracked_orders (order_id,provider_order_id,platform,shopify_order_id,product,value,currency,payment_status,last_event,campaign,approved_at,approval_source_time,meta_status,google_status)
  VALUES(p_order->>'key',p_order->>'orderId','appmax',p_order->>'shopifyOrderId',p_order->>'product',(p_order->>'value')::numeric,p_order->>'currency',p_order->>'status',p_order->>'event',COALESCE(p_order->'campaign','{}'),(p_order->>'approvedAt')::timestamptz,p_order->>'approvalSourceTime',CASE WHEN p_order->>'status'='approved' THEN 'not_configured' ELSE 'not_applicable' END,CASE WHEN p_order->>'status'='approved' THEN 'not_configured' ELSE 'not_applicable' END)
  ON CONFLICT(order_id) DO UPDATE SET
    payment_status=CASE WHEN tracked_orders.approval_source_time IS NOT NULL AND excluded.payment_status IN ('pending','other','approved') THEN tracked_orders.payment_status ELSE excluded.payment_status END,
    value=CASE WHEN tracked_orders.approval_source_time IS NOT NULL THEN tracked_orders.value ELSE COALESCE(excluded.value,tracked_orders.value) END,
    currency=CASE WHEN tracked_orders.approval_source_time IS NOT NULL THEN tracked_orders.currency ELSE excluded.currency END,
    approved_at=COALESCE(tracked_orders.approved_at,excluded.approved_at),
    approval_source_time=COALESCE(tracked_orders.approval_source_time,excluded.approval_source_time),
    product=COALESCE(tracked_orders.product,excluded.product),
    shopify_order_id=COALESCE(tracked_orders.shopify_order_id,excluded.shopify_order_id),
    campaign=tracked_orders.campaign || excluded.campaign,
    meta_status=CASE WHEN excluded.payment_status='approved' AND tracked_orders.meta_status='not_applicable' THEN 'not_configured' ELSE tracked_orders.meta_status END,
    google_status=CASE WHEN excluded.payment_status='approved' AND tracked_orders.google_status='not_applicable' THEN 'not_configured' ELSE tracked_orders.google_status END,
    last_event=excluded.last_event,updated_at=now();
END; $$;
REVOKE ALL ON FUNCTION public.record_appmax_confirmation(jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.record_appmax_confirmation(jsonb) TO service_role;
ALTER TABLE public.tracking_settings ADD COLUMN IF NOT EXISTS shopify_domain text NOT NULL DEFAULT '';
ALTER TABLE public.tracking_settings ADD COLUMN IF NOT EXISTS appmax_site_id text NOT NULL DEFAULT '';
ALTER TABLE public.tracking_settings ADD COLUMN IF NOT EXISTS appmax_enabled boolean NOT NULL DEFAULT false;
ALTER TABLE public.tracked_orders ADD COLUMN IF NOT EXISTS confirmed_at timestamptz;
CREATE OR REPLACE FUNCTION public.record_appmax_confirmation(p_order jsonb) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.tracked_orders (order_id,provider_order_id,platform,shopify_order_id,product,value,currency,payment_status,last_event,campaign,approved_at,approval_source_time,confirmed_at,meta_status,google_status)
  VALUES(p_order->>'key',p_order->>'orderId','appmax',p_order->>'shopifyOrderId',p_order->>'product',(p_order->>'value')::numeric,p_order->>'currency',p_order->>'status',p_order->>'event',COALESCE(p_order->'campaign','{}'),(p_order->>'approvedAt')::timestamptz,p_order->>'approvalSourceTime',CASE WHEN p_order->>'status'='approved' THEN now() ELSE NULL END,CASE WHEN p_order->>'status'='approved' THEN 'not_configured' ELSE 'not_applicable' END,CASE WHEN p_order->>'status'='approved' THEN 'not_configured' ELSE 'not_applicable' END)
  ON CONFLICT(order_id) DO UPDATE SET
    payment_status=CASE WHEN tracked_orders.confirmed_at IS NOT NULL AND excluded.payment_status IN ('pending','other','approved') THEN tracked_orders.payment_status ELSE excluded.payment_status END,
    value=CASE WHEN tracked_orders.confirmed_at IS NOT NULL THEN tracked_orders.value ELSE COALESCE(excluded.value,tracked_orders.value) END,
    currency=CASE WHEN tracked_orders.confirmed_at IS NOT NULL THEN tracked_orders.currency ELSE excluded.currency END,
    approved_at=CASE WHEN tracked_orders.confirmed_at IS NOT NULL THEN tracked_orders.approved_at ELSE excluded.approved_at END,
    approval_source_time=CASE WHEN tracked_orders.confirmed_at IS NOT NULL THEN tracked_orders.approval_source_time ELSE excluded.approval_source_time END,
    confirmed_at=COALESCE(tracked_orders.confirmed_at,excluded.confirmed_at),
    product=COALESCE(tracked_orders.product,excluded.product),
    shopify_order_id=COALESCE(tracked_orders.shopify_order_id,excluded.shopify_order_id),
    campaign=tracked_orders.campaign || excluded.campaign,
    meta_status=CASE WHEN excluded.payment_status='approved' AND tracked_orders.meta_status='not_applicable' THEN 'not_configured' ELSE tracked_orders.meta_status END,
    google_status=CASE WHEN excluded.payment_status='approved' AND tracked_orders.google_status='not_applicable' THEN 'not_configured' ELSE tracked_orders.google_status END,
    last_event=excluded.last_event,updated_at=now();
END; $$;
REVOKE ALL ON FUNCTION public.record_appmax_confirmation(jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.record_appmax_confirmation(jsonb) TO service_role;
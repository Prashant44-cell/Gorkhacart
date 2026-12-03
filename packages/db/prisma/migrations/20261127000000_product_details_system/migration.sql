-- GorkhaKart Product Details, Variants, Specifications, Box Contents,
-- Warranty, Offers/Cashback, Verified Reviews, Multi-Warehouse Inventory,
-- Analytics Events, and Immutable Order Snapshots Migration

CREATE TABLE IF NOT EXISTS "brands" (
  "id" UUID NOT NULL,
  "name" TEXT NOT NULL,
  "slug" TEXT NOT NULL,
  "logo_url" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "brands_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "brands_name_key" ON "brands"("name");
CREATE UNIQUE INDEX IF NOT EXISTS "brands_slug_key" ON "brands"("slug");

ALTER TABLE "products"
  ADD COLUMN IF NOT EXISTS "slug" TEXT,
  ADD COLUMN IF NOT EXISTS "brand_id" UUID,
  ADD COLUMN IF NOT EXISTS "base_price_npr" DECIMAL(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "compare_at_price_npr" DECIMAL(12,2),
  ADD COLUMN IF NOT EXISTS "tax_category" TEXT NOT NULL DEFAULT 'standard_vat_13',
  ADD COLUMN IF NOT EXISTS "short_description" TEXT,
  ADD COLUMN IF NOT EXISTS "status" TEXT NOT NULL DEFAULT 'ACTIVE',
  ADD COLUMN IF NOT EXISTS "warranty_id" UUID,
  ADD COLUMN IF NOT EXISTS "usage_instructions" TEXT,
  ADD COLUMN IF NOT EXISTS "care_instructions" TEXT,
  ADD COLUMN IF NOT EXISTS "return_policy_summary" TEXT,
  ADD COLUMN IF NOT EXISTS "delivery_eligible" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS "fragile" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "sensitive" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "requires_insurance" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "hub_to_door_required" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS "blocked_related_ids" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  ADD COLUMN IF NOT EXISTS "seo_title" TEXT,
  ADD COLUMN IF NOT EXISTS "seo_description" TEXT,
  ADD COLUMN IF NOT EXISTS "deleted_at" TIMESTAMP(3);

CREATE UNIQUE INDEX IF NOT EXISTS "products_slug_key" ON "products"("slug");
CREATE INDEX IF NOT EXISTS "products_brand_id_idx" ON "products"("brand_id");
CREATE INDEX IF NOT EXISTS "products_status_is_active_deleted_at_idx" ON "products"("status", "is_active", "deleted_at");

DO $$ BEGIN
  ALTER TABLE "products" ADD CONSTRAINT "products_brand_id_fkey"
    FOREIGN KEY ("brand_id") REFERENCES "brands"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
  ALTER TABLE "products" ADD CONSTRAINT "products_non_negative_price_chk"
    CHECK ("base_price_npr" >= 0 AND ("compare_at_price_npr" IS NULL OR "compare_at_price_npr" >= "base_price_npr"));
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS "product_variants" (
  "id" UUID NOT NULL,
  "product_id" UUID NOT NULL,
  "sku" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "attributes_json" JSONB NOT NULL DEFAULT '{}',
  "price_npr" DECIMAL(12,2) NOT NULL,
  "compare_at_price_npr" DECIMAL(12,2),
  "image_id" UUID,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "deleted_at" TIMESTAMP(3),
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "product_variants_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "product_variants_price_chk" CHECK ("price_npr" >= 0 AND ("compare_at_price_npr" IS NULL OR "compare_at_price_npr" >= "price_npr")),
  CONSTRAINT "product_variants_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "product_variants_sku_key" ON "product_variants"("sku");
CREATE INDEX IF NOT EXISTS "product_variants_product_id_is_active_idx" ON "product_variants"("product_id", "is_active");

CREATE TABLE IF NOT EXISTS "product_images" (
  "id" UUID NOT NULL,
  "product_id" UUID NOT NULL,
  "variant_id" UUID,
  "url" TEXT NOT NULL,
  "alt_text" TEXT NOT NULL,
  "sort_order" INTEGER NOT NULL DEFAULT 0,
  "width" INTEGER,
  "height" INTEGER,
  "copyright_source" TEXT,
  "is_primary" BOOLEAN NOT NULL DEFAULT false,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "product_images_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "product_images_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "product_images_variant_id_fkey" FOREIGN KEY ("variant_id") REFERENCES "product_variants"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "product_images_product_id_sort_order_idx" ON "product_images"("product_id", "sort_order");
CREATE INDEX IF NOT EXISTS "product_images_variant_id_idx" ON "product_images"("variant_id");

CREATE TABLE IF NOT EXISTS "product_specifications" (
  "id" UUID NOT NULL,
  "product_id" UUID NOT NULL,
  "specification_group" TEXT NOT NULL DEFAULT 'General',
  "specification_key" TEXT NOT NULL,
  "specification_value" TEXT NOT NULL,
  "sort_order" INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT "product_specifications_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "product_specifications_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "product_specifications_product_id_sort_order_idx" ON "product_specifications"("product_id", "sort_order");

CREATE TABLE IF NOT EXISTS "product_box_contents" (
  "id" UUID NOT NULL,
  "product_id" UUID NOT NULL,
  "item_name" TEXT NOT NULL,
  "quantity" INTEGER NOT NULL DEFAULT 1,
  "sort_order" INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT "product_box_contents_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "product_box_contents_qty_chk" CHECK ("quantity" > 0),
  CONSTRAINT "product_box_contents_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "product_box_contents_product_id_sort_order_idx" ON "product_box_contents"("product_id", "sort_order");

CREATE TABLE IF NOT EXISTS "product_warranty" (
  "id" UUID NOT NULL,
  "product_id" UUID NOT NULL,
  "duration_months" INTEGER NOT NULL,
  "provider" TEXT NOT NULL,
  "coverage" TEXT NOT NULL,
  "exclusions" TEXT,
  "instructions" TEXT,
  "document_url" TEXT,
  CONSTRAINT "product_warranty_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "product_warranty_duration_chk" CHECK ("duration_months" >= 0),
  CONSTRAINT "product_warranty_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "product_warranty_product_id_key" ON "product_warranty"("product_id");

CREATE TABLE IF NOT EXISTS "product_offers" (
  "id" UUID NOT NULL,
  "product_id" UUID NOT NULL,
  "variant_id" UUID,
  "title" TEXT NOT NULL,
  "description" TEXT,
  "payment_method" TEXT NOT NULL,
  "offer_type" TEXT NOT NULL,
  "discount_value" DECIMAL(12,2) NOT NULL DEFAULT 0,
  "cashback_value" DECIMAL(12,2) NOT NULL DEFAULT 0,
  "minimum_order_npr" DECIMAL(12,2) NOT NULL DEFAULT 0,
  "maximum_discount_npr" DECIMAL(12,2),
  "starts_at" TIMESTAMP(3) NOT NULL,
  "ends_at" TIMESTAMP(3) NOT NULL,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "terms" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "product_offers_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "product_offers_values_chk" CHECK ("discount_value" >= 0 AND "cashback_value" >= 0 AND "minimum_order_npr" >= 0 AND "ends_at" >= "starts_at"),
  CONSTRAINT "product_offers_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "product_offers_variant_id_fkey" FOREIGN KEY ("variant_id") REFERENCES "product_variants"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "product_offers_product_id_is_active_starts_at_ends_at_idx" ON "product_offers"("product_id", "is_active", "starts_at", "ends_at");
CREATE INDEX IF NOT EXISTS "product_offers_variant_id_idx" ON "product_offers"("variant_id");

CREATE TABLE IF NOT EXISTS "product_reviews" (
  "id" UUID NOT NULL,
  "product_id" UUID NOT NULL,
  "customer_id" UUID NOT NULL,
  "order_id" UUID NOT NULL,
  "order_item_id" TEXT NOT NULL,
  "rating" INTEGER NOT NULL,
  "title" TEXT NOT NULL,
  "body" TEXT NOT NULL,
  "is_verified_purchase" BOOLEAN NOT NULL DEFAULT true,
  "status" TEXT NOT NULL DEFAULT 'APPROVED',
  "admin_response" TEXT,
  "report_count" INTEGER NOT NULL DEFAULT 0,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "product_reviews_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "product_reviews_rating_chk" CHECK ("rating" >= 1 AND "rating" <= 5),
  CONSTRAINT "product_reviews_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "product_reviews_order_item_id_key" ON "product_reviews"("order_item_id");
CREATE INDEX IF NOT EXISTS "product_reviews_product_id_status_created_at_idx" ON "product_reviews"("product_id", "status", "created_at");
CREATE INDEX IF NOT EXISTS "product_reviews_customer_id_idx" ON "product_reviews"("customer_id");

CREATE TABLE IF NOT EXISTS "review_media" (
  "id" UUID NOT NULL,
  "review_id" UUID NOT NULL,
  "url" TEXT NOT NULL,
  "alt_text" TEXT NOT NULL,
  "sort_order" INTEGER NOT NULL DEFAULT 0,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "review_media_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "review_media_review_id_fkey" FOREIGN KEY ("review_id") REFERENCES "product_reviews"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "review_media_review_id_idx" ON "review_media"("review_id");

CREATE TABLE IF NOT EXISTS "warehouses" (
  "id" UUID NOT NULL,
  "code" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "district" TEXT NOT NULL,
  "province" TEXT NOT NULL,
  "address" TEXT NOT NULL,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "warehouses_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "warehouses_code_key" ON "warehouses"("code");

CREATE TABLE IF NOT EXISTS "inventory_records" (
  "id" UUID NOT NULL,
  "variant_id" UUID NOT NULL,
  "warehouse_id" UUID NOT NULL,
  "available_quantity" INTEGER NOT NULL DEFAULT 0,
  "reserved_quantity" INTEGER NOT NULL DEFAULT 0,
  "damaged_quantity" INTEGER NOT NULL DEFAULT 0,
  "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "inventory_records_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "inventory_records_qty_chk" CHECK ("available_quantity" >= 0 AND "reserved_quantity" >= 0 AND "damaged_quantity" >= 0),
  CONSTRAINT "inventory_records_variant_id_fkey" FOREIGN KEY ("variant_id") REFERENCES "product_variants"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "inventory_records_warehouse_id_fkey" FOREIGN KEY ("warehouse_id") REFERENCES "warehouses"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS "inventory_records_variant_id_warehouse_id_key" ON "inventory_records"("variant_id", "warehouse_id");
CREATE INDEX IF NOT EXISTS "inventory_records_warehouse_id_idx" ON "inventory_records"("warehouse_id");

CREATE TABLE IF NOT EXISTS "inventory_movements" (
  "id" UUID NOT NULL,
  "variant_id" UUID NOT NULL,
  "warehouse_id" UUID NOT NULL,
  "movement_type" TEXT NOT NULL,
  "quantity" INTEGER NOT NULL,
  "reference_type" TEXT NOT NULL,
  "reference_id" TEXT NOT NULL,
  "reason" TEXT NOT NULL,
  "created_by" TEXT NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "inventory_movements_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "inventory_movements_variant_id_fkey" FOREIGN KEY ("variant_id") REFERENCES "product_variants"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "inventory_movements_warehouse_id_fkey" FOREIGN KEY ("warehouse_id") REFERENCES "warehouses"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "inventory_movements_variant_id_created_at_idx" ON "inventory_movements"("variant_id", "created_at");
CREATE INDEX IF NOT EXISTS "inventory_movements_reference_type_reference_id_idx" ON "inventory_movements"("reference_type", "reference_id");

CREATE TABLE IF NOT EXISTS "product_events" (
  "id" UUID NOT NULL,
  "product_id" UUID NOT NULL,
  "variant_id" UUID,
  "customer_id_nullable" TEXT,
  "session_id" TEXT NOT NULL,
  "event_type" TEXT NOT NULL,
  "campaign_code_nullable" TEXT,
  "metadata_json" JSONB NOT NULL DEFAULT '{}',
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "product_events_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "product_events_product_id_fkey" FOREIGN KEY ("product_id") REFERENCES "products"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "product_events_variant_id_fkey" FOREIGN KEY ("variant_id") REFERENCES "product_variants"("id") ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX IF NOT EXISTS "product_events_product_id_event_type_created_at_idx" ON "product_events"("product_id", "event_type", "created_at");
CREATE INDEX IF NOT EXISTS "product_events_session_id_created_at_idx" ON "product_events"("session_id", "created_at");

ALTER TABLE "orders"
  ADD COLUMN IF NOT EXISTS "delivery_snapshot" JSONB,
  ADD COLUMN IF NOT EXISTS "offer_snapshot" JSONB,
  ADD COLUMN IF NOT EXISTS "cashback_amount_npr" DECIMAL(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS "cashback_status" TEXT NOT NULL DEFAULT 'NONE';

ALTER TABLE "order_items"
  ADD COLUMN IF NOT EXISTS "variant_id" UUID,
  ADD COLUMN IF NOT EXISTS "tax_snapshot" JSONB NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS "offer_snapshot" JSONB NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS "cashback_snapshot" JSONB NOT NULL DEFAULT '{}';

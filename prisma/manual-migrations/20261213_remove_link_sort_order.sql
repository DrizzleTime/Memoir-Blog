BEGIN;

DROP INDEX IF EXISTS "links_is_active_sort_order_created_at_idx";

ALTER TABLE "links" DROP COLUMN IF EXISTS "sort_order";

CREATE INDEX IF NOT EXISTS "links_is_active_created_at_id_idx"
  ON "links" ("is_active", "created_at", "id");

COMMIT;

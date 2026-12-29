-- Add weighted tsvector column and GIN index for permission-aware full-text search
ALTER TABLE "documents" ADD COLUMN IF NOT EXISTS "search_vector" tsvector;

CREATE OR REPLACE FUNCTION documents_search_vector_update() RETURNS trigger AS $$
BEGIN
  NEW.search_vector :=
    setweight(to_tsvector('english', coalesce(NEW.title, '')), 'A') ||
    setweight(to_tsvector('english', array_to_string(coalesce(NEW.tags, ARRAY[]::text[]), ' ')), 'B') ||
    setweight(jsonb_to_tsvector('english', coalesce(NEW.content_json, '{}'::jsonb), '["string"]'), 'C');
  RETURN NEW;
END
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_documents_search_vector ON "documents";
CREATE TRIGGER trg_documents_search_vector
  BEFORE INSERT OR UPDATE OF title, tags, content_json
  ON "documents"
  FOR EACH ROW
  EXECUTE FUNCTION documents_search_vector_update();

CREATE INDEX IF NOT EXISTS "documents_search_vector_gin_idx"
  ON "documents" USING GIN ("search_vector");

-- Backfill existing documents
UPDATE "documents" SET title = title;

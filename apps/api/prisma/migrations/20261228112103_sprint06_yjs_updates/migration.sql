-- AlterTable
ALTER TABLE "documents" ADD COLUMN     "yjs_state" BYTEA;

-- CreateTable
CREATE TABLE "yjs_updates" (
    "id" BIGSERIAL NOT NULL,
    "document_id" UUID NOT NULL,
    "update_blob" BYTEA NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "yjs_updates_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "yjs_updates_document_id_id_idx" ON "yjs_updates"("document_id", "id");

-- AddForeignKey
ALTER TABLE "yjs_updates" ADD CONSTRAINT "yjs_updates_document_id_fkey" FOREIGN KEY ("document_id") REFERENCES "documents"("id") ON DELETE CASCADE ON UPDATE CASCADE;

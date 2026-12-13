BEGIN;

CREATE TYPE "AiTraceFeature" AS ENUM ('ARTICLE_SUMMARY', 'COMMENT_MODERATION');

CREATE TABLE "ai_traces" (
    "id" SERIAL NOT NULL,
    "feature" "AiTraceFeature" NOT NULL,
    "model" TEXT NOT NULL,
    "succeeded" BOOLEAN NOT NULL,
    "duration_ms" INTEGER NOT NULL,
    "http_status" INTEGER,
    "input_tokens" INTEGER,
    "output_tokens" INTEGER,
    "error" TEXT,
    "comment_id" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_traces_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "ai_traces_created_at_id_idx" ON "ai_traces" ("created_at", "id");

COMMIT;

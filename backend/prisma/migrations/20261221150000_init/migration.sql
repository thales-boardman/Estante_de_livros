-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateTable
CREATE TABLE "books" (
    "id" VARCHAR(30) NOT NULL,
    "title" VARCHAR(180) NOT NULL,
    "author" VARCHAR(160) NOT NULL,
    "genre" VARCHAR(80),
    "publication_year" SMALLINT,
    "cover_url" VARCHAR(2048),
    "reading_finished_at" DATE,
    "rating" DECIMAL(2,1),
    "review" TEXT,
    "favorite_part" TEXT,
    "notes" TEXT,
    "is_favorite" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "books_pkey" PRIMARY KEY ("id")
);

-- Keep persisted values inside the ranges accepted by the API.
ALTER TABLE "books" ADD CONSTRAINT "books_rating_range_check"
    CHECK ("rating" IS NULL OR ("rating" >= 0 AND "rating" <= 5));

ALTER TABLE "books" ADD CONSTRAINT "books_publication_year_range_check"
    CHECK ("publication_year" IS NULL OR ("publication_year" BETWEEN 1000 AND 9999));

-- CreateIndex
CREATE INDEX "books_genre_idx" ON "books"("genre");

-- CreateIndex
CREATE INDEX "books_is_favorite_idx" ON "books"("is_favorite");

-- CreateIndex
CREATE INDEX "books_created_at_idx" ON "books"("created_at");

-- CreateIndex
CREATE INDEX "books_rating_idx" ON "books"("rating");

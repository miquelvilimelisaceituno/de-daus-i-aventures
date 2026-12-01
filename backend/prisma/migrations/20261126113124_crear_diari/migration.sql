-- CreateEnum
CREATE TYPE "session_status" AS ENUM ('scheduled', 'played', 'cancelled');

-- CreateEnum
CREATE TYPE "encounter_type" AS ENUM ('combat', 'social', 'exploration', 'discovery');

-- CreateEnum
CREATE TYPE "encounter_status" AS ENUM ('planned', 'played');

-- CreateTable
CREATE TABLE "sessions" (
    "id" UUID NOT NULL,
    "campaign_id" UUID NOT NULL,
    "number" INTEGER NOT NULL,
    "title" VARCHAR(120) NOT NULL,
    "summary" TEXT,
    "starts_at" TIMESTAMPTZ NOT NULL,
    "ends_at" TIMESTAMPTZ,
    "status" "session_status" NOT NULL DEFAULT 'scheduled',
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "encounters" (
    "id" UUID NOT NULL,
    "campaign_id" UUID NOT NULL,
    "session_id" UUID NOT NULL,
    "position" INTEGER NOT NULL,
    "title" VARCHAR(120) NOT NULL,
    "type" "encounter_type" NOT NULL,
    "description" TEXT,
    "status" "encounter_status" NOT NULL DEFAULT 'planned',
    "location_id" UUID,
    "location_type" "entity_type" NOT NULL DEFAULT 'location',
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "encounters_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "encounter_entities" (
    "encounter_id" UUID NOT NULL,
    "entity_id" UUID NOT NULL,
    "campaign_id" UUID NOT NULL,

    CONSTRAINT "encounter_entities_pkey" PRIMARY KEY ("encounter_id","entity_id")
);

-- CreateIndex
CREATE INDEX "sessions_campaign_id_starts_at_idx" ON "sessions"("campaign_id", "starts_at");

-- CreateIndex
CREATE UNIQUE INDEX "sessions_campaign_id_number_key" ON "sessions"("campaign_id", "number");

-- CreateIndex
CREATE UNIQUE INDEX "sessions_id_campaign_id_key" ON "sessions"("id", "campaign_id");

-- CreateIndex
CREATE INDEX "encounters_session_id_position_idx" ON "encounters"("session_id", "position");

-- CreateIndex
CREATE INDEX "encounters_location_id_idx" ON "encounters"("location_id");

-- CreateIndex
CREATE UNIQUE INDEX "encounters_id_campaign_id_key" ON "encounters"("id", "campaign_id");

-- CreateIndex
CREATE INDEX "encounter_entities_entity_id_idx" ON "encounter_entities"("entity_id");

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_campaign_id_fkey" FOREIGN KEY ("campaign_id") REFERENCES "campaigns"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "encounters" ADD CONSTRAINT "encounters_campaign_id_fkey" FOREIGN KEY ("campaign_id") REFERENCES "campaigns"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "encounters" ADD CONSTRAINT "encounters_session_id_campaign_id_fkey" FOREIGN KEY ("session_id", "campaign_id") REFERENCES "sessions"("id", "campaign_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "encounters" ADD CONSTRAINT "encounters_location_id_campaign_id_location_type_fkey" FOREIGN KEY ("location_id", "campaign_id", "location_type") REFERENCES "entities"("id", "campaign_id", "type") ON DELETE NO ACTION ON UPDATE NO ACTION;

-- AddForeignKey
ALTER TABLE "encounter_entities" ADD CONSTRAINT "encounter_entities_campaign_id_fkey" FOREIGN KEY ("campaign_id") REFERENCES "campaigns"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "encounter_entities" ADD CONSTRAINT "encounter_entities_encounter_id_campaign_id_fkey" FOREIGN KEY ("encounter_id", "campaign_id") REFERENCES "encounters"("id", "campaign_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "encounter_entities" ADD CONSTRAINT "encounter_entities_entity_id_campaign_id_fkey" FOREIGN KEY ("entity_id", "campaign_id") REFERENCES "entities"("id", "campaign_id") ON DELETE NO ACTION ON UPDATE CASCADE;

-- Afegit a mà: Prisma no sap expressar els CHECK (CRUD §2). No els toqueu en futures migracions.
-- Una sessió no pot acabar abans de començar (D29).
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_ends_after_starts" CHECK ("ends_at" IS NULL OR "ends_at" > "starts_at");

-- El lloc d'un encontre només pot ser una localització: la FK composta inclou el tipus (D30).
ALTER TABLE "encounters" ADD CONSTRAINT "encounters_location_type_is_location" CHECK ("location_type" = 'location');
-- Al-Saad managed overlays for the public OpenStreetMap mosque directory.
-- The original source reference is retained so an approved correction replaces,
-- rather than duplicates, the corresponding public directory point.

ALTER TABLE "mosque_locations"
ADD COLUMN "source" VARCHAR(24) NOT NULL DEFAULT 'SAAD',
ADD COLUMN "source_ref" VARCHAR(80);

ALTER TABLE "mosque_locations"
ADD CONSTRAINT "mosque_locations_source_check"
CHECK ("source" IN ('SAAD', 'OPENSTREETMAP'));

CREATE UNIQUE INDEX "mosque_locations_source_source_ref_key"
ON "mosque_locations"("source", "source_ref");

CREATE INDEX "idx_mosque_locations_source_status"
ON "mosque_locations"("source", "status");

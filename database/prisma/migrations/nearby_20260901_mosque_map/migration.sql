-- Nearby Mosque Community Map
-- Stores mosque coordinates only; browser/device location is never persisted as a user-location record.

CREATE TABLE "mosque_locations" (
    "id" UUID NOT NULL,
    "public_id" VARCHAR(20) NOT NULL,
    "submitted_by_id" UUID NOT NULL,
    "name" VARCHAR(180) NOT NULL,
    "address" VARCHAR(255),
    "city" VARCHAR(100),
    "country_code" CHAR(2) NOT NULL DEFAULT 'IQ',
    "latitude" DOUBLE PRECISION NOT NULL,
    "longitude" DOUBLE PRECISION NOT NULL,
    "notes" VARCHAR(500),
    "status" VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "mosque_locations_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "mosque_locations_latitude_check" CHECK ("latitude" >= -90 AND "latitude" <= 90),
    CONSTRAINT "mosque_locations_longitude_check" CHECK ("longitude" >= -180 AND "longitude" <= 180),
    CONSTRAINT "mosque_locations_status_check" CHECK ("status" IN ('ACTIVE', 'ARCHIVED')),
    CONSTRAINT "mosque_locations_submitted_by_fkey" FOREIGN KEY ("submitted_by_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "mosque_locations_public_id_key" ON "mosque_locations"("public_id");
CREATE INDEX "idx_mosque_locations_status_created" ON "mosque_locations"("status", "created_at");
CREATE INDEX "idx_mosque_locations_country_city" ON "mosque_locations"("country_code", "city");
CREATE INDEX "idx_mosque_locations_coordinates" ON "mosque_locations"("latitude", "longitude");
CREATE INDEX "idx_mosque_locations_submitter_created" ON "mosque_locations"("submitted_by_id", "created_at");

CREATE TABLE "mosque_location_confirmations" (
    "mosque_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "mosque_location_confirmations_pkey" PRIMARY KEY ("mosque_id", "user_id"),
    CONSTRAINT "mosque_location_confirmations_mosque_fkey" FOREIGN KEY ("mosque_id") REFERENCES "mosque_locations"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "mosque_location_confirmations_user_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE INDEX "idx_mosque_confirmations_user_created" ON "mosque_location_confirmations"("user_id", "created_at");

-- Al-Saad DB-2.3
-- Saved member-visible prayer requests for Dua Cloud.

CREATE TABLE "dua_saves" (
  "request_id" UUID NOT NULL,
  "user_id" UUID NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "dua_saves_pkey" PRIMARY KEY ("request_id", "user_id")
);

CREATE INDEX "idx_dua_saves_user_created"
  ON "dua_saves"("user_id", "created_at");

ALTER TABLE "dua_saves"
  ADD CONSTRAINT "dua_saves_request_id_fkey"
  FOREIGN KEY ("request_id") REFERENCES "dua_requests"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "dua_saves"
  ADD CONSTRAINT "dua_saves_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

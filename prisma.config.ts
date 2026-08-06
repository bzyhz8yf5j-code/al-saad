import "dotenv/config";
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "database/prisma",

  migrations: {
    path: "database/prisma/migrations",
    seed: "npm --prefix backend run prisma:seed",
  },

  datasource: {
    url: env("DATABASE_URL"),
  },
});

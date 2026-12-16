import * as path from "path";
import { readEnvFile } from "@decentdebates/config";

// Each package's integration suites use their own database: turbo runs the
// packages in parallel against one Postgres, and every suite drops and
// recreates its database. Set before any module reads the DB config.
const { POSTGRES_DB } = readEnvFile(
  path.resolve(__dirname, "../../../packages/db/.env.test"),
);
process.env.POSTGRES_DB = `${POSTGRES_DB}_notification_worker`;

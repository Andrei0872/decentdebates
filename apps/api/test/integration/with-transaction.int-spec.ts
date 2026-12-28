import { afterAll, beforeAll, describe, expect, it } from "@jest/globals";
import type { Pool } from "pg";
import { withTransaction } from "@decentdebates/db";
import {
  countCheckedOutConnections,
  createTestPool,
  recreateTestDatabase,
  runMigrations,
} from "../helpers/db";
import { countTagsByName } from "../helpers/queries";

const INSERT_TAG = "insert into debate_tag(name) values ($1)";

describe("withTransaction integration", () => {
  let pool: Pool;

  beforeAll(async () => {
    await recreateTestDatabase();
    await runMigrations();
    pool = createTestPool();
  });

  afterAll(async () => {
    await pool?.end();
  });

  it("commits the changes and returns the callback's result", async () => {
    const result = await withTransaction(pool, async (client) => {
      await client.query(INSERT_TAG, ["committed"]);
      return "done";
    });

    expect(result).toBe("done");
    expect(await countTagsByName(pool, "committed")).toBe(1);
    expect(countCheckedOutConnections(pool)).toBe(0);
  });

  it("undoes the changes and returns the connection when the callback fails", async () => {
    await expect(
      withTransaction(pool, async (client) => {
        await client.query(INSERT_TAG, ["rolled back"]);
        throw new Error("failed halfway");
      }),
    ).rejects.toThrow("failed halfway");

    expect(await countTagsByName(pool, "rolled back")).toBe(0);
    expect(countCheckedOutConnections(pool)).toBe(0);
  });
});

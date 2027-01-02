import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from "@jest/globals";
import type { Pool } from "pg";
import {
  createTestPool,
  listAccounts,
  listIndexNames,
  recreateTestDatabase,
  runMigrations,
  runMigrationsBefore,
  updateAccount,
} from "../helpers/db";
import { createUser } from "../helpers/factories";

const MIGRATION = "20270102000000_case_insensitive_accounts";
const OLD_CONSTRAINTS = ["user_username_key", "user_email_key"];
const NEW_INDEXES = ["user_username_lower_key", "user_email_lower_key"];
const RESOLVED = { username: "resolved", email: "resolved@example.com" };

async function listAccountIndexes(pool: Pool) {
  const names = await listIndexNames(pool, "user");

  return [...OLD_CONSTRAINTS, ...NEW_INDEXES].filter((name) =>
    names.includes(name),
  );
}

async function getMigrationError() {
  try {
    await runMigrations();
  } catch (err) {
    return (err as Error).message;
  }

  throw new Error("Expected the migration to fail.");
}

describe("case-insensitive accounts migration", () => {
  let pool: Pool;

  beforeEach(async () => {
    jest.spyOn(console, "log").mockImplementation(() => undefined);

    await recreateTestDatabase();
    await runMigrationsBefore(MIGRATION);
    pool = createTestPool();
  });

  afterEach(async () => {
    jest.restoreAllMocks();
    await pool?.end();
  });

  it.each([
    {
      field: "username",
      first: { username: "Foo", email: "first@example.com" },
      second: { username: "foo", email: "second@example.com" },
      describeCollision: (ids: number[]) =>
        `username "foo" of user ids ${ids.join(", ")}`,
    },
    {
      field: "email",
      first: { username: "first", email: "Foo@example.com" },
      second: { username: "second", email: "foo@example.com" },
      describeCollision: (ids: number[]) =>
        `email of user ids ${ids.join(", ")}`,
    },
  ])(
    "changes nothing until a duplicate $field is resolved",
    async ({ first, second, describeCollision }) => {
      const firstId = await createUser(pool, first);
      const secondId = await createUser(pool, second);

      const message = await getMigrationError();

      expect(message).toContain(describeCollision([firstId, secondId]));
      expect(message).not.toContain("@");
      expect(await listAccounts(pool)).toEqual([
        { id: firstId, ...first },
        { id: secondId, ...second },
      ]);
      expect(await listAccountIndexes(pool)).toEqual(OLD_CONSTRAINTS);

      await updateAccount(pool, secondId, RESOLVED);
      await runMigrations();

      expect(await listAccounts(pool)).toEqual([
        { id: firstId, ...first },
        { id: secondId, ...RESOLVED },
      ]);
      expect(await listAccountIndexes(pool)).toEqual(NEW_INDEXES);
    },
  );
});

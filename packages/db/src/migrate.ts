import * as path from "path";
import type { Knex } from "knex";
import type { PoolConfig } from "pg";

// The compiled files, the same ones the `migrate` container runs.
export const MIGRATIONS_CONFIG = {
  directory: path.resolve(__dirname, "../migrations"),
  loadExtensions: [".js"],
};

async function withKnex(
  connection: PoolConfig,
  callback: (db: Knex) => Promise<void>,
) {
  // Lazy: the apps import this package at boot and never migrate.
  const { knex } = await import("knex");
  const db = knex({ client: "pg", connection, migrations: MIGRATIONS_CONFIG });

  try {
    await callback(db);
  } finally {
    await db.destroy();
  }
}

export async function migrateLatest(connection: PoolConfig) {
  await withKnex(connection, async (db) => {
    await db.migrate.latest();
  });
}

export async function migrateBefore(connection: PoolConfig, name: string) {
  await withKnex(connection, async (db) => {
    const [, pending] = (await db.migrate.list()) as [
      unknown,
      { file: string }[],
    ];
    const files = pending.map(({ file }) => file);
    const end = files.findIndex((file) => path.parse(file).name === name);
    if (end === -1) {
      throw new Error(`No pending migration is named "${name}".`);
    }

    for (const file of files.slice(0, end)) {
      await db.migrate.up({ name: file });
    }
  });
}

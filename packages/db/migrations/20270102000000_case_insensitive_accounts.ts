import type { Knex } from "knex";

interface Collision {
  value: string;
  ids: number[];
}

async function findCollisions(
  knex: Knex,
  column: "username" | "email",
): Promise<Collision[]> {
  const { rows } = await knex.raw(
    `
      select lower(??) "value", array_agg(id order by id) "ids"
      from "user"
      group by 1
      having count(*) > 1
      order by min(id)
    `,
    [column],
  );

  return rows;
}

function describeUsername({ value, ids }: Collision) {
  const userIds = `user ids ${ids.join(", ")}`;

  return value.includes("@")
    ? `username of ${userIds}`
    : `username "${value}" of ${userIds}`;
}

function describeEmail({ ids }: Collision) {
  return `email of user ids ${ids.join(", ")}`;
}

export async function up(knex: Knex): Promise<void> {
  await knex.raw(`lock table "user" in access exclusive mode`);

  const usernames = await findCollisions(knex, "username");
  const emails = await findCollisions(knex, "email");
  const collisions = [
    ...usernames.map(describeUsername),
    ...emails.map(describeEmail),
  ];

  if (collisions.length > 0) {
    throw new Error(
      `Some accounts differ only by case. Resolve them, then migrate again: ${collisions.join("; ")}`,
    );
  }

  await knex.raw(`
    create unique index user_username_lower_key on "user" (lower(username));
    create unique index user_email_lower_key on "user" (lower(email));

    alter table "user"
      drop constraint user_username_key,
      drop constraint user_email_key;
  `);
}

export async function down(knex: Knex): Promise<void> {
  await knex.raw(`
    alter table "user"
      add constraint user_username_key unique (username),
      add constraint user_email_key unique (email);

    drop index user_username_lower_key, user_email_lower_key;
  `);
}

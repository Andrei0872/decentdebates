import type { Knex } from "knex";

// One statement for every app table: `cascade` empties the referencing tables
// too, so a table missing from a seed's own list can't block it with a foreign
// key, and truncating skips the per-row FK checks a `delete` runs.
export async function truncateAppTables(knex: Knex): Promise<void> {
  await knex.raw(`
    truncate table ticket_comment, argument, assoc_debate_tag, debate_tag,
      assoc_ticket_tag, ticket_tag, user_debate_subscription, debate, ticket,
      suggestion, notification, "user"
    restart identity cascade
  `);
}

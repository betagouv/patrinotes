import { sql } from "kysely";
import { afterAll, describe, expect, it } from "vitest";

const { db } = await import("../db/db");
const { exportPersonalData, erasePersonalData } = await import("./personalData");
const { DELETED_USER_NAME } = await import("./dataRetention");

/** Runs on the test database (docker compose -p patrinotes-test); skipped when it is not running. */
const isDatabaseUp = await sql`select 1`
  .execute(db)
  .then(() => true)
  .catch(() => false);

describe.skipIf(!isDatabaseUp)("rights of the agents (RGPD)", () => {
  const prefix = `personal-data-${Date.now()}`;
  const ids = { author: `${prefix}-author`, other: `${prefix}-other`, constat: `${prefix}-constat` };
  const emailOf = (id: string) => `${id}@culture.gouv.fr`;

  afterAll(async () => {
    await db.deleteFrom("transactions").where("id", "like", `${prefix}%`).execute();
    await db.deleteFrom("state_report").where("id", "=", ids.constat).execute();
    await db.deleteFrom("user").where("id", "in", [ids.author, ids.other]).execute();
    await db.deleteFrom("whitelist").where("email", "like", `${prefix}%`).execute();
    await db.destroy();
  });

  it("exports the data of an agent, then erases them", async () => {
    const serviceId = (
      await db.selectFrom("service").select("id").where("id", "!=", "no-service").executeTakeFirstOrThrow()
    ).id;
    for (const id of [ids.author, ids.other]) {
      await db
        .insertInto("user")
        .values({ id, email: emailOf(id), name: "Agent Test", job: "ABF", service_id: serviceId })
        .execute();
      await db
        .insertInto("whitelist")
        .values({ email: emailOf(id) })
        .execute();
    }
    await db
      .insertInto("internal_user")
      .values({ id: `${ids.author}-internal`, userId: ids.author, email: emailOf(ids.author), role: "user" })
      .execute();
    await db
      .insertInto("state_report")
      .values({
        id: ids.constat,
        created_by: ids.author,
        redacted_by: "Agent Test",
        proprietaire: "Propriétaire Tiers",
        service_id: serviceId,
        created_at: new Date().toISOString(),
        disabled: false,
      } as any)
      .execute();
    await db
      .insertInto("transactions")
      .values({
        id: `${prefix}-tx`,
        op_id: 0,
        entity_id: ids.constat,
        type: "state_report",
        op: "PUT",
        data: "{}",
        user_id: ids.author,
        created_at: new Date().toISOString(),
      })
      .execute();
    await db
      .insertInto("auth_session")
      .values({
        id: `${prefix}-session`,
        user_id: ids.author,
        provider: "magic_link",
        token_hash: "secret-hash",
        expires_at: new Date(Date.now() + 86_400_000).toISOString(),
      })
      .execute();

    const exported = await exportPersonalData(ids.author);
    expect(exported?.donnees.compte).toMatchObject({ email: emailOf(ids.author), name: "Agent Test", role: "user" });
    // the documents are listed, without the data of third parties they hold
    expect(exported?.donnees.constats).toEqual([expect.objectContaining({ id: ids.constat })]);
    expect(JSON.stringify(exported)).not.toContain("Propriétaire Tiers");
    // nor the tokens of the sessions
    expect(exported?.donnees.sessions).toHaveLength(1);
    expect(JSON.stringify(exported)).not.toContain("secret-hash");
    expect(exported?.donnees.journalDesActions).toEqual([expect.objectContaining({ entity_id: ids.constat })]);
    expect(exported?.traitement.decisionAutomatisee).toBeDefined();
    expect(await exportPersonalData(`${prefix}-unknown`)).toBeNull();

    expect(await erasePersonalData(ids.author)).toBe(true);

    const author = await db.selectFrom("user").selectAll().where("id", "=", ids.author).executeTakeFirst();
    expect(author).toMatchObject({ name: DELETED_USER_NAME, job: null });
    expect(author?.email).toBe(`${ids.author}@compte-supprime.invalid`);
    const whitelisted = await db.selectFrom("whitelist").select("email").where("email", "like", `${prefix}%`).execute();
    // unlike the deletion after 2 years, the agent is also removed from the whitelist; the others are not
    expect(whitelisted.map((row) => row.email)).toEqual([emailOf(ids.other)]);
    const sessions = await db.selectFrom("auth_session").select("id").where("user_id", "=", ids.author).execute();
    expect(sessions).toEqual([]);
  });
});

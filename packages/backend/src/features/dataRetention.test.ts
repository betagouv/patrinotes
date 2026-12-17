import { sql } from "kysely";
import { subDays } from "date-fns";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

const sendInactivityWarningMail = vi.fn(async (_args: { email: string; deletionDate: Date }) => ({}));
vi.mock("./mail", () => ({ sendInactivityWarningMail }));

const { db } = await import("../db/db");
const { runDataRetention, RETENTION_DAYS, WARNING_DAYS, TRACE_RETENTION_DAYS, DELETED_USER_NAME } =
  await import("./dataRetention");

/** Runs on the test database (docker compose -p patrinotes-test); skipped when it is not running. */
const isDatabaseUp = await sql`select 1`
  .execute(db)
  .then(() => true)
  .catch(() => false);

describe.skipIf(!isDatabaseUp)("retention periods of the privacy policy (RGPD-01)", () => {
  const prefix = `data-retention-${Date.now()}`;
  const now = new Date();
  const ago = (days: number) => subDays(now, days).toISOString();
  const ids = {
    active: `${prefix}-active`,
    toWarn: `${prefix}-to-warn`,
    warnedRecently: `${prefix}-warned-recently`,
    toDelete: `${prefix}-to-delete`,
    author: `${prefix}-author`,
    constat: `${prefix}-constat`,
    alert: `${prefix}-alert`,
  };
  const emailOf = (id: string) => `${id}@culture.gouv.fr`;
  let serviceId: string;

  const insertUser = async (id: string, values: { last_login_at: string; inactivity_warning_sent_at?: string }) => {
    await db
      .insertInto("user")
      .values({ id, email: emailOf(id), name: "Agent Test", job: "ABF", service_id: serviceId, ...values })
      .execute();
    await db
      .insertInto("internal_user")
      .values({ id: `${id}-internal`, userId: id, email: emailOf(id), role: "user" })
      .execute();
    await db
      .insertInto("whitelist")
      .values({ email: emailOf(id) })
      .execute();
  };

  beforeEach(() => sendInactivityWarningMail.mockClear());

  afterAll(async () => {
    const userIds = Object.values(ids);
    await db.deleteFrom("constat_pdf_download").where("state_report_id", "=", ids.constat).execute();
    await db.deleteFrom("monument_alert").where("id", "=", ids.alert).execute();
    await db.deleteFrom("transactions").where("id", "like", `${prefix}%`).execute();
    await db.deleteFrom("attachment_redirection").where("id", "like", `${prefix}%`).execute();
    await db.deleteFrom("state_report").where("id", "=", ids.constat).execute();
    await db.deleteFrom("user").where("id", "in", userIds).execute();
    await db.deleteFrom("whitelist").where("email", "like", `${prefix}%`).execute();
    await db.destroy();
  });

  it("notifies, then deletes or anonymizes, the accounts not signed in for 2 years", async () => {
    serviceId = (await db.selectFrom("service").select("id").where("id", "!=", "no-service").executeTakeFirstOrThrow())
      .id;

    await insertUser(ids.active, { last_login_at: ago(10) });
    await insertUser(ids.toWarn, { last_login_at: ago(RETENTION_DAYS - WARNING_DAYS + 1) });
    // inactive for 2 years, but notified less than 30 days ago: kept until the date announced
    await insertUser(ids.warnedRecently, {
      last_login_at: ago(RETENTION_DAYS + 5),
      inactivity_warning_sent_at: ago(5),
    });
    await insertUser(ids.toDelete, {
      last_login_at: ago(RETENTION_DAYS + 1),
      inactivity_warning_sent_at: ago(WARNING_DAYS + 1),
    });
    await insertUser(ids.author, {
      last_login_at: ago(RETENTION_DAYS + 1),
      inactivity_warning_sent_at: ago(WARNING_DAYS + 1),
    });
    await db
      .insertInto("state_report")
      .values({
        id: ids.constat,
        created_by: ids.author,
        redacted_by: "Agent Test",
        service_id: serviceId,
        created_at: ago(800),
        disabled: false,
      } as any)
      .execute();
    await db
      .insertInto("monument_alert")
      .values({
        id: ids.alert,
        kind: "alerte",
        status: "submitted",
        reference_pop: "PA00000000",
        created_by: ids.author,
        created_by_name: "Agent Test",
      })
      .execute();
    await db
      .insertInto("constat_pdf_download")
      .values({ id: `${prefix}-download`, user_id: ids.author, state_report_id: ids.constat })
      .execute();

    await runDataRetention(now);

    expect(sendInactivityWarningMail.mock.calls.map(([args]) => args.email)).toEqual([emailOf(ids.toWarn)]);
    expect(sendInactivityWarningMail.mock.calls[0]![0].deletionDate.getTime()).toBeGreaterThanOrEqual(
      subDays(now, -WARNING_DAYS).getTime() - 1000,
    );

    const users = await db
      .selectFrom("user")
      .select(["id", "name", "email", "job", "service_id", "inactivity_warning_sent_at"])
      .where("id", "in", Object.values(ids))
      .execute();
    const byId = Object.fromEntries(users.map((user) => [user.id, user]));

    expect(byId[ids.active]?.inactivity_warning_sent_at).toBeNull();
    expect(byId[ids.toWarn]?.inactivity_warning_sent_at).not.toBeNull();
    expect(byId[ids.warnedRecently]).toBeDefined();
    expect(byId[ids.toDelete]).toBeUndefined();
    // the author of a constat stays referenced by it, without any personal data
    expect(byId[ids.author]).toMatchObject({ name: DELETED_USER_NAME, job: null, service_id: "no-service" });
    expect(byId[ids.author]!.email).toBe(`${ids.author}@compte-supprime.invalid`);
    const constat = await db
      .selectFrom("state_report")
      .select(["created_by", "redacted_by"])
      .where("id", "=", ids.constat)
      .executeTakeFirst();
    expect(constat).toEqual({ created_by: ids.author, redacted_by: DELETED_USER_NAME });
    const alert = await db
      .selectFrom("monument_alert")
      .select("created_by_name")
      .where("id", "=", ids.alert)
      .executeTakeFirst();
    expect(alert?.created_by_name).toBe(DELETED_USER_NAME);
    // the download stays counted in the statistics, without the agent
    const download = await db
      .selectFrom("constat_pdf_download")
      .select("user_id")
      .where("state_report_id", "=", ids.constat)
      .executeTakeFirst();
    expect(download).toEqual({ user_id: null });

    const internalUsers = await db
      .selectFrom("internal_user")
      .select("userId")
      .where("userId", "in", [ids.toDelete, ids.author])
      .execute();
    expect(internalUsers).toEqual([]);
    const whitelisted = await db
      .selectFrom("whitelist")
      .select("email")
      .where("email", "in", [emailOf(ids.toDelete), emailOf(ids.author), emailOf(ids.active)])
      .execute();
    // kept: the agent can come back and create a new account
    expect(whitelisted.map((row) => row.email).sort()).toEqual(
      [emailOf(ids.toDelete), emailOf(ids.author), emailOf(ids.active)].sort(),
    );

    // a later run does not notify twice, nor touch the anonymized account again
    sendInactivityWarningMail.mockClear();
    await runDataRetention(now);
    expect(sendInactivityWarningMail).not.toHaveBeenCalled();
  });

  it("signing in again cancels the notice and restarts the period", async () => {
    const { createSession } = await import("./auth/sessions");
    await createSession({ user: { id: ids.toWarn, email: emailOf(ids.toWarn) }, provider: "magic_link" });

    const user = await db
      .selectFrom("user")
      .select(["last_login_at", "inactivity_warning_sent_at"])
      .where("id", "=", ids.toWarn)
      .executeTakeFirstOrThrow();
    expect(user.inactivity_warning_sent_at).toBeNull();
    expect(Date.now() - new Date(user.last_login_at).getTime()).toBeLessThan(60_000);
    await db.deleteFrom("auth_session").where("user_id", "=", ids.toWarn).execute();
  });

  it("purges the traces older than a year", async () => {
    const old = ago(TRACE_RETENTION_DAYS + 1);
    const recent = ago(TRACE_RETENTION_DAYS - 1);
    const transaction = (id: string, created_at: string) => ({
      id: `${prefix}-${id}`,
      op_id: 0,
      entity_id: ids.active,
      type: "user",
      op: "PATCH",
      user_id: ids.active,
      created_at,
    });
    await db
      .insertInto("transactions")
      .values([transaction("tx-old", old), transaction("tx-recent", recent)])
      .execute();
    const link = (id: string, created_at: string) => ({
      id: `${prefix}-${id}`,
      s3_key: "constat.pdf",
      created_at,
      created_by: ids.active,
      sent_to: "proprietaire@example.com",
    });
    await db
      .insertInto("attachment_redirection")
      .values([link("link-old", old), link("link-recent", recent)])
      .execute();
    const session = (id: string, values: { last_used_at: string; revoked_at?: string }) => ({
      id: `${prefix}-${id}`,
      user_id: ids.active,
      provider: "magic_link",
      token_hash: id,
      expires_at: subDays(now, -30).toISOString(),
      ...values,
    });
    await db
      .insertInto("auth_session")
      .values([
        session("session-ended", { last_used_at: old, revoked_at: old }),
        // still usable: never purged, even unused for a year
        session("session-open", { last_used_at: old }),
      ])
      .execute();

    await runDataRetention(now);

    const remaining = async (table: "transactions" | "attachment_redirection" | "auth_session") =>
      (await db.selectFrom(table).select("id").where("id", "like", `${prefix}%`).execute()).map((row) => row.id).sort();
    expect(await remaining("transactions")).toEqual([`${prefix}-tx-recent`]);
    expect(await remaining("attachment_redirection")).toEqual([`${prefix}-link-recent`]);
    expect(await remaining("auth_session")).toEqual([`${prefix}-session-open`]);
  });
});

import { sql } from "kysely";
import { afterAll, describe, expect, it } from "vitest";
import { AppError } from "../features/errors";

const { db } = await import("../db/db");
const { isDev } = await import("../envVars");
const { createSession, isSessionActive } = await import("../features/auth/sessions");
const { AuthService } = await import("./authService");

/**
 * Runs on the test database (docker compose -p patrinotes-test); skipped when it is not running, and in development
 * (NODE_ENV=development), where the whitelist is not checked.
 */
const isDatabaseUp = await sql`select 1`
  .execute(db)
  .then(() => true)
  .catch(() => false);

describe.skipIf(!isDatabaseUp || isDev)("whitelist and existing accounts", () => {
  const id = `whitelist-access-${Date.now()}`;
  const email = `${id}@culture.gouv.fr`;
  const auth = new AuthService();

  afterAll(async () => {
    await db.deleteFrom("user").where("id", "=", id).execute();
    await db.deleteFrom("whitelist").where("email", "=", email).execute();
    await db.destroy();
  });

  const statusOf = (promise: Promise<unknown>) =>
    promise.then(
      () => null,
      (error) => (error instanceof AppError ? error.status : error),
    );

  it("deactivates the account of an agent removed from the whitelist", async () => {
    const serviceId = (
      await db.selectFrom("service").select("id").where("id", "!=", "no-service").executeTakeFirstOrThrow()
    ).id;
    await db.insertInto("user").values({ id, email, name: "Agent Test", service_id: serviceId }).execute();
    await db.insertInto("whitelist").values({ email }).execute();

    const { refreshToken } = await createSession({ user: { id, email }, provider: "magic_link" });
    const refreshed = await auth.refreshToken(refreshToken);
    expect(refreshed.user.id).toBe(id);

    await db.deleteFrom("whitelist").where("email", "=", email).execute();

    expect(await statusOf(auth.refreshToken(refreshed.refreshToken))).toBe(401);
    const sessions = await db.selectFrom("auth_session").select("id").where("user_id", "=", id).execute();
    expect(sessions).toHaveLength(1);
    expect(await isSessionActive(sessions[0]!.id)).toBe(false);
    // nor can they sign in again
    expect(await statusOf(auth.requestMagicLink(email))).toBe(403);
  });
});

import { addDays, subDays } from "date-fns";
import { db } from "../db/db";
import { makeDebug } from "./debug";
import { sendInactivityWarningMail } from "./mail";
import { sentry } from "./sentry";

const debug = makeDebug("data-retention");

/**
 * RGPD: retention periods of the privacy policy, applied by a daily job.
 *
 * - Account: "2 ans à partir de la dernière connexion" (`user.last_login_at`, set at each sign-in and session
 *   refresh). The agent is emailed a notice WARNING_DAYS before; signing in cancels it. The deletion happens
 *   WARNING_DAYS after the notice at the earliest, even if the notice left late (SMTP failure).
 * - Traces: "1 an, conformément à la LCEN" (audit log, sessions, sign-in requests, download log, short links).
 *
 * The documents (compte-rendus, constats, fiche alerts) belong to the service and are kept.
 */
export const RETENTION_DAYS = 2 * 365;
export const WARNING_DAYS = 30;
export const TRACE_RETENTION_DAYS = 365;
const JOB_INTERVAL_MS = 24 * 60 * 60 * 1000;

/** Placeholder of an account kept only because documents of its service reference it as their author. */
export const DELETED_USER_NAME = "Compte supprimé";
/** Domain of the email of such an account: unique and never deliverable (RFC 2606), no one can sign in to it. */
const DELETED_USER_EMAIL_DOMAIN = "@compte-supprime.invalid";
/** Hidden service: an anonymized account no longer shows among the colleagues of its former service. */
const NO_SERVICE_ID = "no-service";

// --- accounts (2 years) -------------------------------------------------------------------------------------------

const sendInactivityWarnings = async (now: Date) => {
  const users = await db
    .selectFrom("user")
    .select(["id", "email", "last_login_at"])
    .where("last_login_at", "<", subDays(now, RETENTION_DAYS - WARNING_DAYS).toISOString())
    .where("inactivity_warning_sent_at", "is", null)
    .where("email", "not like", `%${DELETED_USER_EMAIL_DOMAIN}`)
    .execute();

  for (const user of users) {
    const deletionDate = addDays(new Date(user.last_login_at), RETENTION_DAYS);
    const earliest = addDays(now, WARNING_DAYS);
    // claimed first: two backend instances must not send it twice
    const claimed = await db
      .updateTable("user")
      .set({ inactivity_warning_sent_at: now.toISOString() })
      .where("id", "=", user.id)
      .where("inactivity_warning_sent_at", "is", null)
      .returning("id")
      .executeTakeFirst();
    if (!claimed) continue;

    try {
      await sendInactivityWarningMail({
        email: user.email,
        deletionDate: deletionDate > earliest ? deletionDate : earliest,
      });
      debug(`Deletion notice sent for inactive user ${user.id}`);
    } catch (error) {
      // tried again on the next run: the account is not deleted before its notice is sent
      await db.updateTable("user").set({ inactivity_warning_sent_at: null }).where("id", "=", user.id).execute();
      sentry?.captureException(error, { extra: { job: "data-retention", userId: user.id } });
    }
  }
};

/**
 * Deletes the personal data of an account, and the agent's name in the documents of the service. The `user` row
 * itself is deleted unless compte-rendus or constats reference it: it is then anonymized.
 * The whitelist entry is kept: the agent can still come back and create a new account.
 */
export const deleteAccount = async (userId: string) => {
  await db.transaction().execute(async (trx) => {
    const user = await trx
      .selectFrom("user")
      .select(["id", "email", "name"])
      .where("id", "=", userId)
      .executeTakeFirst();
    if (!user) return;
    const email = user.email.trim().toLowerCase();

    await trx.deleteFrom("auth_session").where("user_id", "=", userId).execute();
    await trx.deleteFrom("internal_user").where("userId", "=", userId).execute();
    await trx
      .deleteFrom("delegation")
      .where((eb) => eb.or([eb("createdBy", "=", userId), eb("delegatedTo", "=", userId)]))
      .execute();
    await trx.deleteFrom("user_dept").where("user_id", "=", userId).execute();
    await trx.deleteFrom("user_settings").where("user_id", "=", userId).execute();
    await trx.deleteFrom("pdf_snapshot").where("user_id", "=", userId).execute();
    await trx
      .deleteFrom("login_challenge")
      .where((eb) => eb(eb.fn("lower", ["email"]), "=", email))
      .execute();
    // the download log feeds the statistics: only the agent is removed from it
    await trx.updateTable("constat_pdf_download").set({ user_id: null }).where("user_id", "=", userId).execute();

    // "rédigé par" and author of the documents, which stay in the service
    await trx.updateTable("report").set({ redactedBy: DELETED_USER_NAME }).where("redactedById", "=", userId).execute();
    await trx
      .updateTable("state_report")
      .set({ redacted_by_name: DELETED_USER_NAME })
      .where("redacted_by_id", "=", userId)
      .execute();
    // free text, prefilled with the author's name
    await trx
      .updateTable("state_report")
      .set({ redacted_by: DELETED_USER_NAME })
      .where("created_by", "=", userId)
      .where("redacted_by", "=", user.name)
      .execute();
    await trx
      .updateTable("monument_alert")
      .set({ created_by_name: DELETED_USER_NAME })
      .where("created_by", "=", userId)
      .execute();

    const authored = await trx
      .selectFrom("report")
      .select("id")
      .where("createdBy", "=", userId)
      .union(trx.selectFrom("state_report").select("id").where("created_by", "=", userId))
      .limit(1)
      .executeTakeFirst();

    if (!authored) {
      await trx.deleteFrom("user").where("id", "=", userId).execute();
      return;
    }
    await trx
      .updateTable("user")
      .set({
        name: DELETED_USER_NAME,
        email: `${userId}${DELETED_USER_EMAIL_DOMAIN}`,
        job: null,
        service_id: NO_SERVICE_ID,
        inactivity_warning_sent_at: null,
      })
      .where("id", "=", userId)
      .execute();
  });
};

const deleteInactiveAccounts = async (now: Date) => {
  const users = await db
    .selectFrom("user")
    .select("id")
    .where("last_login_at", "<", subDays(now, RETENTION_DAYS).toISOString())
    .where("inactivity_warning_sent_at", "<", subDays(now, WARNING_DAYS).toISOString())
    .where("email", "not like", `%${DELETED_USER_EMAIL_DOMAIN}`)
    .execute();

  for (const { id } of users) {
    try {
      await deleteAccount(id);
      debug(`Account of inactive user ${id} deleted`);
    } catch (error) {
      sentry?.captureException(error, { extra: { job: "data-retention", userId: id } });
    }
  }
  if (users.length) console.info(`[data-retention] ${users.length} inactive account(s) deleted`);
};

// --- traces (1 year) ----------------------------------------------------------------------------------------------

export const purgeTraces = async (now: Date) => {
  const limit = subDays(now, TRACE_RETENTION_DAYS).toISOString();

  // audit log: a copy of every write, with its author
  const transactions = await db.deleteFrom("transactions").where("created_at", "<", limit).executeTakeFirst();
  // sessions ended (revoked or expired) for a year
  const sessions = await db
    .deleteFrom("auth_session")
    .where("last_used_at", "<", limit)
    .where((eb) => eb.or([eb("revoked_at", "is not", null), eb("expires_at", "<", now.toISOString())]))
    .executeTakeFirst();
  // sign-in requests by email (valid 15 minutes) and ProConnect requests (no personal data, never kept)
  const challenges = await db.deleteFrom("login_challenge").where("created_at", "<", limit).executeTakeFirst();
  await db.deleteFrom("oidc_login_state").where("created_at", "<", subDays(now, 1).toISOString()).execute();
  // download log: kept for the statistics, without the agent
  const downloads = await db
    .updateTable("constat_pdf_download")
    .set({ user_id: null })
    .where("created_at", "<", limit)
    .where("user_id", "is not", null)
    .executeTakeFirst();
  // short links sent by email (recipient, sender): they expire after 90 days, answering 410 until purged
  const links = await db.deleteFrom("attachment_redirection").where("created_at", "<", limit).executeTakeFirst();

  const counts = {
    transactions: Number(transactions.numDeletedRows),
    sessions: Number(sessions.numDeletedRows),
    challenges: Number(challenges.numDeletedRows),
    downloads: Number(downloads.numUpdatedRows),
    links: Number(links.numDeletedRows),
  };
  if (Object.values(counts).some(Boolean)) console.info("[data-retention] traces purged", counts);
};

// --- job ----------------------------------------------------------------------------------------------------------

let isRunning = false;

export const runDataRetention = async (now = new Date()) => {
  if (isRunning) return;
  isRunning = true;
  try {
    for (const step of [deleteInactiveAccounts, sendInactivityWarnings, purgeTraces]) {
      try {
        await step(now);
      } catch (error) {
        // one failing step does not prevent the others
        sentry?.captureException(error, { extra: { job: "data-retention", step: step.name } });
        console.error("[data-retention]", step.name, error);
      }
    }
  } finally {
    isRunning = false;
  }
};

/** Starts the daily job (first run five minutes after startup); returns a function that stops it. */
export const startDataRetentionJob = () => {
  const first = setTimeout(runDataRetention, 5 * 60_000);
  const interval = setInterval(runDataRetention, JOB_INTERVAL_MS);
  first.unref();
  interval.unref();
  return () => {
    clearTimeout(first);
    clearInterval(interval);
  };
};

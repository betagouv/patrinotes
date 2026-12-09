import { ENV, isDev } from "../envVars";
import pg from "pg";
import { Kysely, PostgresDialect } from "kysely";
import { Kyselify } from "drizzle-orm/kysely";

import * as tables from "./schema";

export const makeDb = ({ connectionString }: { connectionString: string }) => {
  const pool = new pg.Pool({
    connectionString,
    // DATABASE_SSL=true: TLS verified against the system CAs. sslmode / sslrootcert in DATABASE_URL take precedence.
    ssl: ENV.DATABASE_SSL,
  });
  // An idle client losing its connection (PostgreSQL restart, failover) emits "error" on the pool:
  // without a listener the whole process crashes. The pool drops that client and reconnects on the next query.
  pool.on("error", (error) => console.error("PostgreSQL idle client error:", error.message));

  const dialect = new PostgresDialect({
    pool,
  });

  return new Kysely<Database>({
    dialect,
  });
};

export const db = makeDb({ connectionString: ENV.DATABASE_URL });

export type Database = {
  user: Kyselify<typeof tables.user>;
  internal_user: Kyselify<typeof tables.internalUser>;
  delegation: Kyselify<typeof tables.delegation>;
  service_instructeurs: Kyselify<typeof tables.serviceInstructeurs>;
  whitelist: Kyselify<typeof tables.whitelist>;
  service: Kyselify<typeof tables.service>;
  clause_v2: Kyselify<typeof tables.clauseV2>;
  report: Kyselify<typeof tables.report>;
  report_attachment: Kyselify<typeof tables.reportAttachment>;
  pdf_snapshot: Kyselify<typeof tables.pdfSnapshot>;
  transactions: Kyselify<typeof tables.transactions>;
  sent_email: Kyselify<typeof tables.sentEmail>;
  state_report_sent_email: Kyselify<typeof tables.stateReportSentEmail>;
  suggested_email: Kyselify<typeof tables.suggestedEmail>;
  user_settings: Kyselify<typeof tables.userSettings>;
  pop_immeubles: Kyselify<typeof tables.popImmeubles>;
  pop_objets: Kyselify<typeof tables.popObjets>;
  state_report: Kyselify<typeof tables.stateReport>;
  state_report_attachment: Kyselify<typeof tables.stateReportAttachment>;
  state_report_alert: Kyselify<typeof tables.stateReportAlert>;
  state_report_alert_attachment: Kyselify<typeof tables.stateReportAlertAttachment>;
  user_dept: Kyselify<typeof tables.userDept>;
  visited_section: Kyselify<typeof tables.visitedSection>;
  visited_section_attachment: Kyselify<typeof tables.visitedSectionAttachment>;
  pop_images: Kyselify<typeof tables.popImages>;
  constat_validation: Kyselify<typeof tables.constatValidation>;
  attachment_redirection: Kyselify<typeof tables.attachment_redirection>;
  constat_pdf_download: Kyselify<typeof tables.constatPdfDownload>;
  up_cache: Kyselify<typeof tables.upCache>;
  monument_alert: Kyselify<typeof tables.monumentAlert>;
  monument_alert_attachment: Kyselify<typeof tables.monumentAlertAttachment>;
  monument_correction: Kyselify<typeof tables.monumentCorrection>;
  auth_session: Kyselify<typeof tables.authSession>;
  login_challenge: Kyselify<typeof tables.loginChallenge>;
  oidc_login_state: Kyselify<typeof tables.oidcLoginState>;
};

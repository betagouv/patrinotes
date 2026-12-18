import { sql } from "kysely";
import { db } from "../db/db";
import { normalizeEmail } from "./email";
import { deleteAccount, RETENTION_DAYS, TRACE_RETENTION_DAYS } from "./dataRetention";

/**
 * RGPD: answers to the rights of an agent (access, erasure), exercised by email and handled by an admin.
 *
 * The documents (compte-rendus, constats, alerts) belong to the service and hold data of third parties (owners,
 * applicants): the export lists those the agent wrote, not their content.
 */

/** What an answer to an access request must contain besides the data (art. 15 RGPD), from the privacy policy. */
const processingInformation = {
  responsable: "Direction générale des patrimoines et de l'architecture (DGPA), ministère de la Culture",
  finalites: [
    "Gérer l'inscription et la connexion aux comptes des agents publics",
    "Permettre aux agents publics de renseigner des informations dans les comptes-rendus et constats d'état et d'en générer les PDF",
    "Gérer l'envoi de la lettre d'information aux agents publics",
    "Gérer les demandes reçues par courriel (support)",
    "Assurer la traçabilité des actions sur le produit numérique",
  ],
  baseLegale: "Mission d'intérêt public (article 6-1 e) du RGPD)",
  dureesDeConservation: {
    compte: `${RETENTION_DAYS / 365} ans à partir de la dernière connexion`,
    tracabilite: `${TRACE_RETENTION_DAYS / 365} an, conformément à la LCEN`,
    documents:
      "Les comptes-rendus et constats appartiennent au service ; à la suppression du compte, le nom de l'agent y est remplacé",
  },
  destinataires: [
    "Les membres habilités de la DGPA et de l'équipe de Patrinotes",
    "Les membres habilités du service Numérique du ministère de la Culture",
    "Les agents du service de l'agent, pour les documents qu'il a rédigés",
  ],
  sousTraitants: ["OVH (France) : hébergement des données", "Brevo (France) : lettre d'information"],
  decisionAutomatisee: "Aucune : Patrinotes ne procède à aucune prise de décision automatisée ni à aucun profilage",
};

export const exportPersonalData = async (userId: string) => {
  const user = await db
    .selectFrom("user")
    .leftJoin("service", "service.id", "user.service_id")
    .select([
      "user.id",
      "user.name",
      "user.email",
      "user.job",
      "user.last_login_at",
      "user.inactivity_warning_sent_at",
      "service.name as service",
    ])
    .where("user.id", "=", userId)
    .executeTakeFirst();
  if (!user) return null;

  const [
    account,
    departments,
    settings,
    delegations,
    sessions,
    signInRequests,
    reports,
    stateReports,
    alerts,
    corrections,
    downloads,
    sentLinks,
    journal,
  ] = await Promise.all([
    db
      .selectFrom("internal_user")
      .select(["role", "newsletter", "createdAt", "cgu_accepted_at", "proconnect_sub"])
      .where("userId", "=", userId)
      .executeTakeFirst(),
    db.selectFrom("user_dept").select("dept_number").where("user_id", "=", userId).execute(),
    db
      .selectFrom("user_settings")
      .select(["default_emails", "validation_enabled", "validation_email", "validation_nom", "validation_prenom"])
      .where("user_id", "=", userId)
      .execute(),
    db
      .selectFrom("delegation")
      .innerJoin("user as createdBy", "createdBy.id", "delegation.createdBy")
      .innerJoin("user as delegatedTo", "delegatedTo.id", "delegation.delegatedTo")
      .select(["createdBy.name as de", "delegatedTo.name as a"])
      .where((eb) => eb.or([eb("delegation.createdBy", "=", userId), eb("delegation.delegatedTo", "=", userId)]))
      .execute(),
    // without the tokens
    db
      .selectFrom("auth_session")
      .select(["provider", "created_at", "last_used_at", "expires_at", "revoked_at"])
      .where("user_id", "=", userId)
      .orderBy("created_at")
      .execute(),
    db
      .selectFrom("login_challenge")
      .select(["created_at", "used_at"])
      .where((eb) => eb(eb.fn("lower", ["email"]), "=", normalizeEmail(user.email)))
      .orderBy("created_at")
      .execute(),
    db
      .selectFrom("report")
      .select(["id", "title", "createdAt", "meetDate", "redactedBy", "disabled"])
      .where((eb) => eb.or([eb("createdBy", "=", userId), eb("redactedById", "=", userId)]))
      .orderBy("createdAt")
      .execute(),
    db
      .selectFrom("state_report")
      .select(["id", "titre_edifice", "reference_pop", "created_at", "date_visite", "redacted_by", "disabled"])
      .where((eb) => eb.or([eb("created_by", "=", userId), eb("redacted_by_id", "=", userId)]))
      .orderBy("created_at")
      .execute(),
    db
      .selectFrom("monument_alert")
      .select(["id", "kind", "status", "reference_pop", "titre_edifice", "created_at", "submitted_at"])
      .where("created_by", "=", userId)
      .orderBy("created_at")
      .execute(),
    db
      .selectFrom("monument_correction")
      .select(["id", "reference_pop", "updated_at"])
      .where("updated_by", "=", userId)
      .orderBy("updated_at")
      .execute(),
    db
      .selectFrom("constat_pdf_download")
      .select(["state_report_id", "created_at"])
      .where("user_id", "=", userId)
      .orderBy("created_at")
      .execute(),
    db
      .selectFrom("attachment_redirection")
      .select(["name", "sent_to", "created_at"])
      .where("created_by", "=", userId)
      .orderBy("created_at")
      .execute(),
    // the content of each write is the content of the documents: only the actions are listed
    db
      .selectFrom("transactions")
      .select(["type", "op", "entity_id", "created_at"])
      .where("user_id", "=", userId)
      .orderBy("created_at")
      .execute(),
  ]);

  return {
    exportedAt: new Date().toISOString(),
    traitement: processingInformation,
    donnees: {
      compte: { ...user, ...account },
      departements: departments.map((row) => row.dept_number),
      parametres: settings,
      delegations,
      sessions,
      demandesDeConnexion: signInRequests,
      comptesRendus: reports,
      constats: stateReports,
      alertesEtAnnotations: alerts,
      correctionsDeMonuments: corrections,
      telechargementsDeConstats: downloads,
      liensEnvoyes: sentLinks,
      journalDesActions: journal,
    },
  };
};

/**
 * Erasure requested by the agent: the account is deleted as after 2 years of inactivity (anonymized if documents of
 * the service reference it), and the email is also removed from the whitelist.
 * The traces (audit log, short links already sent) are kept their year, as required by the LCEN.
 */
export const erasePersonalData = async (userId: string) => {
  const user = await db.selectFrom("user").select("email").where("id", "=", userId).executeTakeFirst();
  if (!user) return false;

  await deleteAccount(userId);
  await db
    .deleteFrom("whitelist")
    .where(sql`lower(trim(email))`, "=", normalizeEmail(user.email))
    .execute();
  return true;
};

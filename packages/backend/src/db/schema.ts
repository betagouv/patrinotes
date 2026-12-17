import {
  pgTable,
  integer,
  text,
  timestamp,
  boolean,
  foreignKey,
  unique,
  varchar,
  index,
  primaryKey,
} from "drizzle-orm/pg-core";

export const user = pgTable(
  "user",
  {
    id: text().primaryKey().notNull(),
    name: text().notNull(),
    serviceId: text("service_id").notNull(),
    email: varchar({ length: 255 }).notNull(),
    job: text(),
    // RGPD retention (features/accountRetention.ts): sign-in or session refresh. Not synced to clients.
    lastLoginAt: timestamp("last_login_at", { mode: "string", withTimezone: true }).notNull().defaultNow(),
    // notice emailed before the account of an inactive agent is deleted; reset when they sign in again
    inactivityWarningSentAt: timestamp("inactivity_warning_sent_at", { mode: "string", withTimezone: true }),
  },
  (table) => [
    foreignKey({
      columns: [table.serviceId],
      foreignColumns: [service.id],
      name: "user_service_id_fkey",
      // service_id is NOT NULL: a service still holding users cannot be deleted
    }).onDelete("restrict"),
    unique("user_email_key").on(table.email),
  ],
);

export const internalUser = pgTable(
  "internal_user",
  {
    id: text().primaryKey().notNull(),
    email: text().notNull(),
    role: text().notNull(),
    temporaryLink: text(),
    temporaryLinkExpiresAt: text(),
    userId: text().notNull(),
    newsletter: boolean().default(false),
    createdAt: timestamp({ mode: "string" }).defaultNow(),
    // when the terms of use (CGU) were accepted at signup: proof of consent
    cguAcceptedAt: timestamp("cgu_accepted_at", { mode: "string" }),
    // stable ProConnect identifier ("sub"), set on the first ProConnect sign-in
    proconnectSub: text("proconnect_sub"),
  },
  (table) => [
    foreignKey({
      columns: [table.userId],
      foreignColumns: [user.id],
      name: "internal_user_userId_fkey",
    }).onDelete("cascade"),
    unique("internal_user_proconnect_sub_key").on(table.proconnectSub),
  ],
);

export const delegation = pgTable(
  "delegation",
  {
    id: text().primaryKey().notNull(),
    createdBy: text().notNull(),
    delegatedTo: text().notNull(),
  },
  (table) => [
    foreignKey({
      columns: [table.createdBy],
      foreignColumns: [user.id],
      name: "delegation_createdBy_fkey",
    }).onDelete("cascade"),
    foreignKey({
      columns: [table.delegatedTo],
      foreignColumns: [user.id],
      name: "delegation_delegatedTo_fkey",
    }).onDelete("cascade"),
  ],
);

export const serviceInstructeurs = pgTable("service_instructeurs", {
  id: text().primaryKey().notNull(),
  fullName: text("full_name").notNull(),
  shortName: text("short_name").notNull(),
  email: text(),
  tel: text(),
  serviceId: text("service_id"),
});

export const whitelist = pgTable("whitelist", {
  email: text().primaryKey().notNull(),
  createdAt: timestamp({ mode: "string" }).defaultNow(),
});

export const service = pgTable("service", {
  id: text().primaryKey().notNull(),
  visible: boolean(),
  name: text(),
  email: text(),
  marianneText: text("marianne_text"),
  dracText: text("drac_text"),
  serviceText: text("service_text"),
  deptNumbers: text("dept_numbers"), // comma separated

  courriel_crmh: text("courriel_crmh"),
  courriel_caoa: text("courriel_caoa"),
  courriel_dreal: text("courriel_dreal"),
  courriel_sra: text("courriel_sra"),
  courriel_udap: text("courriel_udap"),
  courriel_ofb: text("courriel_ofb"),

  department: text().notNull(),
  completeCoords: text(),
  address: text(),
  zipCode: text(),
  city: text(),
  phone: text(),
});

export const clauseV2 = pgTable("clause_v2", {
  id: text().primaryKey().notNull(),
  key: text().notNull(),
  value: text().notNull(),
  position: integer(),
  serviceId: text("service_id"),
  text: text().notNull(),
});

export const report = pgTable(
  "report",
  {
    id: text().primaryKey().notNull(),
    title: text(),
    projectDescription: text(),
    redactedBy: text(),
    meetDate: timestamp({ mode: "string" }),
    applicantName: text(),
    applicantAddress: text(),
    projectCadastralRef: text(),
    projectSpaceType: text(),
    decision: text(),
    precisions: text(),
    contacts: text(),
    furtherInformation: text(),
    createdBy: text().notNull(),
    createdAt: timestamp({ mode: "string" }).notNull(),
    serviceInstructeur: text(),
    pdf: text(),
    attachmentId: text("attachment_id"),
    pdfSize: integer("pdf_size"),
    disabled: boolean(),
    serviceId: text("service_id"),
    redactedById: text(),
    applicantEmail: text(),
    personnes_presentes: text(),
    city: text(),
    zipCode: text(),
  },
  (table) => [
    foreignKey({
      columns: [table.createdBy],
      foreignColumns: [user.id],
      name: "report_createdBy_fkey",
      // createdBy is NOT NULL: a user who wrote compte-rendus cannot be deleted (no cascade: they are service data)
    }).onDelete("restrict"),
  ],
);

export const reportAttachment = pgTable("report_attachment", {
  id: text().primaryKey().notNull(),
  isDeprecated: boolean("is_deprecated").default(false),
  isIgnored: boolean("is_ignored").default(false),
  attachmentId: text("attachment_id").notNull(),
  label: text(),
  reportId: text("report_id").notNull(),
  createdAt: timestamp("created_at", { mode: "string" }),
  service_id: text("service_id"),
});

export const stateReportAttachment = pgTable("state_report_attachment", {
  id: text().primaryKey().notNull(),
  isDeprecated: boolean("is_deprecated").default(false),
  isIgnored: boolean("is_ignored").default(false),
  attachmentId: text("attachment_id").notNull(),
  stateReportId: text("state_report_id").notNull(),
  createdAt: timestamp("created_at", { mode: "string" }).defaultNow(),
  label: text(),
  type: text().$type<"plan_situation" | "plan_edifice" | "vue_generale">(),
  service_id: text("service_id"),
});

export const stateReportAlert = pgTable("state_report_alert", {
  id: text().primaryKey().notNull(),
  stateReportId: text("state_report_id").notNull(),
  alert: text("alert").notNull(),
  commentaires: text(),
  shouldSend: boolean("should_send"),
  showInReport: boolean("show_in_report"),
  objetOuMobilier: text("objet_ou_mobilier"),
  objetOuMobilierName: text("objet_ou_mobilier_name"),
  probleme: text("probleme"),
  service_id: text("service_id"),
  mandatoryEmails: text("mandatory_emails"),
  additionalEmails: text("additional_emails"),
  // server-side delivery of the alert email (not synced to the client schema): sent once, failures retried by
  // the backend job (features/alertDelivery.ts) a limited number of times
  sentAt: timestamp("sent_at", { mode: "string" }),
  sendAttempts: integer("send_attempts").notNull().default(0),
  lastSendAttemptAt: timestamp("last_send_attempt_at", { mode: "string" }),
});

export const stateReportAlertAttachment = pgTable("state_report_alert_attachment", {
  id: text().primaryKey().notNull(),
  isDeprecated: boolean("is_deprecated").default(false),
  isIgnored: boolean("is_ignored").default(false),
  attachmentId: text("attachment_id").notNull(),
  stateReportAlertId: text("state_report_alert_id").notNull(),
  label: text(),
  createdAt: timestamp("created_at", { mode: "string" }),
  service_id: text("service_id"),
});

export const pdfSnapshot = pgTable("pdf_snapshot", {
  id: text().primaryKey().notNull(),
  reportId: text("report_id"),
  html: text(),
  report: text(),
  userId: text("user_id"),
});

export const transactions = pgTable("transactions", {
  id: text().primaryKey().notNull(),
  opId: integer("op_id").notNull(),
  txId: integer("tx_id"),
  entityId: text("entity_id").notNull(),
  type: text().notNull(),
  op: text().notNull(),
  data: text(),
  userId: text("user_id").notNull(),
  createdAt: timestamp("created_at", { mode: "string" }),
  error: text(),
});

export const sentEmail = pgTable(
  "sent_email",
  {
    id: text().primaryKey().notNull(),
    reportId: text("report_id"),
    sentTo: text("sent_to").notNull(),
    sentAt: timestamp("sent_at", { mode: "string" }).notNull(),
    serviceId: text("service_id").notNull(),
  },
  (table) => [
    foreignKey({
      columns: [table.reportId],
      foreignColumns: [report.id],
      name: "sent_email_report_id_fkey",
    }),
  ],
);

export const stateReportSentEmail = pgTable(
  "state_report_sent_email",
  {
    id: text().primaryKey().notNull(),
    stateReportId: text("state_report_id"),
    sentTo: text("sent_to").notNull(),
    sentAt: timestamp("sent_at", { mode: "string" }).notNull(),
    serviceId: text("service_id").notNull(),
  },
  (table) => [
    foreignKey({
      columns: [table.stateReportId],
      foreignColumns: [stateReport.id],
      name: "state_report_sent_email_state_report_id_fkey",
    }),
  ],
);

export const suggestedEmail = pgTable(
  "suggested_email",
  {
    id: text().primaryKey().notNull(),
    email: text().notNull(),
    serviceId: text("service_id").notNull(),
  },
  (table) => [unique("suggested_email_email_key").on(table.email)],
);

export const userSettings = pgTable("user_settings", {
  id: text().primaryKey().notNull(),
  userId: text("user_id"),
  defaultEmails: text("default_emails"),
  serviceId: text("service_id"),
  validationEnabled: boolean("validation_enabled").default(false),
  validationEmail: text("validation_email"),
  validationNom: text("validation_nom"),
  validationPrenom: text("validation_prenom"),
});

export const constatValidation = pgTable("constat_validation", {
  id: text().primaryKey().notNull(),
  stateReportId: text("state_report_id"),
  token: text().notNull(),
  tokenExpiresAt: text("token_expires_at").notNull(),
  validatorEmail: text("validator_email").notNull(),
  status: text().notNull().default("pending"),
  comment: text(),
  recipients: text().notNull(),
  pdfPath: text("pdf_path").notNull(),
  createdAt: text("created_at").notNull(),
  serviceId: text("service_id"),
  // when the validator accepted or declined (null while pending, and for decisions made before 0044 when unknown)
  decidedAt: text("decided_at"),
});

export const popObjets = pgTable("pop_objets", {
  id: text().notNull(),
  reference: text().primaryKey().notNull(),
  contexte_d_acquisition: text("contexte_d_acquisition"),
  adresse_forme_index: text("adresse_forme_index"),
  auteur_du_projet: text("auteur_du_projet"),
  appellation_d_usage: text("appellation_d_usage"),
  personne_morale_creatrice_de_l_objet: text("personne_morale_creatrice_de_l_objet"),
  auteur_de_l_oeuvre_ou_createur_de_l_objet: text("auteur_de_l_oeuvre_ou_createur_de_l_objet"),
  references_de_publications: text("references_de_publications"),
  categorie_technique: text("categorie_technique"),
  commune_forme_index: text("commune_forme_index"),
  copyright: text("copyright"),
  annee_de_creation: text("annee_de_creation"),
  denomination: text("denomination"),
  date_du_recolement: text("date_du_recolement"),
  lieu_de_deplacement_de_l_objet: text("lieu_de_deplacement_de_l_objet"),
  description: text("description"),
  dimensions: text("dimensions"),
  date_de_la_derniere_mise_a_jour: text("date_de_la_derniere_mise_a_jour"),
  date_de_creation_de_la_notice: text("date_de_creation_de_la_notice"),
  domaine: text(),
  date_et_typologie_de_la_protection: text("date_et_typologie_de_la_protection"),
  departement_format_numerique: text("departement_format_numerique"),
  region: text("region"),
  departement_en_lettres: text("departement_en_lettres"),
  nom_de_l_edifice: text("nom_de_l_edifice"),
  emplacement_de_l_oeuvre_dans_l_edifice: text("emplacement_de_l_oeuvre_dans_l_edifice"),
  etat: text("etat"),
  cadre_de_l_etude: text("cadre_de_l_etude"),
  lieu_de_creation: text("lieu_de_creation"),
  references_d_expositions: text("references_d_expositions"),
  historique: text("historique"),
  identifiant_agregee: text("identifiant_agregee"),
  inscription: text("inscription"),
  cog_insee: text("cog_insee"),
  justification_de_la_datation: text("justification_de_la_datation"),
  lien_vers_la_base_arcade: text("lien_vers_la_base_arcade"),
  liens_externes: text("liens_externes"),
  lieudit: text("lieudit"),
  lien_vers_la_base_inha: text("lien_vers_la_base_inha"),
  lien_vers_la_base_archiv_mh: text("lien_vers_la_base_archiv_mh"),
  statut_juridique_de_l_objet: text("statut_juridique_de_l_objet"),
  materiaux: text("materiaux"),
  numero_artificiel_de_differenciation_de_l_objet: text("numero_artificiel_de_differenciation_de_l_objet"),
  numero_d_inventaire_affecte_a_l_objet: text("numero_d_inventaire_affecte_a_l_objet"),
  nom_du_redacteur: text("nom_du_redacteur"),
  numero_de_l_arrete_de_protection: text("numero_de_l_arrete_de_protection"),
  observations: text("observations"),
  lieu_de_provenance: text("lieu_de_provenance"),
  intitule_de_l_ensemble: text("intitule_de_l_ensemble"),
  partie_constituante_non_etudiee: text("partie_constituante_non_etudiee"),
  partie_constituante: text("partie_constituante"),
  precision_sur_la_denomination: text("precision_sur_la_denomination"),
  precision_sur_les_dimensions: text("precision_sur_les_dimensions"),
  personnes_liees_a_l_objet: text("personnes_liees_a_l_objet"),
  precision_sur_l_etat: text("precision_sur_l_etat"),
  precision_sur_l_inscription: text("precision_sur_l_inscription"),
  precision_sur_la_localisation: text("precision_sur_la_localisation"),
  precision_sur_la_protection: text("precision_sur_la_protection"),
  precision_sur_la_representation: text("precision_sur_la_representation"),
  typologie_de_la_protection: text("typologie_de_la_protection"),
  reference_a_une_notice_merimee_mh: text("reference_a_une_notice_merimee_mh"),
  reference_a_un_ensemble: text("reference_a_un_ensemble"),
  lien_vers_la_base_joconde: text("lien_vers_la_base_joconde"),
  lien_vers_la_base_museofile: text("lien_vers_la_base_museofile"),
  reference_a_une_partie_constituante: text("reference_a_une_partie_constituante"),
  renvoi_vers_une_notice_palissy_mh_ou_merimee_mh: text("renvoi_vers_une_notice_palissy_mh_ou_merimee_mh"),
  indexation_iconographique_normalisee: text("indexation_iconographique_normalisee"),
  siecle_de_creation: text("siecle_de_creation"),
  format_abrege_du_siecle_de_creation: text("format_abrege_du_siecle_de_creation"),
  sources_d_archives_et_bases_de_donnees_de_reference: text("sources_d_archives_et_bases_de_donnees_de_reference"),
  etape_de_creation: text("etape_de_creation"),
  statut_juridique_du_proprietaire: text("statut_juridique_du_proprietaire"),
  structure_et_typologie: text("structure_et_typologie"),
  theme_de_l_etude: text("theme_de_l_etude"),
  titre_editorial: text("titre_editorial"),
  titre_iconographique: text("titre_iconographique"),
  informations_relatives_aux_vols: text("informations_relatives_aux_vols"),
  adresse_forme_editoriale: text("adresse_forme_editoriale"),
  commune_forme_editoriale: text("commune_forme_editoriale"),
  typologie_du_dossier: text("typologie_du_dossier"),
  code_insee_commune_actuelle: text("code_insee_commune_actuelle"),
  edifice_actuel: text("edifice_actuel"),
  lastImageCheckAt: timestamp("last_image_check_at", { mode: "string" }),
});

export const popImmeubles = pgTable("pop_immeubles", {
  reference: text().primaryKey().notNull(),
  destinationActuelleDeLEdifice: text("destination_actuelle_de_l_edifice"),
  adresseFormeIndex: text("adresse_forme_index"),
  etablissementAffectataireDeLEdifice: text("etablissement_affectataire_de_l_edifice"),
  autreAppellationDeLEdifice: text("autre_appellation_de_l_edifice"),
  natureDeLaProtection: text("nature_de_la_protection"),
  auteurDeLEdifice: text("auteur_de_l_edifice"),
  cadastre: text(),
  communeFormeIndex: text("commune_forme_index"),
  copyright: text(),
  typeDeCouverture: text("type_de_couverture"),
  datationDeLEdifice: text("datation_de_l_edifice"),
  denominationDeLEdifice: text("denomination_de_l_edifice"),
  lieuDeConservationDUnElementArchitecturalDeplace: text("lieu_de_conservation_d_un_element_architectural_deplace"),
  descriptionDeLEdifice: text("description_de_l_edifice"),
  dimensionsNormaliseesDesEdiculesUniquement: text("dimensions_normalisees_des_edicules_uniquement"),
  dateDeLabel: text("date_de_label"),
  dateDeLaDerniereMiseAJour: text("date_de_la_derniere_mise_a_jour"),
  dateDeCreationDeLaNotice: text("date_de_creation_de_la_notice"),
  domaine: text(),
  typologieDuDossier: text("typologie_du_dossier"),
  dateEtTypologieDeLaProtection: text("date_et_typologie_de_la_protection"),
  departementFormatNumerique: text("departement_format_numerique"),
  partieDElevationExterieure: text("partie_d_elevation_exterieure"),
  sourceDeLEnergieUtiliseeParLEdifice: text("source_de_l_energie_utilisee_par_l_edifice"),
  emplacementFormeEtStructureDeLEscalier: text("emplacement__forme_et_structure_de_l_escalier"),
  descriptionDeLElevationInterieure: text("description_de_l_elevation_interieure"),
  etatDeConservation: text("etat_de_conservation"),
  cadreDeLEtude: text("cadre_de_l_etude"),
  genreDuDestinataire: text("genre_du_destinataire"),
  historique: text(),
  nomDuCoursDEauTraversantOuBordantLEdifice: text("nom_du_cours_d_eau_traversant_ou_bordant_l_edifice"),
  identifiantAgregee: text("identifiant_agregee"),
  cogInseeLorsDeLaProtection: text("cog_insee_lors_de_la_protection"),
  justificationAttribution: text("justification_attribution"),
  justificationDeLaDatation: text("justification_de_la_datation"),
  liensExternes: text("liens_externes"),
  lieudit: text(),
  lienVersLaBaseArchivMh: text("lien_vers_la_base_archiv_mh"),
  materiauxDuGrosOeuvre: text("materiaux_du_gros_oeuvre"),
  observations: text(),
  precisionAffectataire: text("precision_affectataire"),
  partieConstituanteNonEtudiee: text("partie_constituante_non_etudiee"),
  partieConstituante: text("partie_constituante"),
  precisionSurLaDenomination: text("precision_sur_la_denomination"),
  personnesLieesALEdifice: text("personnes_liees_a_l_edifice"),
  typologieDePlan: text("typologie_de_plan"),
  precisionDeLaLocalisation: text("precision_de_la_localisation"),
  precisionDeLaProtection: text("precision_de_la_protection"),
  descriptionDeLIconographie: text("description_de_l_iconographie"),
  typologieDeLaProtection: text("typologie_de_la_protection"),
  precisionSurLeStatutDeLEdifice: text("precision_sur_le_statut_de_l_edifice"),
  referenceAUnEnsemble: text("reference_a_un_ensemble"),
  lienVersLaBaseJoconde: text("lien_vers_la_base_joconde"),
  lienVersLaBasePalissy: text("lien_vers_la_base_palissy"),
  referencesDesPartiesConstituantesEtudiees: text("references_des_parties_constituantes_etudiees"),
  région: text("région"),
  département: text("département"),
  elementsRemarquablesDansLEdifice: text("elements_remarquables_dans_l_edifice"),
  remploi: text(),
  renvoiVersUneNoticeDeLaBaseMerimeeOuPalissy: text("renvoi_vers_une_notice_de_la_base_merimee_ou_palissy"),
  indexationIconographiqueNormalisee: text("indexation_iconographique_normalisee"),
  siecleDeCampagneSecondaireDeConstruction: text("siecle_de_campagne_secondaire_de_construction"),
  siecleDeLaCampagnePrincipaleDeConstruction: text("siecle_de_la_campagne_principale_de_construction"),
  formatAbregeDuSiecleDeConstruction: text("format_abrege_du_siecle_de_construction"),
  typologieDeLaZoneDeProtection: text("typologie_de_la_zone_de_protection"),
  statutJuridiqueDeLEdifice: text("statut_juridique_de_l_edifice"),
  techniqueDuDecorPorteDeLEdifice: text("technique_du_decor_porte_de_l_edifice"),
  titreEditorialDeLaNotice: text("titre_editorial_de_la_notice"),
  materiauxDeLaCouverture: text("materiaux_de_la_couverture"),
  couvertsOuDecouvertsDuJardinDeLEdifice: text("couverts_ou_decouverts_du_jardin_de_l_edifice"),
  vocablePourLesEdificesCultuels: text("vocable___pour_les_edifices_cultuels"),
  typologieDuCouvrement: text("typologie_du_couvrement"),
  adresseFormeEditoriale: text("adresse_forme_editoriale"),
  communeFormeEditoriale: text("commune_forme_editoriale"),
  coordonneesAuFormatWgs84: text("coordonnees_au_format_wgs84"),
  id: text(),
  lastImageCheckAt: timestamp("last_image_check_at", { mode: "string" }),
});

export const stateReport = pgTable(
  "state_report",
  {
    id: text().primaryKey().notNull(),
    version: integer("version").notNull().default(1),
    // monument
    natureEdifice: text("nature_edifice"),
    redactedByName: text("redacted_by_name"),
    redactedById: text("redacted_by_id"),
    referencePop: text("reference_pop"),
    adresse: text(),
    commune: text(),
    codePostal: text("code_postal"),
    communeHistorique: text("commune_historique"),
    coordonnees: text(),
    referenceCadastrale: text("reference_cadastrale"),
    periodeConstruction: text("periode_construction"),
    natureProtection: text("nature_protection"),
    partiesProtegees: text("parties_protegees"),
    description: text(),
    observations: text(),
    titre_edifice: text("titre_edifice"),
    // unité patrimoniale (MH complexe) : null = ensemble du monument
    upId: text("up_id"),
    upIdentifiant: text("up_identifiant"),
    upIntitule: text("up_intitule"),
    upIntituleComplet: text("up_intitule_complet"),
    upNiveau: text("up_niveau"),
    upProtection: text("up_protection"),
    upTypeImmeuble: text("up_type_immeuble"),
    upMonumentIdentifiant: text("up_monument_identifiant"), // identifiant agrégé de l'UP racine (monument)
    upChemin: text("up_chemin"), // JSON [{ id, intitule }] de la racine (exclue) jusqu'à l'UP
    // constats de plusieurs UP réunis dans un même rapport
    rapportId: text("rapport_id"),
    // contexte de la visite
    natureVisite: text("nature_visite"),
    visite_partielle_details: text("visite_partielle_details"),
    visite_details: text("visite_details"),
    bilanQuinquennal: boolean("bilan_quinquennal").default(true),
    dateVisite: timestamp("date_visite", { mode: "string" }),
    redactedBy: text("redacted_by"),
    personnes_presentes: text("personnes_presentes"),

    proprietaire: text(),
    proprietaireEmail: text("proprietaire_email"),
    proprietaireRepresentant: text("proprietaire_representant"),
    proprietaireRepresentantEmail: text("proprietaire_representant_email"),

    // constat général
    etatGeneral: text("etat_general"),
    proportionDansCetEtat: text("proportion_dans_cet_etat"), // v1
    tauxDegradation: integer("taux_degradation"), // v2
    vitesseDegradation: text("vitesse_degradation"), // v2
    etatCommentaires: text("etat_commentaires"),
    preconisations: text(),
    preconisations_commentaires: text("preconisations_commentaires"),

    notes: text(),

    pdfSize: integer("pdf_size"),
    attachmentId: text("attachment_id"),

    serviceId: text("service_id").notNull(),
    createdBy: text("created_by").notNull(),
    createdAt: timestamp("created_at", { mode: "string" }).notNull(),
    disabled: boolean(),
    validationStatus: text("validation_status"),
    alertsSent: boolean("alerts_sent").default(false),
  },
  (table) => [
    foreignKey({
      columns: [table.createdBy],
      foreignColumns: [user.id],
      name: "state_report_created_by_fkey",
    }),
  ],
);

export const visitedSection = pgTable(
  "visited_section",
  {
    id: text().primaryKey().notNull(),
    stateReportId: text("state_report_id").notNull(),
    section: text(),
    etatGeneral: text("etat_general"),
    proportionDansCetEtat: text("proportion_dans_cet_etat"),
    niveauDegradation: text("niveau_degradation"),
    commentaires: text(),
    preconisations: text(),
    service_id: text("service_id").notNull(),
    localisationPins: text("localisation_pins"),
    localisationDrawings: text("localisation_drawings"),
    localisationZone: text("localisation_zone"),
  },
  (table) => [
    foreignKey({
      columns: [table.stateReportId],
      foreignColumns: [stateReport.id],
      name: "visited_section_state_report_id_fkey",
    }),
  ],
);

export const visitedSectionAttachment = pgTable("visited_section_attachment", {
  id: text().primaryKey().notNull(),
  isDeprecated: boolean("is_deprecated").default(false),
  isIgnored: boolean("is_ignored").default(false),
  attachmentId: text("attachment_id").notNull(),
  visitedSectionId: text("visited_section_id").notNull(),
  label: text(),
  createdAt: timestamp("created_at", { mode: "string" }),
  service_id: text("service_id"),
});

export const userDept = pgTable(
  "user_dept",
  {
    userId: text("user_id").notNull(),
    deptNumber: text("dept_number").notNull(),
  },
  (table) => [
    foreignKey({
      columns: [table.userId],
      foreignColumns: [user.id],
      name: "user_dept_user_id_fkey",
    }).onDelete("cascade"),
    primaryKey({ columns: [table.userId, table.deptNumber], name: "user_dept_pkey" }),
  ],
);

/** Backend-only cache of dataspace "unités patrimoniales" API responses (not synced to clients). */
export const upCache = pgTable("up_cache", {
  key: text().primaryKey().notNull(), // "ref:<reference merimee>" or "id:<_id>"
  payload: text(), // JSON of the raw API document(s); null = not found
  fetchedAt: timestamp("fetched_at", { mode: "string", withTimezone: true }).notNull(),
});

export const popImages = pgTable("pop_images", {
  id: text().primaryKey().notNull(),
  reference: text(),
  url: text(),
  label: text(),
  copyright: text(),
  dept_number: text("dept_number"),
});

export const attachment_redirection = pgTable("attachment_redirection", {
  id: text().primaryKey().notNull(),
  s3Key: text("s3_key").notNull(),
  name: text(),
  createdAt: timestamp("created_at", { mode: "string" }).notNull(),
  createdBy: text("created_by").notNull(),
  sentTo: text("sent_to").notNull(),
});

export const constatPdfDownload = pgTable(
  "constat_pdf_download",
  {
    id: text().primaryKey().notNull(),
    // null after a year (features/dataRetention.ts): the row stays for the statistics, without the agent
    userId: text("user_id"),
    stateReportId: text("state_report_id").notNull(),
    createdAt: timestamp("created_at", { mode: "string" }).notNull().defaultNow(),
  },
  (table) => [
    foreignKey({
      columns: [table.userId],
      foreignColumns: [user.id],
      name: "constat_pdf_download_user_id_fkey",
    }),
    foreignKey({
      columns: [table.stateReportId],
      foreignColumns: [stateReport.id],
      name: "constat_pdf_download_state_report_id_fkey",
    }),
  ],
);

/**
 * Alert or visit annotation made from a fiche (MH, unité patrimoniale or objet mobilier), outside any constat.
 * - kind "alerte": a problem to report (`alert` = section, as in a constat), optionally emailed;
 * - kind "annotation": quick observations on an objet mobilier (presence, état, sécurité), optionally emailed.
 * A row is a "draft" while the user fills it in, then "submitted"; the backend emails it (POST /api/monument-alert/send)
 * and sets `sent_at`.
 */
export const monumentAlert = pgTable(
  "monument_alert",
  {
    id: text().primaryKey().notNull(),
    kind: text().notNull(),
    status: text().notNull(),
    referencePop: text("reference_pop").notNull(),
    titreEdifice: text("titre_edifice"),
    commune: text(),
    upId: text("up_id"),
    upIntitule: text("up_intitule"),
    objetReference: text("objet_reference"),
    objetTitre: text("objet_titre"),
    alert: text(),
    probleme: text(),
    presence: text(),
    etat: text(),
    securite: text(),
    commentaires: text(),
    shouldSend: boolean("should_send"),
    mandatoryEmails: text("mandatory_emails"),
    additionalEmails: text("additional_emails"),
    createdBy: text("created_by"),
    createdByName: text("created_by_name"),
    createdAt: timestamp("created_at", { mode: "string" }),
    submittedAt: timestamp("submitted_at", { mode: "string" }),
    sentAt: timestamp("sent_at", { mode: "string" }),
    // failed sends by the backend job (features/alertDelivery.ts), which stops after a few
    sendAttempts: integer("send_attempts").notNull().default(0),
    service_id: text("service_id"),
    // constat during which an annotation was made (reopened from that constat's objets)
    stateReportId: text("state_report_id"),
  },
  (table) => [
    index("monument_alert_reference_pop_idx").on(table.referencePop),
    index("monument_alert_service_id_idx").on(table.service_id),
    index("monument_alert_state_report_id_idx").on(table.stateReportId),
  ],
);

export const monumentAlertAttachment = pgTable("monument_alert_attachment", {
  id: text().primaryKey().notNull(),
  isDeprecated: boolean("is_deprecated").default(false),
  attachmentId: text("attachment_id").notNull(),
  monumentAlertId: text("monument_alert_id").notNull(),
  label: text(),
  createdAt: timestamp("created_at", { mode: "string" }),
  service_id: text("service_id"),
});

/**
 * A service's corrections of the information of a fiche (`target`: "mh", "up" or "objet").
 * They replace the POP / dataspace values on the fiche and prefill the service's next constats.
 * Null = no correction for that field.
 */
export const monumentCorrection = pgTable(
  "monument_correction",
  {
    id: text().primaryKey().notNull(),
    target: text().notNull(),
    referencePop: text("reference_pop").notNull(),
    upId: text("up_id"),
    objetReference: text("objet_reference"),
    natureEdifice: text("nature_edifice"),
    adresse: text(),
    commune: text(),
    communeHistorique: text("commune_historique"),
    referenceCadastrale: text("reference_cadastrale"),
    periodeConstruction: text("periode_construction"),
    natureProtection: text("nature_protection"),
    partiesProtegees: text("parties_protegees"),
    description: text(),
    emplacement: text(),
    updatedAt: timestamp("updated_at", { mode: "string" }),
    updatedBy: text("updated_by"),
    service_id: text("service_id"),
  },
  (table) => [index("monument_correction_reference_pop_idx").on(table.referencePop)],
);

/**
 * Long-lived sessions of the app (replaces Keycloak offline sessions).
 * The refresh token handed to the client is `<id>.<secret>`; only sha256(secret) is stored.
 * Rotated on every refresh; the previous hash stays valid for a short grace period so a refresh
 * whose response was lost (flaky network on the field) doesn't log the agent out.
 */
export const authSession = pgTable(
  "auth_session",
  {
    id: text().primaryKey().notNull(),
    userId: text("user_id").notNull(),
    provider: text().notNull(), // proconnect | magic_link | keycloak (migrated session)
    tokenHash: text("token_hash").notNull(),
    previousTokenHash: text("previous_token_hash"),
    rotatedAt: timestamp("rotated_at", { mode: "string", withTimezone: true }),
    // ProConnect id_token, needed as id_token_hint to log out of ProConnect
    idToken: text("id_token"),
    createdAt: timestamp("created_at", { mode: "string", withTimezone: true }).notNull().defaultNow(),
    lastUsedAt: timestamp("last_used_at", { mode: "string", withTimezone: true }).notNull().defaultNow(),
    expiresAt: timestamp("expires_at", { mode: "string", withTimezone: true }).notNull(),
    revokedAt: timestamp("revoked_at", { mode: "string", withTimezone: true }),
  },
  (table) => [
    foreignKey({
      columns: [table.userId],
      foreignColumns: [user.id],
      name: "auth_session_user_id_fkey",
    }).onDelete("cascade"),
    index("auth_session_user_id_idx").on(table.userId),
  ],
);

/** One magic-link / one-time-code sign-in request. Single use, short lived. */
export const loginChallenge = pgTable(
  "login_challenge",
  {
    id: text().primaryKey().notNull(),
    email: text().notNull(),
    tokenHash: text("token_hash").notNull(),
    codeHash: text("code_hash").notNull(),
    attempts: integer().notNull().default(0),
    createdAt: timestamp("created_at", { mode: "string", withTimezone: true }).notNull().defaultNow(),
    expiresAt: timestamp("expires_at", { mode: "string", withTimezone: true }).notNull(),
    usedAt: timestamp("used_at", { mode: "string", withTimezone: true }),
  },
  (table) => [index("login_challenge_email_idx").on(table.email)],
);

/** Pending ProConnect authorization requests (state -> nonce). Single use, short lived. */
export const oidcLoginState = pgTable("oidc_login_state", {
  state: text().primaryKey().notNull(),
  nonce: text().notNull(),
  createdAt: timestamp("created_at", { mode: "string", withTimezone: true }).notNull().defaultNow(),
});

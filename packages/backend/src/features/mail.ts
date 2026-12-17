import { createTransport } from "nodemailer";
import { ENV } from "../envVars";
import { format } from "date-fns";
import { sentry } from "./sentry";
import { getPDFInMailName } from "@patrinotes/pdf";
import { Database } from "../db/db";
import { Selectable } from "kysely";
import { getStateReportTitle, MinimalAlert } from "@patrinotes/pdf/constat";
import { createBordereauMailContent } from "./bordereau";
import { getAlertMailSubject, createAlertEmailContent } from "./mail/alertMail";
import { createMonumentAlertEmailContent, getMonumentAlertTitle } from "./mail/monumentAlertMail";
import { wrapWithDsfrMail } from "./mail/dsfrMailWrapper";
import { escapeHtml, escapeMultiline } from "./mail/escapeHtml";
import { AuthUser } from "../routes/authMiddleware";

const transporter = createTransport({
  host: ENV.EMAIL_HOST,
  port: ENV.EMAIL_PORT,
  auth: {
    user: ENV.EMAIL_USER,
    pass: ENV.EMAIL_PASSWORD,
  },
});

/** Title of a constat in emails; a rapport groupé is named after its monument and its number of parts. */
export const getMailStateReportTitle = (
  stateReport: Selectable<Database["state_report"]>,
  groupedReports?: Selectable<Database["state_report"]>[],
) => {
  if (groupedReports && groupedReports.length > 1) {
    return `${stateReport.titre_edifice ?? ""} (${groupedReports.length} parties du monument)`.trim();
  }
  return getStateReportTitle(stateReport);
};

export const sendStateReportMail = async ({
  recipients,
  pdfUrl,
  stateReport,
  groupedReports,
  user,
}: {
  recipients: string;
  pdfUrl: string;
  stateReport: Selectable<Database["state_report"]>;
  /** rapport groupé: every constat of the PDF */
  groupedReports?: Selectable<Database["state_report"]>[];
  user: Selectable<Database["user"]>;
}) => {
  const { html, attachments } = createBordereauMailContent({ stateReport, groupedReports, user, pdfUrl });
  const title = getMailStateReportTitle(stateReport, groupedReports);

  return transporter.sendMail({
    from: ENV.EMAIL_EMITTER,
    to: recipients,
    subject: "Constat d'état " + (title ? ` : ${title}` : ""),
    html,
    attachments,
  });
};

export const sendReportMail = async ({
  recipients,
  pdfUrl,
  report,
}: {
  recipients: string;
  pdfUrl: string;
  report: Selectable<Database["report"]>;
}) => {
  const { html: reportHtml, attachments: reportAttachments } = wrapWithDsfrMail({
    title: "Compte-rendu UDAP" + (report?.title ? ` : ${report.title}` : ""),
    content: `
      <p>Madame, Monsieur,</p>

<p>Suite à notre rencontre du ${
      report.meetDate
        ? new Date(report.meetDate).toLocaleDateString("fr-FR", {
            year: "numeric",
            month: "long",
            day: "numeric",
          })
        : ""
    } pour échanger sur votre projet ${escapeHtml(report.title)}, veuillez trouver le rapport établi en cliquant sur le lien suivant : <a href="${escapeHtml(pdfUrl)}">Télécharger le compte-rendu</a> (lien valable 90 jours).</p>

<p>
<b>Rappel important :</b> Ce compte-rendu ne remplace pas la demande d’autorisation de travaux.
</p>
<p>
<b>Pour aller plus loin :</b>
</p>
<ul>
<li>Plus d’information sur la mission des UDAP : <a href="https://www.culture.gouv.fr/regions/les-unites-departementales-de-l-architecture-et-du-patrimoine-udap">Site du ministère de la culture</a></li>
<li>Entreprendre des travaux en sites protégés : <a href="https://www.culture.gouv.fr/catalogue-des-demarches-et-subventions/mes-travaux-en-site-protege">En savoir plus</a></li>
</ul>

Cordialement, ${escapeHtml(report.redactedBy)}
    `,
  });

  return transporter.sendMail({
    from: ENV.EMAIL_EMITTER,
    to: recipients,
    subject: "Compte-rendu UDAP" + (report?.title ? ` : ${report.title}` : ""),
    html: reportHtml,
    attachments: [...reportAttachments],
  });
};

export const sendMagicLinkMail = ({ email, link, code }: { email: string; link: string; code: string }) => {
  const { html, attachments } = wrapWithDsfrMail({
    title: "Connexion à Patrinotes",
    content: `<p>Bonjour,</p>
<p>Pour vous connecter à Patrinotes, cliquez sur ce lien :</p>
<p><a href="${escapeHtml(link)}">Se connecter à Patrinotes</a></p>
<p>Ou saisissez ce code dans l'application :</p>
<p style="font-size: 24px; font-weight: bold; letter-spacing: 4px;" data-test-id="login-code">${escapeHtml(code)}</p>
<p>Ce lien et ce code sont valables 15 minutes et ne servent qu'une fois. Si vous n'êtes pas à l'origine de cette demande, ignorez ce courriel.</p>`,
  });
  return transporter.sendMail({
    from: ENV.EMAIL_EMITTER,
    to: email,
    subject: `Patrinotes - Votre code de connexion : ${code}`,
    html,
    attachments,
  });
};

/** Notice before the account of an inactive agent is deleted (features/accountRetention.ts). */
export const sendInactivityWarningMail = ({ email, deletionDate }: { email: string; deletionDate: Date }) => {
  const date = format(deletionDate, "dd/MM/yyyy");
  const { html, attachments } = wrapWithDsfrMail({
    title: "Votre compte Patrinotes va être supprimé",
    content: `<p>Bonjour,</p>
<p>Vous ne vous êtes pas connecté à Patrinotes depuis presque 2 ans. Conformément à notre politique de confidentialité, votre compte sera supprimé le ${escapeHtml(date)}.</p>
<p>Pour le conserver, il vous suffit de vous connecter avant cette date :</p>
<p><a href="${escapeHtml(ENV.FRONTEND_URL)}">Se connecter à Patrinotes</a></p>
<p>Les comptes-rendus et constats que vous avez rédigés restent à la disposition de votre service.</p>`,
  });
  return transporter.sendMail({
    from: ENV.EMAIL_EMITTER,
    to: email,
    subject: `Patrinotes - Votre compte sera supprimé le ${date}`,
    html,
    attachments,
  });
};

export const sendValidationRequestMail = ({
  validatorEmail,
  stateReport,
  groupedReports,
  validationToken,
  creatorName,
}: {
  validatorEmail: string;
  stateReport: Selectable<Database["state_report"]>;
  groupedReports?: Selectable<Database["state_report"]>[];
  validationToken: string;
  creatorName: string;
}) => {
  const link = `${ENV.FRONTEND_URL}/constat-validation/${validationToken}`;
  const mailTitle = getMailStateReportTitle(stateReport, groupedReports);
  const title = mailTitle ? ` : ${mailTitle}` : "";

  const { html: validationReqHtml, attachments: validationReqAttachments } = wrapWithDsfrMail({
    title: `Validation requise — Constat d'état${title}`,
    content: `<p>Bonjour,</p>
<p>${escapeHtml(creatorName)} vous soumet un constat d'état pour validation${escapeHtml(title)}.</p>
<p>Veuillez consulter le document et l'accepter ou le refuser en cliquant sur le lien ci-dessous :</p>
<p><a href="${escapeHtml(link)}">${escapeHtml(link)}</a></p>
<p>Ce lien est valable 7 jours.</p>`,
  });

  return transporter.sendMail({
    from: ENV.EMAIL_EMITTER,
    to: validatorEmail,
    subject: `[Validation requise] Constat d'état${title}`,
    html: validationReqHtml,
    attachments: validationReqAttachments,
  });
};

export const sendValidationResultMail = ({
  creatorEmail,
  stateReport,
  groupedReports,
  accepted,
  comment,
  validatorEmail,
}: {
  creatorEmail: string;
  stateReport: Selectable<Database["state_report"]>;
  groupedReports?: Selectable<Database["state_report"]>[];
  accepted: boolean;
  comment?: string | null;
  validatorEmail: string;
}) => {
  const mailTitle = getMailStateReportTitle(stateReport, groupedReports);
  const title = mailTitle ? ` : ${mailTitle}` : "";
  const decision = accepted ? "accepté" : "refusé";

  const stateReportLink = `${ENV.FRONTEND_URL}/constat/${stateReport.id}`;

  const { html: validationResHtml, attachments: validationResAttachments } = wrapWithDsfrMail({
    title: `Constat d'état${title} — ${accepted ? "Accepté" : "Refusé"}`,
    content: `<p>Bonjour,</p>
<p>Votre <a href="${escapeHtml(stateReportLink)}">constat d'état${escapeHtml(title)}</a> a été <strong>${decision}</strong> par ${escapeHtml(validatorEmail)}.</p>
${comment ? `<p>Commentaire : ${escapeMultiline(comment)}</p>` : ""}`,
  });

  return transporter.sendMail({
    from: ENV.EMAIL_EMITTER,
    to: creatorEmail,
    subject: `Constat d'état${title} — ${accepted ? "Accepté" : "Refusé"} par le validateur`,
    html: validationResHtml,
    attachments: validationResAttachments,
  });
};

export const sendAlertEmail = async ({
  to,
  stateReport,
  alert,
  user,
}: {
  to: string;
  stateReport: Selectable<Database["state_report"]>;
  alert: MinimalAlert;
  user: AuthUser;
}) => {
  try {
    const { html, attachments } = await createAlertEmailContent({ stateReport, alert, user, to });
    const subject = getAlertMailSubject(alert.alert!, getStateReportTitle(stateReport));

    return await transporter.sendMail({
      from: ENV.EMAIL_EMITTER,
      to,
      subject,
      html,
      attachments,
    });
  } catch (error) {
    sentry?.captureException(error, {
      extra: { alertType: alert.alert, stateReportId: stateReport.id },
    });
    throw error;
  }
};

/** Email of an alert or annotation made from a fiche (MH, UP or objet), outside any constat. */
export const sendMonumentAlertEmail = async ({
  to,
  alert,
  attachments,
  user,
}: {
  to: string;
  alert: Selectable<Database["monument_alert"]>;
  attachments: Selectable<Database["monument_alert_attachment"]>[];
  user: AuthUser;
}) => {
  const { html, attachments: mailAttachments } = await createMonumentAlertEmailContent({ alert, attachments, user, to });

  return transporter.sendMail({
    from: ENV.EMAIL_EMITTER,
    to,
    subject: getMonumentAlertTitle(alert),
    html,
    attachments: mailAttachments,
  });
};

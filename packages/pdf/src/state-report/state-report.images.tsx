import { ImagesTable } from "../components/images";
import { type StateReportWithUserAndAttachments } from "../utils";
import React from "react";
import { formatCoordinates } from "../pdfMetadata";

export const PlanSituation = ({ stateReport }: { stateReport: StateReportWithUserAndAttachments }) => {
  const attachment = stateReport.attachments.find((att) => att.type === "plan_situation");

  if (!attachment) return null;

  // accessibilité : alternative textuelle à la carte (adresse et coordonnées GPS)
  const address = [stateReport.adresse, stateReport.code_postal, stateReport.commune].filter(Boolean).join(" ");
  const coordinates = formatCoordinates(stateReport.coordonnees);
  const location = [
    address ? `adresse ${address}` : null,
    coordinates ? `coordonnées GPS ${coordinates} (WGS 84)` : null,
  ]
    .filter(Boolean)
    .join(", ");

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      <h2 style={{ fontSize: "16pt", marginBottom: "0" }}>
        <b>Plan de situation</b>
      </h2>
      <ImagesTable
        images={[
          {
            url: attachment.file,
            label: "Échelle 1/5000",
            attachmentId: attachment.id,
            width: attachment.width,
            height: attachment.height,
          },
        ]}
      />
      {location ? (
        <div style={{ fontSize: "8pt", color: "#595959", marginTop: "-8px" }}>
          Localisation de l'édifice : {location}.
        </div>
      ) : null}
    </div>
  );
};

export const PlanEdifice = ({ stateReport }: { stateReport: StateReportWithUserAndAttachments }) => {
  const attachment = stateReport.attachments.find((att) => att.type === "plan_edifice");

  if (!attachment) return null;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      <h2 style={{ fontSize: "16pt", marginBottom: "0" }}>
        <b>Plan de l'édifice</b>
      </h2>
      <ImagesTable
        images={[
          {
            url: attachment.file,
            label: attachment.label,
            attachmentId: attachment.id,
            width: attachment.width,
            height: attachment.height,
          },
        ]}
      />
    </div>
  );
};

export const VuesGenerales = ({ stateReport }: { stateReport: StateReportWithUserAndAttachments }) => {
  const attachments = stateReport.attachments.filter((att) => att.type === "vue_generale");

  if (attachments.length === 0) return null;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      <h2 style={{ fontSize: "16pt", marginBottom: "0" }}>
        <b>Vues générales</b>
      </h2>
      <ImagesTable
        images={attachments.map((att) => ({
          url: att.file,
          label: att.label,
          attachmentId: att.id,
          width: att.width,
          height: att.height,
        }))}
      />
    </div>
  );
};

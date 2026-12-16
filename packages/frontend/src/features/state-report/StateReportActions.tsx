import Button, { ButtonProps } from "@codegouvfr/react-dsfr/Button";
import { forwardRef, ReactNode, useState } from "react";
import { useUser } from "../../contexts/AuthContext";
import { useMutation } from "@tanstack/react-query";
import { downloadFile } from "../../utils";
import { v4 } from "uuid";
import { omit } from "pastable";
import { ReportWithUser, StateReportWithUser } from "../report/ReportList";
import { linkOptions } from "@tanstack/react-router";
import { api } from "../../api";
import { useCanEditReport } from "../../hooks/useCanEditReport";
import { db } from "../../db/db";
import { getPDFInMailName } from "@patrinotes/pdf";
import { Flex } from "#components/ui/Flex.tsx";
import { Divider } from "#components/ui/Divider.tsx";
import { useStyles } from "tss-react";
import { Box, Dialog, DialogTitle, styled } from "@mui/material";
import { StateReport } from "../../db/AppSchema";
import { ModalCloseButton } from "../menu/MenuTitle";
import { ConfirmationModal } from "#components/ui/ConfirmationModal.tsx";
import { fr } from "@codegouvfr/react-dsfr";
import { emptyStateReport } from "./StateReportForm";
import { format } from "date-fns";
import { getStateReportMailName } from "@patrinotes/pdf/constat";

export const StateReportActions = forwardRef<HTMLUListElement, { report: StateReportWithUser }>(({ report }, ref) => {
  const user = useUser()!;

  const hasAccess = report.created_by === user.id;
  const isDraft = !report.attachment_id;

  const [isDeleteWarningOpen, setIsDeleteWarningOpen] = useState(false);
  const deleteMutation = useDeleteMutation();

  if (report.pdf_size) console.log(report.pdf_size, "pdfSize in report");

  const downloadPdfMutation = useMutation({
    mutationFn: async () => {
      const buffer = (await api.get("/api/upload/attachment", {
        query: { filePath: report.attachment_id!, stateReportId: report.id },
      } as any)) as Blob;

      const name = getStateReportMailName(report);
      return downloadFile(window.URL.createObjectURL(buffer), name);
    },
  });

  const duplicateMutation = useMutation({
    mutationFn: async () => {
      const payload = omit(report, [
        "id",
        "created_at",
        "created_by",
        "disabled",
        "redacted_by",
        "service_id",
        "attachment_id",
        "createdByName",
        "validation_status",
        "rapport_id",
      ]);

      const visitedSections = await db
        .selectFrom("visited_section")
        .selectAll()
        .where("state_report_id", "=", report.id)
        .execute();

      const newReportId = v4();

      const visitedSectionValues = visitedSections.map((section) => ({
        ...section,
        id: v4(),
        state_report_id: newReportId,
      }));

      return db.transaction().execute(async (trx) => {
        await trx
          .insertInto("state_report")
          .values({
            ...payload,
            id: newReportId,
            titre_edifice: `${report.titre_edifice ?? "Sans titre"}`,
            created_at: new Date().toISOString(),
            created_by: user.id,
            disabled: 0,
            service_id: user.service_id,
            redacted_by: user.name,
            date_visite: new Date().toISOString(),
          })
          .execute();
        if (visitedSections.length) await trx.insertInto("visited_section").values(visitedSectionValues).execute();
      });
    },
  });

  const downloadLabel = getDownloadLabel(report.pdf_size ?? null);

  return (
    <ActionList ref={ref}>
      {isDraft ? (
        <li>
          <ReportAction
            iconId="ri-edit-line"
            label="Éditer"
            linkProps={linkOptions({
              to: "/constat/$constatId",
              params: { constatId: report.id },
              search: { mode: "view", step: report.reference_pop ? "constat-general" : "informations" },
            })}
          />
        </li>
      ) : (
        <li>
          <ReportAction label={downloadLabel} onClick={() => downloadPdfMutation.mutate()} iconId="ri-download-line" />
        </li>
      )}

      <li>
        <ReportAction
          iconId="ri-file-add-line"
          label="Dupliquer"
          onClick={() => duplicateMutation.mutate(undefined, { onError: (e) => console.error(e) })}
        />
      </li>

      {hasAccess ? (
        <li>
          {isDeleteWarningOpen ? (
            <ConfirmationModal
              title="Supprimer le document"
              content={
                <>
                  <span>
                    Êtes-vous sûr de vouloir supprimer le constat{" "}
                    {report.titre_edifice ? <b>"{report.titre_edifice}"</b> : ""} ?
                  </span>
                  <br />
                  <span>Cette action est irréversible.</span>
                </>
              }
              buttonLabel="Supprimer"
              onConfirm={() => deleteMutation.mutate(report.id)}
              onClose={() => setIsDeleteWarningOpen(false)}
            />
          ) : null}
          <ReportAction
            label="Supprimer"
            onClick={() => setIsDeleteWarningOpen(true)}
            iconId="ri-delete-bin-2-line"
            color={fr.colors.decisions.text.actionHigh.redMarianne.default}
          />
        </li>
      ) : null}
    </ActionList>
  );
});

/**
 * Liste des actions d'un menu « … » (ul/li). Les séparateurs entre les actions sont des bordures CSS
 * (pas d'élément entre les li), même rendu que les anciens Divider (1px #DDD).
 */
export const ActionList = forwardRef<HTMLUListElement, { children: ReactNode }>(({ children }, ref) => (
  <Box
    ref={ref}
    component="ul"
    className="fr-raw-list"
    bgcolor="#ECECFE"
    display="flex"
    flexDirection="column"
    gap="0"
    m="0"
    p="0"
    sx={{ "& > li": { p: 0 }, "& > li + li": { borderTop: "1px solid #DDD" } }}
  >
    {children}
  </Box>
));

export const ReportAction = ({
  iconId,
  label,
  onClick,
  linkProps,
  color,
}: {
  iconId: ButtonProps["iconId"];
  label: string;
  color?: string;
} & (
  | { onClick: () => void; linkProps?: undefined }
  /** action qui navigue : rendue comme un lien (même apparence) */
  | { linkProps: ReturnType<typeof linkOptions>; onClick?: undefined }
)) => {
  const actionProps = (linkProps ? { linkProps } : { onClick }) as any;
  return (
    <ReportActionButton iconId={iconId as any} {...actionProps} priority="tertiary no outline" sx={{ color }}>
      {label}
    </ReportActionButton>
  );
};

const ReportActionButton = styled(Button)(({ theme }) => ({
  width: "100%",
  [theme.breakpoints.down("lg")]: {
    height: "56px",
  },
  ":focus-visible": {
    backgroundColor: fr.colors.decisions.background.contrast.grey.default,
  },
}));

const useDeleteMutation = () =>
  useMutation({
    mutationFn: async (id: string) => {
      await db.updateTable("state_report").set({ disabled: 1 }).where("id", "=", id).execute();
    },
  });

export const formatSize = (size: number) => {
  if (size < 1024) return `${size} o`;
  if (size < 1024 * 1024)
    return `${(size / 1024).toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Ko`;
  return `${(size / (1024 * 1024)).toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Mo`;
};
export const getDownloadLabel = (pdfSize: number | null) => {
  return pdfSize ? `Télécharger le constat (PDF - ${formatSize(pdfSize)})` : "Télécharger";
};

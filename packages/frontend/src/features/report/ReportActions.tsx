import { forwardRef, useState } from "react";
import { useUser } from "../../contexts/AuthContext";
import { useMutation } from "@tanstack/react-query";
import { downloadFile } from "../../utils";
import { v4 } from "uuid";
import { omit } from "pastable";
import { ReportWithUser } from "./ReportList";
import { linkOptions } from "@tanstack/react-router";
import { api } from "../../api";
import { useCanEditReport } from "../../hooks/useCanEditReport";
import { db } from "../../db/db";
import { getPDFInMailName } from "@patrinotes/pdf";
import { fr } from "@codegouvfr/react-dsfr";
import { ConfirmationModal } from "#components/ui/ConfirmationModal.tsx";
import { ActionList, getDownloadLabel, ReportAction } from "../state-report/StateReportActions";

export const ReportActions = forwardRef<HTMLUListElement, { report: ReportWithUser }>(({ report }, ref) => {
  const user = useUser()!;

  const canEdit = useCanEditReport(report);

  const downloadPdfMutation = useMutation({
    mutationFn: async () => {
      const buffer = (await api.get("/api/upload/attachment", {
        query: { filePath: report.attachment_id! },
      } as any)) as Blob;

      const name = getPDFInMailName(report);
      return downloadFile(window.URL.createObjectURL(buffer), name);
    },
  });

  const [isDeleteWarningOpen, setIsDeleteWarningOpen] = useState(false);
  const deleteMutation = useDeleteMutation();

  const duplicateMutation = useMutation({
    mutationFn: async () => {
      // The copy is a draft: nothing of the original's sending (PDF, stored file, size) is carried over,
      // otherwise it would show as sent until the next sync.
      const payload = omit(report, ["id", "createdAt", "pdf", "attachment_id", "pdf_size", "title", "createdByName"]);

      return db
        .insertInto("report")
        .values({
          ...payload,
          id: `report-${v4()}`,
          title: `${report.title ?? "Sans titre"} - copie`,
          createdAt: new Date().toISOString(),
          redactedBy: user.name,
          redactedById: user.id,
          createdBy: user.id,
          pdf: null,
          attachment_id: null,
          pdf_size: null,
        })
        .execute();
    },
  });

  const canDownload = report.pdf !== null || report.attachment_id !== null;
  const downloadLabel = getDownloadLabel(report.pdf_size ?? null);
  return (
    <ActionList ref={ref}>
      {canEdit ? (
        <li>
          <ReportAction
            iconId="ri-pencil-line"
            label="Éditer"
            linkProps={linkOptions({ to: "/edit/$reportId", params: { reportId: report.id } })}
          />
        </li>
      ) : null}
      {canDownload ? (
        <li>
          <ReportAction iconId="ri-download-line" label={downloadLabel} onClick={() => downloadPdfMutation.mutate()} />
        </li>
      ) : null}
      <li>
        <ReportAction iconId="ri-file-add-line" label="Dupliquer" onClick={() => duplicateMutation.mutate()} />
      </li>
      {canEdit ? (
        <li>
          {isDeleteWarningOpen ? (
            <ConfirmationModal
              title="Supprimer le document"
              content={
                <>
                  <span>Êtes-vous sûr de vouloir supprimer {getReportToDeleteTitle(report)}</span>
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
            color={fr.colors.decisions.text.actionHigh.redMarianne.default}
            iconId="ri-delete-bin-2-line"
            label="Supprimer"
            onClick={() => setIsDeleteWarningOpen(true)}
          />
        </li>
      ) : null}
    </ActionList>
  );
});

const getReportToDeleteTitle = (report: ReportWithUser) => {
  if (!report.title) return "ce compte-rendu ?";
  return (
    <>
      le compte-rendu "<b>{report.title}</b>" ?
    </>
  );
};

const useDeleteMutation = () =>
  useMutation({
    mutationFn: async (id: string) => {
      await db.updateTable("report").set({ disabled: 1 }).where("id", "=", id).execute();
    },
  });

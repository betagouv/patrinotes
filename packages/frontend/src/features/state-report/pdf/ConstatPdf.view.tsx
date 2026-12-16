import { getGroupedStateReportMailName, StateReportPDFDocument } from "@patrinotes/pdf/constat";
import { BlobProvider } from "@react-pdf/renderer";
import { JSX, useEffect, useId, useMemo } from "react";
import { useUser } from "../../../contexts/AuthContext";
import { useHtmlString } from "./ConstatPdf.hook";
import { Alert, Center } from "#components/MUIDsfr.tsx";
import { useWatch } from "react-hook-form";
import { PDFViewerPaginated } from "#components/PDFViewerPaginated";
import { Spinner } from "#components/Spinner.tsx";
import { useSendConstatFormContext } from "./ConstatPdfContext";
import { AlertsReminder } from "./AlertsReminder";
import { Box } from "@mui/material";
import { api } from "../../../api";
import { formatSize } from "../StateReportActions";

export const ViewConstatPdf = ({ step }: { step: "view" | "send" | "sent" }) => {
  const htmlString = useHtmlString();
  const user = useUser()!;
  const downloadLinkId = useId();
  const document = useMemo(
    () => (
      <StateReportPDFDocument
        htmlString={htmlString}
        images={{ marianne: "/marianne.png", marianneFooter: "/marianne_footer.png" }}
        service={user.service as any}
      />
    ),
    [htmlString, user.service?.id],
  );

  return (
    <Center flexDirection="column">
      <Center width={{ xs: "100%", lg: "944px" }} flexDirection="column" marginBottom="96px">
        {step === "send" ? <AlertsReminder /> : null}
        <PlanSituationOfflineAlert />
        <Box mt={{ xs: "16px", lg: "24px" }} px="8px">
          <BlobProvider document={document}>
            {({ blob, loading, error }) => {
              if (loading) {
                return (
                  <Center mt="64px">
                    <Spinner />
                  </Center>
                );
              }
              if (error) {
                return <div>Error: {error.message}</div>;
              }
              return (
                <BlobSync blob={blob!}>
                  <>
                    {/* Alternative accessible à la prévisualisation (pages rendues en canvas, illisibles par les
                        technologies d'assistance) : le PDF lui-même, téléchargeable. */}
                    <PdfDownloadLink id={downloadLinkId} blob={blob} />
                    <PDFViewerPaginated
                      blob={blob!}
                      ariaLabel="Prévisualisation du constat"
                      describedBy={downloadLinkId}
                    />
                  </>
                </BlobSync>
              );
            }}
          </BlobProvider>
        </Box>
      </Center>
    </Center>
  );
};

const PlanSituationOfflineAlert = () => {
  const form = useSendConstatFormContext();
  const planSituationFailure = useWatch({ control: form.control, name: "stateReport.planSituationFailure" });

  if (!planSituationFailure) return null;

  return (
    <Box mt={{ xs: "16px", lg: "24px" }} px="8px" width="100%">
      <Alert
        severity="warning"
        small
        description={
          planSituationFailure === "offline"
            ? "Le plan de situation n'a pas pu être généré car l'appareil est hors ligne. Reconnectez-vous à internet puis rouvrez ce constat pour l'inclure au PDF."
            : "Le plan de situation n'a pas pu être généré : le service cartographique de l'IGN n'a pas répondu à temps. Rouvrez ce constat dans quelques instants pour l'inclure au PDF."
        }
      />
    </Box>
  );
};

/** Lien de téléchargement du PDF généré (blob) : il sert d'alternative à la prévisualisation. */
const PdfDownloadLink = ({ id, blob }: { id: string; blob: Blob | null }) => {
  const form = useSendConstatFormContext();
  const rapportParts = useWatch({ control: form.control, name: "rapportParts" }) ?? [];
  const stateReportId = useWatch({ control: form.control, name: "stateReport.id" });
  // the blob is null while react-pdf (re)generates the document
  const url = useMemo(() => (blob ? URL.createObjectURL(blob) : null), [blob]);
  useEffect(() => () => (url ? URL.revokeObjectURL(url) : undefined), [url]);

  if (!blob || !url) return null;

  const isRapport = rapportParts.length > 1;

  return (
    <Box display="flex" justifyContent="flex-end" mb="8px">
      <a
        id={id}
        className="fr-link fr-link--download"
        href={url}
        download={getGroupedStateReportMailName(rapportParts)}
        onClick={() => {
          if (!stateReportId) return;
          api
            .post("/api/pdf/state-report/log-download", { body: { stateReportId } } as any)
            .catch((e) => console.error(e));
        }}
      >
        {isRapport ? "Télécharger le rapport" : "Télécharger le constat"}
        <span className="fr-link__detail">PDF – {formatSize(blob.size)}</span>
      </a>
    </Box>
  );
};

// TODO: do better
const BlobSync = ({ blob, children }: { blob: Blob; children: JSX.Element }) => {
  const form = useSendConstatFormContext();
  useEffect(() => {
    if (!blob) {
      form.setValue("pdfSize", 0);
      form.setValue("pdfBlob", null);
      return;
    }
    const size = blob.size;
    form.setValue("pdfSize", size);
    form.setValue("pdfBlob", blob);
  }, [blob]);
  return <>{children}</>;
};

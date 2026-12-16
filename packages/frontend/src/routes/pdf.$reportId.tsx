import "@ungap/with-resolvers";
import { useIsOnline } from "../hooks/useIsOnline";
import { PDFViewerPaginated } from "#components/PDFViewerPaginated";
import { Banner } from "../components/Banner";
import { EnsureUser } from "../components/EnsureUser";
import { Spinner } from "../components/Spinner";
import { fr } from "@codegouvfr/react-dsfr";
import { PdfImage, ReportPDFDocument, ReportPDFDocumentProps, getReportHtmlString } from "@patrinotes/pdf";
import { pdf } from "@react-pdf/renderer";
import { useMutation, useQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { Editor } from "@tiptap/react";
import { PropsWithChildren, ReactNode, useContext, useEffect, useMemo, useState } from "react";
import { FormProvider, useForm, useFormContext, useWatch } from "react-hook-form";
import { v4 } from "uuid";
import { api, getErrorMessage } from "../api";
import sentImage from "../assets/sent.svg";
import { EmailInput } from "../components/EmailInput";
import { getDiff } from "../components/SyncForm";
import { useUser } from "../contexts/AuthContext";
import { Clause_v2, Report, Service } from "../db/AppSchema";
import { attachmentLocalStorage, attachmentQueue, db, useDbQuery, waitForUploadQueueEmpty } from "../db/db";
import { getImageDimensions } from "../utils";
import { useChipOptions } from "../features/chips/useChipOptions";
import { transformBold } from "../features/menu/ClauseMenu";
import { TextEditor } from "../features/text-editor/TextEditor";
import { TextEditorContext, TextEditorContextProvider } from "../features/text-editor/TextEditorContext";
import { TextEditorToolbar } from "../features/text-editor/TextEditorToolbar";
import { useUserSettings } from "../hooks/useUserSettings";
import { format } from "date-fns";
import { Alert, Button, Center } from "#components/MUIDsfr.tsx";
import { Box, Stack, Typography } from "@mui/material";
import { Flex } from "#components/ui/Flex.tsx";
import { useSyncStream } from "@powersync/react";
import { useDocumentTitle } from "../hooks/useDocumentTitle";

type Mode = "edit" | "view" | "send" | "sent";

export const PDF = () => {
  const user = useUser()!;
  const { service } = user;
  const chipOptions = useChipOptions();

  const { reportId } = Route.useParams();
  const { mode } = Route.useSearch();
  useDocumentTitle(documentTitles[mode]);

  const navigate = useNavigate();
  const generatePdfMutation = useMutation({
    mutationFn: async ({ htmlString, recipients }: { htmlString: string; recipients: string }) => {
      const pictures = (reportQuery.data?.pictures ?? []).map((p: any) => ({
        url: p.url,
        label: p.label,
        width: p.width,
        height: p.height,
      }));
      const blob = await pdf(
        (
          <ReportPDFDocument
            service={service as any}
            htmlString={htmlString}
            images={{ marianne: "/marianne.png", marianneFooter: "/marianne_footer.png" }}
            pictures={pictures}
          />
        ) as any,
      ).toBlob();

      // the PDF size is signed in the upload URL
      const { uploadUrl, pdfPath } = await api.post("/api/pdf/report/upload-url", {
        body: { reportId, size: blob.size },
      });

      const uploadResponse = await fetch(uploadUrl, {
        method: "PUT",
        body: blob,
        headers: { "Content-Type": "application/pdf" },
      });
      // Never send a mail whose PDF link would be broken: fail the send, as when the route itself fails.
      if (!uploadResponse.ok) throw new Error(`PDF upload failed: HTTP ${uploadResponse.status}`);

      // The server reads the report from PostgreSQL: let this device's pending writes reach it first.
      await waitForUploadQueueEmpty();

      await api.post("/api/pdf/report", { body: { reportId, pdfPath, recipients, pdfSize: blob.size } });
    },
    onSuccess: () => {
      navigate({ search: { mode: "sent" } as any });
    },
  });

  const toggleMode = () => {
    navigate({ search: { mode: mode === "edit" ? "view" : "edit" } as any, replace: true });
  };

  const reportQuery = useQuery({
    queryKey: ["report", reportId],
    queryFn: async () => {
      const reportQuery = await db.selectFrom("report").where("id", "=", reportId).selectAll().execute();
      const picturesQuery = await db
        .selectFrom("report_attachment")
        .leftJoin("attachments", "attachments.id", "report_attachment.attachment_id")
        .where("report_attachment.report_id", "=", reportId)
        .where("report_attachment.is_deprecated", "=", 0)
        .where("attachments.media_type", "like", "image/%")
        .orderBy("report_attachment.created_at", "asc")
        .select([
          "report_attachment.attachment_id",
          "report_attachment.label",
          "attachments.local_uri",
          "attachments.media_type",
        ])
        .execute();

      const pictures = await Promise.all(
        picturesQuery
          .filter((pic) => pic.local_uri)
          .map(async (pic) => {
            const buffer = await attachmentLocalStorage.readFile(pic.local_uri!);
            const url = URL.createObjectURL(new Blob([buffer], { type: pic.media_type ?? "image/jpeg" }));
            const dimensions = await getImageDimensions(url);
            return { ...pic, url, width: dimensions?.width, height: dimensions?.height };
          }),
      );

      const report = reportQuery?.[0];

      return { ...report, pictures };
    },
  });

  const report = reportQuery.data;

  const snapshotQuery = useQuery({
    queryKey: ["report-snapshot", reportId],
    queryFn: async () => {
      const snapshotQuery = await db.selectFrom("pdf_snapshot").where("report_id", "=", reportId).selectAll().execute();
      const snapshot = snapshotQuery?.[0];
      if (!snapshot || !snapshot.report) return null;

      try {
        const snapshotReport = JSON.parse(snapshot.report);
        const diff = getDiff(
          {
            ...snapshotReport,
            createdAt: new Date(snapshotReport.createdAt).toISOString(),
            meetDate: new Date(snapshotReport.meetDate).toISOString(),
          },
          {
            ...report,
            createdAt: new Date(report!.createdAt!).toISOString(),
            meetDate: new Date(report!.meetDate!).toISOString(),
          },
        );

        if (Object.keys(diff).length) return null;

        return snapshot.html!;
      } catch (e) {
        return null;
      }
    },
    enabled: !!report,
  });

  const serviceInstructeurQuery = useQuery({
    queryKey: ["service-instructeur", report?.serviceInstructeur],
    queryFn: async () => {
      return await db
        .selectFrom("service_instructeurs")
        .where("id", "=", report!.serviceInstructeur!)
        .selectAll()
        .execute();
    },
    enabled: !!report?.serviceInstructeur,
  });

  const serviceInstructeur = serviceInstructeurQuery.data?.[0];
  const isServiceInstructeurLoaded = report?.serviceInstructeur ? !!serviceInstructeur : true;
  const htmlString = snapshotQuery.data;

  const saveSnapshotMutation = useMutation({
    mutationFn: async ({ report, html }: { report: string; html: string }) => {
      await db.deleteFrom("pdf_snapshot").where("report_id", "=", reportId).where("user_id", "=", user.id).execute();

      await db
        .insertInto("pdf_snapshot")
        .values({
          id: v4(),
          report_id: reportId,
          report,
          html,
          user_id: user.id,
        })
        .execute();
    },
    onSuccess: () => toggleMode(),
  });

  const EditButtons = () => {
    const { editor } = useContext(TextEditorContext);

    return (
      <>
        <TextEditorToolbar />
        <Button
          type="button"
          sx={{
            display: { xs: "none", lg: "inline-flex" },
          }}
          iconId="ri-save-line"
          size="medium"
          onClick={() =>
            saveSnapshotMutation.mutate({
              report: JSON.stringify(report),
              html: editor?.getHTML() ?? "",
            })
          }
        >
          Enregistrer
        </Button>
      </>
    );
  };

  const ViewButtons = () => {
    return (
      <>
        <Button
          sx={{ bgcolor: "white" }}
          type="button"
          iconId="ri-pencil-line"
          priority="secondary"
          onClick={toggleMode}
        >
          Modifier
        </Button>
        <DownloadButton />
      </>
    );
  };

  if (generatePdfMutation.isPending)
    return (
      <Center flexDirection="column" width="100%" height="100%">
        <Spinner />
      </Center>
    );

  const SendButtons = () => {
    return (
      <>
        <Button iconId="ri-send-plane-fill" type="submit" disabled={generatePdfMutation.isPending}>
          Envoyer
        </Button>
      </>
    );
  };

  const buttons = mode === "edit" ? <EditButtons /> : mode === "view" ? <ViewButtons /> : <SendButtons />;

  if (mode === "sent") {
    return (
      <Center flexDirection="column" width="100%" mt="24px" mb={{ xs: "48px", lg: "80px" }}>
        {/* décorative : le titre ci-dessous dit déjà que le courriel est parti */}
        <Box component="img" src={sentImage} alt="" width={{ xs: "80px", lg: "120px" }} mt="100px" />
        <Box
          component="h1"
          mt="16px"
          mb="0"
          color="text-title-blue-france"
          textAlign="center"
          fontSize={{ xs: "18px", lg: "24px" }}
          // garde l'apparence du texte d'origine (styles h1 globaux du DSFR neutralisés)
          fontWeight="normal"
          lineHeight="1.5rem"
        >
          Votre compte-rendu a bien été envoyé !
        </Box>
        <Button
          sx={{ mt: { xs: "24px", lg: "48px" } }}
          type="button"
          onClick={() => navigate({ to: "/", search: { document: "compte-rendus" } })}
        >
          Accueil
        </Button>
      </Center>
    );
  }

  return (
    <Box
      bgcolor={mode === "edit" ? fr.colors.decisions.background.open.blueFrance : "unset"}
      display="flex"
      flexDirection="column"
      width="100%"
      height="100%"
    >
      <Flex bgcolor={"#E8EDFF"} justifyContent="center" py="16px" px="32px">
        <Box className={fr.cx("fr-icon-alert-fill")} component="i" color="#0063CB" />
        <Box
          dangerouslySetInnerHTML={{
            __html: transformBold(`La modification du formulaire ré-initialisera cette mise en page.`),
          }}
          ml="16px"
          pr="24px"
          color={"#0063CB"}
        ></Box>
      </Flex>
      <TextEditorContextProvider>
        {report ? (
          <SendForm generatePdf={(args) => generatePdfMutation.mutate(args)} report={report}>
            <EditBanner
              mode={mode}
              title={
                <Box display="flex" flexDirection="column" alignItems="flex-start" textAlign="left">
                  {/* en mode courriels, pas de titre : « Courriels » est le libellé du champ */}
                  {mode !== "send" ? (
                    <Typography
                      component="h1"
                      // apparence inchangée : styles h1 globaux du DSFR neutralisés
                      fontSize="inherit !important"
                      lineHeight="inherit !important"
                      fontWeight="normal"
                      color="inherit"
                      m="0 !important"
                    >
                      <Box component="span" display="block" fontWeight="bold">
                        {getModeTitle(mode)}
                      </Box>
                      {report?.title ? ` : ${report?.title}` : ""}
                    </Typography>
                  ) : null}
                  {mode === "view" ? (
                    <Box>
                      <SentEmailInfos report={report} />
                    </Box>
                  ) : null}
                </Box>
              }
              reportId={report?.id}
              buttons={buttons}
              sendError={generatePdfMutation.error}
            />
            <Center sx={{ overflowY: "auto" }} width="100%" height="100%" maxHeight="100%">
              <Stack width="800px" height="100%" mt="24px" mb="64px">
                {report && snapshotQuery.isSuccess && isServiceInstructeurLoaded ? (
                  <WithReport
                    report={report as any}
                    mode={mode}
                    initialHtmlString={
                      htmlString ??
                      getReportHtmlString(
                        report,
                        chipOptions as Clause_v2[],
                        service as Service,
                        serviceInstructeur ?? undefined,
                      )
                    }
                  />
                ) : null}
              </Stack>
            </Center>
          </SendForm>
        ) : null}
      </TextEditorContextProvider>
    </Box>
  );
};

const SentEmailInfos = ({ report }: { report: Report }) => {
  const query = useDbQuery(
    db.selectFrom("sent_email").where("report_id", "=", report.id).orderBy("sent_at asc").selectAll(),
  );

  const groupedByDay = query.data?.reduce(
    (acc, email) => {
      if (!email.sent_at || !email.sent_to) return acc;

      const day = format(new Date(email.sent_at), "dd/MM/yyyy");
      if (!acc[day]) acc[day] = [];
      acc[day].push(email.sent_to);

      return acc;
    },
    {} as Record<string, string[]>,
  );

  if (!groupedByDay) return null;

  return (
    <Flex flexDirection="column" flexShrink={0} color="text-mention-grey">
      {Object.entries(groupedByDay).map(([day, emails]) => (
        <Box key={day}>
          Envoyé le {day} à {emails.join(", ")}
        </Box>
      ))}
    </Flex>
  );
};

const SendForm = ({
  children,
  generatePdf,
  report,
}: PropsWithChildren<{ report: Report; generatePdf: (args: { htmlString: string; recipients: string }) => void }>) => {
  const { editor } = useContext(TextEditorContext);

  const form = useForm({ defaultValues: { recipients: "" } });
  const userSettings = useUserSettings();

  useQuery({
    queryKey: ["service-instructeur", report.serviceInstructeur, report.applicantEmail],
    queryFn: async () => {
      const defaultRecipients = userSettings.userSettings.default_emails ?? "";
      const recipents = await getBaseRecipients(report, defaultRecipients);

      if (!form.getValues("recipients")) {
        const recipientsArray = recipents.split(",");
        const noDup = Array.from(new Set(recipientsArray)).join(",");

        form.setValue("recipients", noDup ?? "");
      }
      return null;
    },
    enabled: !userSettings.isLoading,
    refetchOnWindowFocus: false,
  });

  const send = (values: { recipients: string }) => {
    const recipients = values.recipients
      .split(/,|\s|;/)
      .filter(Boolean)
      .join(",");

    generatePdf({ htmlString: editor?.getHTML() ?? "", recipients });
  };

  return (
    <Box component="form" onSubmit={form.handleSubmit(send)} display="flex" flex="1" flexDirection="column">
      <FormProvider {...form}>{children}</FormProvider>
    </Box>
  );
};

const getBaseRecipients = async (report: Report, extra?: string) => {
  const serviceEmail = report.serviceInstructeur
    ? (
        await db.selectFrom("service_instructeurs").where("id", "=", report.serviceInstructeur).selectAll().execute()
      )?.[0]?.email
    : null;

  const recipients = [extra, serviceEmail, report.applicantEmail].filter(Boolean).join(",");
  return recipients;
};

const getModeTitle = (mode: Mode) => {
  switch (mode) {
    case "edit":
      return "Mise en page";
    case "view":
      return "Prévisualisation du compte-rendu";
    case "send":
      return "Courriels";
  }
};

/** Titre d'onglet selon le mode (« Patrinotes | Compte-rendu (…) »). */
const documentTitles: Record<Mode, string> = {
  view: "Compte-rendu (prévisualisation)",
  edit: "Compte-rendu (modification)",
  send: "Compte-rendu (courriels)",
  sent: "Compte-rendu (envoyé)",
};

/** Masqué visuellement mais lu par les technologies d'assistance (équivalent de fr-sr-only). */
const visuallyHidden = {
  position: "absolute",
  width: "1px",
  height: "1px",
  padding: 0,
  margin: "-1px",
  overflow: "hidden",
  clip: "rect(0, 0, 0, 0)",
  whiteSpace: "nowrap",
  border: 0,
} as const;

const DownloadButton = () => {
  const navigate = useNavigate();

  return (
    <Button type="button" onClick={() => navigate({ search: { mode: "send" } as any })}>
      Continuer
    </Button>
  );
};

const EditBanner = ({
  mode,
  title,
  buttons,
  reportId,
  sendError,
}: {
  mode: Mode;
  title: ReactNode;
  buttons: ReactNode;
  reportId?: string;
  /** failure of the last send, shown under the recipients (server message, e.g. too many recipients) */
  sendError?: unknown;
}) => {
  const router = useRouter();
  const navigate = useNavigate();
  const goBack = () =>
    reportId
      ? navigate({ to: "/edit/$reportId", params: { reportId }, search: { tab: "notes" } })
      : router.history.back();

  const form = useFormContext();
  const recipients = useWatch({ control: form.control, name: "recipients" });

  const isSend = mode === "send";
  const isView = mode === "view";
  const isEdit = mode === "edit";

  return (
    <>
      <Banner
        status="saved"
        zIndex={3}
        // En mode envoi, le bandeau mobile empile titre, destinataires et bouton :
        // il doit prendre sa hauteur naturelle et ne pas rester collé en haut de l'écran.
        position={{ xs: isSend ? "relative" : "sticky", lg: "sticky" }}
        top={{ xs: "-1px", lg: "-1px" }}
        flexDirection="column"
        maxWidth={{ xs: "100vw", lg: "unset" }}
        height={{ xs: isSend ? "auto" : "56px", lg: "unset" }}
      >
        <Flex flexDirection="row" justifyContent={"center"} width="100%">
          <Flex
            flexDirection={{ xs: isSend ? "column" : "row", lg: "row" }}
            justifyContent={"flex-start"}
            alignItems={isSend ? undefined : "center"}
            width={{ xs: "100%", lg: "1000px" }}
            maxWidth={{ xs: "100%", lg: "1000px" }}
            height={isSend || isView ? undefined : "header-height"}
            px="16px"
          >
            <Flex
              flex={1}
              flexShrink="0"
              justifyContent={{ xs: isSend ? "space-between" : undefined, lg: "flex-start" }}
              alignItems={{ xs: isView ? "flex-start" : "center", lg: "flex-start" }}
              mr={"8px"}
              mt={{ xs: isView ? "32px" : 0, lg: isSend || isView ? "32px" : 0 }}
              mb={isView ? "32px" : 0}
            >
              <Box>
                <Box
                  className={"ri-arrow-left-line"}
                  component="a"
                  href={""}
                  onClick={(e) => {
                    e.preventDefault();
                    goBack();
                  }}
                  sx={{
                    display: { xs: "none", lg: "inline-flex" },
                    "::before": {
                      width: "16px !important",
                      mb: "4px !important",
                      mr: "4px",
                    },
                  }}
                  fontSize="16px"
                  whiteSpace="nowrap"
                >
                  Retour
                </Box>
              </Box>
              <Box
                className={"ri-arrow-left-line"}
                component="a"
                onClick={(e) => {
                  e.preventDefault();
                  goBack();
                }}
                display={{ lg: "none" }}
                mt={isSend ? "8px" : 0}
                pr="8px"
                color="black"
                fontSize="16px"
              ></Box>
              <Box
                // en mode édition sur mobile, le titre (h1) est masqué visuellement mais reste lu
                sx={isEdit ? (theme) => ({ [theme.breakpoints.down("lg")]: visuallyHidden }) : undefined}
                display="block"
                flexShrink="0"
                width="100%"
                minWidth="0"
                ml={{ xs: "0", lg: "32px" }}
                mt={{ xs: isSend ? "16px" : 0, lg: 0 }}
                pr="8px"
                textAlign="center"
              >
                {title}
              </Box>
            </Flex>

            {isSend ? (
              <Box width="100%" ml={{ xs: 0, lg: "16px" }} mr="16px" mt={{ xs: "16px", lg: "24px" }} mb="16px">
                <EmailInput
                  label="Courriels"
                  value={recipients.split(",")}
                  nativeInputProps={{ style: { backgroundColor: "white" } }}
                  onValueChange={(value) => form.setValue("recipients", value.join(","))}
                />
                {sendError ? (
                  <Alert
                    severity="error"
                    sx={{ mt: "16px" }}
                    title={<Typography fontWeight="regular">{getErrorMessage(sendError)}</Typography>}
                  />
                ) : null}
              </Box>
            ) : null}
            <Flex
              display={{ xs: isView ? "none" : "flex", lg: "flex" }}
              gap="8px"
              alignItems="center"
              alignSelf={{ xs: "center", lg: "flex-start" }}
              mt={{ xs: 0, lg: isSend ? "24px" : "20px" }}
              mb={{ xs: isSend ? "16px" : 0, lg: isSend ? "24px" : "20px" }}
            >
              {buttons}
            </Flex>
          </Flex>
        </Flex>
      </Banner>
      {isView ? (
        <Flex
          display={{ lg: "none" }}
          justifyContent="space-between"
          alignSelf="center"
          width="100%"
          mt={{ xs: "16px" }}
          mb={{ xs: isSend ? "16px" : 0, lg: 0 }}
          px="16px"
        >
          {buttons}
        </Flex>
      ) : null}
    </>
  );
};

export const WithReport = ({
  initialHtmlString,
  mode,
  report,
}: {
  initialHtmlString: string;
  mode: Mode;
  report: Report & { pictures: PdfImage[] };
}) => {
  const { editor } = useContext(TextEditorContext);
  useEffect(() => {
    if (!editor) return;

    editor.commands.setContent(initialHtmlString);
  }, [editor, initialHtmlString]);

  const { service } = useUser()!;

  const ViewDocument = (
    <View
      service={service as Service}
      htmlString={editor?.getHTML() ?? ""}
      images={{ marianne: "/marianne.png", marianneFooter: "/marianne_footer.png" }}
      pictures={report.pictures}
      fileName={getPdfFileName(report.title)}
    />
  );

  if (mode === "view") return ViewDocument;

  if (mode === "send") {
    return (
      <SendReportPage>
        <Box>{ViewDocument}</Box>
      </SendReportPage>
    );
  }

  return (
    <Box p="16px">
      <TextEditor label="Contenu du compte-rendu" />
    </Box>
  );
};

const getPdfFileName = (title?: string | null) => {
  const slug = (title ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase();
  return `compte-rendu${slug ? `-${slug}` : ""}.pdf`;
};

const formatFileSize = (bytes: number) =>
  bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} ko`
    : `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} Mo`;

const PDF_DOWNLOAD_LINK_ID = "report-pdf-download";

const View = ({ fileName, ...props }: ReportPDFDocumentProps & { fileName: string }) => {
  const query = useQuery({
    queryKey: ["report-pdf", props.htmlString, (props.pictures ?? []).map((p) => p.url)],
    queryFn: async () => {
      const blob = await pdf(<ReportPDFDocument {...props} />).toBlob();
      return blob;
    },
    gcTime: 0,
    refetchOnWindowFocus: false,
    enabled: !!props.htmlString,
  });

  // Lien de téléchargement : alternative accessible à l'aperçu, dont les pages sont des images (canvas).
  const blobUrl = useMemo(() => (query.data ? URL.createObjectURL(query.data) : undefined), [query.data]);
  useEffect(() => () => (blobUrl ? URL.revokeObjectURL(blobUrl) : undefined), [blobUrl]);

  if (query.isLoading)
    return (
      <Center height="100%">
        <Spinner />
      </Center>
    );

  return (
    <Box px="16px">
      {blobUrl && query.data ? (
        <Box mb="16px">
          <a id={PDF_DOWNLOAD_LINK_ID} className="fr-link fr-link--download" href={blobUrl} download={fileName}>
            Télécharger le compte-rendu
            <span className="fr-link__detail">PDF – {formatFileSize(query.data.size)}</span>
          </a>
        </Box>
      ) : null}
      <PDFViewerPaginated
        blob={query.data as Blob}
        ariaLabel="Aperçu du compte-rendu"
        describedBy={blobUrl ? PDF_DOWNLOAD_LINK_ID : undefined}
      />
    </Box>
  );
};

const SendReportPage = ({ children }: PropsWithChildren) => {
  const { reportId } = Route.useParams();
  // const reportQuery = useLiveQuery(db.report.liveUnique({ where: { id: reportId } }));
  const reportQuery = useDbQuery(db.selectFrom("report").where("id", "=", reportId).selectAll());

  const form = useFormContext();

  if (reportQuery.isLoading) return null;

  const report = reportQuery.data?.[0];

  if (!report) return <div>Report not found</div>;

  return (
    <Center>
      <Flex flexDirection="column" alignItems="center" width={{ xs: "100%", lg: "800px" }}>
        {/* <Input
          className={css({ w: "100%", mt: "16px", px: { xs: "16px", lg: "unset" } })}
          label="Destinataires"
          hintText="Liste de courriels, séparés par des virgules ou des espaces"
          textArea
          nativeTextAreaProps={{
            ...form.register("recipients"),
            rows: 4,
          }}
        /> */}

        {children}
      </Flex>
    </Center>
  );
};

// const validateEmailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const WithReportAttachments = ({ children }: PropsWithChildren) => {
  const { reportId } = Route.useParams();
  const stream = useSyncStream({ name: "report_attachments_stream", parameters: { report_id: reportId } });
  const isOnline = useIsOnline();

  // Once the attachment records for this report have synced down, force an immediate
  // download pass instead of waiting for the queue's periodic 30s retry poll.
  useEffect(() => {
    if (stream?.subscription.hasSynced) {
      attachmentQueue.syncStorage().catch(console.error);
    }
  }, [stream?.subscription.hasSynced, reportId]);

  // Offline, a new subscription never syncs: render with the local data instead of waiting forever.
  if (!stream?.subscription.hasSynced && isOnline) {
    return (
      <Center>
        <Spinner />
      </Center>
    );
  }

  return <>{children}</>;
};

export const Route = createFileRoute("/pdf/$reportId")({
  component: () => (
    <EnsureUser>
      <WithReportAttachments>
        <PDF />
      </WithReportAttachments>
    </EnsureUser>
  ),
  validateSearch: (search: Record<string, unknown>) => {
    const mode = search?.mode as Mode;
    const isModeValid = ["view", "edit", "send", "sent"].includes(mode);

    return {
      mode: isModeValid ? mode : "view",
    } as { mode: Mode };
  },
});

declare global {
  var editor: Editor;
}

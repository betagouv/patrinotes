import { EnsureUser } from "#components/EnsureUser.tsx";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import Download from "@codegouvfr/react-dsfr/Download";
import { useUserSettings } from "../hooks/useUserSettings";
import { useMutation, UseMutationResult, useQuery } from "@tanstack/react-query";
import { db, updateSyncedRow, useDbQuery } from "../db/db";
import { useLiveUser, useRefreshUser, useSetService, useUser } from "../contexts/AuthContext";
import { v4, v7 } from "uuid";
import { Spinner } from "#components/Spinner";
import { EmailInput } from "../components/EmailInput";
import { Delegation, User } from "../db/AppSchema";
import { Chip } from "#components/Chip";
import Alert from "@codegouvfr/react-dsfr/Alert";
import { api, AuthUser } from "../api";
import JSZip from "jszip";
import { downloadFile } from "../utils";
import { datePresets, DateRangePicker, ErrorAlert, SuccessAlert } from "./service";
import { ReactNode, useEffect, useState } from "react";
import { format } from "date-fns";
import { getPDFInMailName } from "@patrinotes/pdf";
import { Flex } from "#components/ui/Flex.tsx";
import { Box, Stack, Typography } from "@mui/material";
import { Divider } from "#components/ui/Divider.tsx";
import { Accordion, Button, Center, Input, Select, Summary } from "#components/MUIDsfr.tsx";
import { useStyles } from "tss-react";
import { getStateReportMailName } from "@patrinotes/pdf/constat";
import { fr } from "@codegouvfr/react-dsfr";
import { scrollToTop } from "../features/state-report/StateReportSummary";
import { useForm, useWatch } from "react-hook-form";
import { ToggleSwitch } from "@codegouvfr/react-dsfr/ToggleSwitch";
import { useActiveSection } from "../hooks/useActiveSection";

const accountSections = [
  { linkProps: { href: "#profile" }, text: "Mon profil" },
  { linkProps: { href: "#default-recipient" }, text: "Destinataires par défaut" },
  { linkProps: { href: "#share" }, text: "Droit d'édition partagé" },
  { linkProps: { href: "#validation" }, text: "Validation de mes constats" },
  { linkProps: { href: "#download-ce" }, text: "Télécharger mes constats" },
  { linkProps: { href: "#download-cr" }, text: "Télécharger mes CR" },
  { linkProps: { href: "#change-service" }, text: "Changer de service" },
];

const sectionIds = accountSections.map((section) => section.linkProps.href.replace("#", "") as string);

const AccountPage = () => {
  const [isSuccess, setIsSuccess] = useState(false);

  const activeSection = useActiveSection(sectionIds);

  return (
    <Flex
      gap={{ xs: "0", lg: "40px" }}
      flexDirection={{ xs: "column", lg: "row" }}
      justifyContent="center"
      alignItems={{ lg: "flex-start", xs: "center" }}
      width="100%"
      mb="40px"
    >
      <Stack width={{ xs: "100%", lg: "auto" }} position={{ xs: undefined, lg: "sticky" }} top={{ lg: "0" }}>
        <Box mt="32px" mb={{ xs: "16px", lg: "32px" }} px={{ xs: "16px", lg: "0" }}>
          <GoHomeButton />
        </Box>
        <Typography variant="h1" display={{ lg: "none" }} mt="16px" mb="32px" px={{ xs: "16px" }}>
          Mon compte
        </Typography>
        <AccordionIfMobile>
          <Summary
            sx={{
              ".fr-summary__link": {
                color: fr.colors.decisions.text.actionHigh.blueFrance.default,
              },
              [`.fr-summary__link[href='#${activeSection}']`]: {
                textDecoration: "underline",
              },
            }}
            style={{
              paddingLeft: "16px",
              paddingRight: "16px",
              backgroundColor: "transparent",
            }}
            links={accountSections}
          />
        </AccordionIfMobile>
      </Stack>
      <Divider display={{ lg: "none" }} width="90%" ml="5%" color="background-action-low-blue-france-hover" />
      <Stack
        flex="1"
        flexDirection="column"
        alignItems="flex-start"
        maxWidth="900px"
        mt="32px"
        px={{ xs: "16px", lg: "0" }}
        textAlign="left"
      >
        <Typography alignSelf="start" variant="h1" display={{ xs: "none", lg: "block" }} mt="16px" mb="64px">
          Mon compte
        </Typography>
        <Profile />
        <Divider my={{ xs: "48px", lg: "80px" }} color="background-action-low-blue-france-hover" />
        <DefaultRecipient />
        <Divider my={{ xs: "48px", lg: "80px" }} color="background-action-low-blue-france-hover" />
        <Share />
        <Divider my={{ xs: "48px", lg: "80px" }} color="background-action-low-blue-france-hover" />
        <ConstatValidation />
        <Divider my={{ xs: "48px", lg: "80px" }} color="background-action-low-blue-france-hover" />
        <DownloadCEs />
        <Divider my={{ xs: "48px", lg: "80px" }} color="background-action-low-blue-france-hover" />
        <DownloadCRs />
        <Divider my={{ xs: "48px", lg: "80px" }} color="background-action-low-blue-france-hover" />
        <ChangeService />
      </Stack>
    </Flex>
  );
};

export const AccordionIfMobile = ({ children }: { children: NonNullable<ReactNode> }) => {
  return (
    <>
      <Accordion
        sx={{
          display: { lg: "none" },
          mx: "16px",
          "& .fr-summary__title": { display: "none" },
          "& .fr-summary": { pt: "0" },
        }}
        label="Sommaire"
      >
        {children}
      </Accordion>

      <Box
        sx={{
          "& .fr-summary": { p: 0, m: 0 },
        }}
        display={{ xs: "none", lg: "block" }}
        width="280px"
        mb="32px"
        px={{ xs: "16px", lg: "0" }}
      >
        {children}
      </Box>
    </>
  );
};

const Profile = () => {
  const user = useUser()!;
  const refreshUser = useRefreshUser();

  const [userData, setUserData] = useState<{ name: string; job: string }>({
    name: user.name || "",
    job: user.job || "",
  });

  const saveUserMutation = useMutation({
    mutationFn: async (data: { name: string; job: string }) => {
      await updateSyncedRow("user", user.id, { name: data.name, job: data.job });
      await refreshUser.mutateAsync();
    },
  });

  const canSave = userData.name !== user.name || userData.job !== (user.job || "");

  return (
    <Stack width="100%" maxWidth="690px">
      <Title anchor="profile">1. Mon profil</Title>
      <Input
        label="Nom complet"
        nativeInputProps={{ value: userData.name, onChange: (e) => setUserData({ ...userData, name: e.target.value }) }}
        sx={{ mb: "24px" }}
      />
      <JobSelect job={userData.job} onChange={(job) => setUserData({ ...userData, job })} />

      <Flex gap="16px" justifyContent="flex-end" width="100%" mt="16px">
        <Button
          iconId="ri-save-3-line"
          iconPosition="left"
          type="button"
          onClick={() => saveUserMutation.mutate(userData)}
          disabled={!canSave || saveUserMutation.isPending}
        >
          Enregistrer
        </Button>
      </Flex>

      {saveUserMutation.isSuccess ? <SuccessAlert /> : null}
      {saveUserMutation.isError ? <ErrorAlert error={saveUserMutation.error} /> : null}
    </Stack>
  );
};

export const JobSelect = ({ job: rawJob, onChange }: { job: string; onChange: (job: string) => void }) => {
  // Legacy option, renamed without migrating the users who picked it
  const job = rawJob === "Conservateur" ? "Conservateur régional des monuments historiques" : rawJob;

  const getIsCustom = (job: string) => {
    return job && !jobOptions.includes(job);
  };

  const [isCustom, setIsCustom] = useState(getIsCustom(job));

  const selectedOption = isCustom ? "Autre..." : job;

  const allOptions = [...jobOptions, "Autre..."];

  return (
    <Stack>
      <Select
        sx={{ mb: "8px !important" }}
        label="Fonction"
        nativeSelectProps={{
          value: selectedOption,
          onChange: (e) => {
            if (getIsCustom(e.target.value)) {
              setIsCustom(true);
              onChange("");
            } else {
              setIsCustom(false);
              onChange(e.target.value);
            }
          },
        }}
      >
        <option value="" disabled>
          Sélectionnez votre fonction
        </option>
        {allOptions.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </Select>
      {isCustom && (
        <Input
          label={null}
          nativeInputProps={{
            value: job,
            onChange: (e) => onChange(e.target.value),
            "aria-label": "Précisez votre fonction",
          }}
        />
      )}
    </Stack>
  );
};

const jobOptions = [
  "Agent en charge du CST",
  "Conservateur régional des monuments historiques",
  "Architecte des bâtiments de France",
  "Ingénieur des services culturels",
  "Conservateur des antiquités et objets d'art",
  "Technicien",
];

const DefaultRecipient = () => {
  const user = useUser()!;
  const { userSettings, isLoading: isUserSettingsLoading, existing } = useUserSettings();

  const [defaultEmails, setDefaultEmails] = useState<string[]>([]);

  useEffect(() => {
    if (!userSettings?.default_emails) return;
    setDefaultEmails(
      userSettings.default_emails
        .split(",")
        .map((email: string) => email.trim())
        .filter(Boolean),
    );
  }, [userSettings?.default_emails]);

  const saveEmailsMutation = useMutation({
    mutationFn: async (emails: string[]) => {
      const doesUserSettingExist =
        existing ||
        !!(await db
          .selectFrom("user_settings")
          .where("user_id", "=", user.id)
          .where("service_id", "=", user.service_id)
          .selectAll()
          .executeTakeFirst());

      if (doesUserSettingExist) {
        return db
          .updateTable("user_settings")
          .set({ default_emails: emails.join(",") })
          .where("user_id", "=", user.id)
          .where("service_id", "=", user.service_id)
          .execute();
      }

      return db
        .insertInto("user_settings")
        .values({ id: v4(), user_id: user.id, default_emails: emails.join(","), service_id: user.service_id })
        .execute();
    },
  });

  const canSave = defaultEmails.join(",") !== userSettings?.default_emails?.replaceAll(" ", "");

  return (
    <Flex gap="0px" flexDirection="column" width="100%" maxWidth="690px">
      <Title anchor="default-recipient">2. Destinataires par défaut</Title>
      {isUserSettingsLoading ? (
        <Box>
          <Spinner size={100} />
        </Box>
      ) : (
        <Stack>
          <EmailInput
            label="Courriel en copie par défaut :"
            hintText="Pour tous mes CRs et CEs envoyés"
            value={defaultEmails}
            onValueChange={(e) => setDefaultEmails(e)}
          />

          <Flex gap="16px" justifyContent="flex-end" width="100%" mt="24px">
            <Button
              iconId="ri-save-3-line"
              iconPosition="left"
              type="button"
              onClick={() => {
                saveEmailsMutation.mutate(defaultEmails);
              }}
              disabled={!canSave || saveEmailsMutation.isPending}
            >
              Enregistrer
            </Button>
          </Flex>
          {saveEmailsMutation.isSuccess ? <SuccessAlert /> : null}
        </Stack>
      )}
    </Flex>
  );
};

const Share = () => {
  const user = useUser()!;

  const coworkersQuery = useDbQuery(
    db.selectFrom("user").where("service_id", "=", user.service_id).where("id", "!=", user.id).selectAll(),
  );

  const delegationsQuery = useDbQuery(db.selectFrom("delegation").where("createdBy", "=", user.id).selectAll());

  const delegatedToMeQuery = useDbQuery(
    db
      .selectFrom("delegation")
      .where("delegatedTo", "=", user.id)
      .innerJoin("user", "delegation.createdBy", "user.id")
      .selectAll(["delegation"])
      .select(["user.name as createdByName"]),
  );

  const coworkers = coworkersQuery.data ?? [];
  const delegations = delegationsQuery.data ?? [];
  const delegatedToMe = delegatedToMeQuery.data ?? [];

  return (
    <Flex gap="0px" flexDirection="column" width="100%" maxWidth="690px">
      <Title anchor="share">3. Droit d'édition partagé</Title>
      {coworkers.length ? (
        <Box>
          <Box mb="16px">Ces personnes peuvent créer, modifier et supprimer vos CR : </Box>
          <ManageDelegations coworkers={coworkers} delegations={delegations} />
          {delegatedToMe.length ? (
            // @ts-ignore alert needs a title ?
            <Alert
              style={{
                marginTop: "16px",
              }}
              small={false}
              closable={false}
              severity="info"
              description={
                delegatedToMe.map((user) => user.createdByName).join(", ") +
                ` vous autorise${delegatedToMe.length > 1 ? "nt" : ""} à créer, modifier et supprimer ${delegatedToMe.length > 1 ? "leurs" : "ses"} CRs.`
              }
            />
          ) : null}
        </Box>
      ) : (
        // @ts-ignore alert needs a title ?
        <Alert
          small={false}
          severity="info"
          description={
            "Aucun autre utilisateur de votre UDAP n'est enregistré sur Patrinotes. Vous ne pouvez donc pas autoriser d'autres personnes à créer, modifier et supprimer vos CR."
          }
        />
      )}
    </Flex>
  );
};

export const BreadcrumbNav = ({ label }: { label: string }) => {
  return (
    <>
      <Box component="nav" width="100%" mt="32px" mb={{ xs: "0", lg: "32px" }} px={{ xs: "16px", lg: "8px" }}>
        <ol className="fr-breadcrumb__list">
          <li>
            <a href="/" className="fr-breadcrumb__link">
              Accueil
            </a>
          </li>
          <li>
            <a className="fr-breadcrumb__link" aria-current="page">
              {label}
            </a>
          </li>
        </ol>
      </Box>

      {/* <Accordion className={css({ hideFrom: "lg", mx: "16px" })} label="Sommaire">
        <styled.nav mb="0 !important" pl="calc(2rem + 8px)">
          <ol className="fr-breadcrumb__list">
            <li>
              <a href="/" className="fr-breadcrumb__link">
                Accueil
              </a>
            </li>
            <li>
              <a className="fr-breadcrumb__link" aria-current="page">
                {label}
              </a>
            </li>
          </ol>
        </styled.nav>
      </Accordion> */}
    </>
  );
};

const ManageDelegations = ({ coworkers, delegations }: { coworkers: User[]; delegations: Delegation[] }) => {
  const user = useUser()!;

  const createMutation = useMutation({
    mutationFn: async (delegation: Omit<Delegation, "id">) => {
      const existing = await db
        .selectFrom("delegation")
        .where("createdBy", "=", delegation.createdBy)
        .where("delegatedTo", "=", delegation.delegatedTo)
        .selectAll()
        .executeTakeFirst();

      if (existing) return;

      await db
        .insertInto("delegation")
        .values({ ...delegation, id: v7() })
        .execute();
    },
  });
  const removeMutation = useMutation({
    mutationFn: (delegation: Delegation) => db.deleteFrom("delegation").where("id", "=", delegation.id).execute(),
  });

  return (
    <Flex gap="8px" flexWrap="wrap" maxWidth="690px">
      {coworkers.map((coworker) => {
        const delegation = delegations.find((del) => del.delegatedTo === coworker.id);
        return (
          <Chip
            style={{
              whiteSpace: "nowrap",
            }}
            key={coworker.id}
            onCheckChange={(e) =>
              e
                ? createMutation.mutate({ createdBy: user.id, delegatedTo: coworker.id })
                : removeMutation.mutate(delegation!)
            }
            isChecked={!!delegation}
          >
            {coworker.name!}
          </Chip>
        );
      })}
    </Flex>
  );
};

type ConstatValidationForm = {
  validationEnabled: boolean;
  validationEmail: string;
  validationNom: string;
  validationPrenom: string;
};

const ConstatValidation = () => {
  const user = useUser()!;
  const { userSettings, isLoading, existing } = useUserSettings();

  const form = useForm<ConstatValidationForm>({
    values: {
      validationEnabled: !!userSettings?.validation_enabled,
      validationEmail: userSettings?.validation_email ?? "",
      validationNom: userSettings?.validation_nom ?? "",
      validationPrenom: userSettings?.validation_prenom ?? "",
    },
  });

  const validationEnabled = useWatch({ control: form.control, name: "validationEnabled" });

  const saveMutation = useMutation({
    mutationFn: async (data: ConstatValidationForm) => {
      const doesExist =
        existing ||
        !!(await db
          .selectFrom("user_settings")
          .where("user_id", "=", user.id)
          .where("service_id", "=", user.service_id)
          .selectAll()
          .executeTakeFirst());

      const values = {
        validation_enabled: data.validationEnabled ? 1 : 0,
        validation_email: data.validationEnabled ? data.validationEmail : null,
        validation_nom: data.validationEnabled ? data.validationNom : null,
        validation_prenom: data.validationEnabled ? data.validationPrenom : null,
      };

      if (doesExist) {
        return db
          .updateTable("user_settings")
          .set(values)
          .where("user_id", "=", user.id)
          .where("service_id", "=", user.service_id)
          .execute();
      }

      return db
        .insertInto("user_settings")
        .values({ id: v4(), user_id: user.id, service_id: user.service_id, ...values })
        .execute();
    },
  });

  if (isLoading) return null;

  return (
    <Stack width="100%" maxWidth="690px">
      <Title anchor="validation">4. Validation de mes constats</Title>
      <ToggleSwitch
        label="Envoyer les constats sous couvert de validation"
        checked={validationEnabled}
        onChange={(checked) => form.setValue("validationEnabled", checked)}
        showCheckedHint={false}
      />
      {validationEnabled && (
        <Stack mt="16px">
          <Flex gap="8px" alignItems="center" mt="16px">
            <Box flex="1">
              <Input label="Nom" nativeInputProps={{ ...form.register("validationNom") }} />
            </Box>
            <Box flex="1">
              <Input label="Prénom" nativeInputProps={{ ...form.register("validationPrenom") }} />
            </Box>
          </Flex>
          <Input
            label="Courriel du validateur"
            state={form.formState.errors.validationEmail ? "error" : "default"}
            stateRelatedMessage={form.formState.errors.validationEmail?.message}
            nativeInputProps={{
              type: "email",
              ...form.register("validationEmail", {
                pattern: {
                  value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                  message: "Veuillez saisir une adresse courriel valide",
                },
              }),
            }}
            sx={{ mt: "16px" }}
          />
        </Stack>
      )}
      <Flex gap="16px" justifyContent="flex-end" width="100%" mt="16px">
        <SaveValidationButton form={form} saveMutation={saveMutation} defaultValues={userSettings as any} />
      </Flex>
      {saveMutation.isSuccess ? <SuccessAlert /> : null}
    </Stack>
  );
};

const SaveValidationButton = ({
  form,
  saveMutation,
  defaultValues,
}: {
  form: ReturnType<typeof useForm<ConstatValidationForm>>;
  saveMutation: UseMutationResult<any, unknown, ConstatValidationForm, unknown>;
  defaultValues: any;
}) => {
  const values = useWatch({ control: form.control });

  const canSave =
    !!defaultValues.validation_enabled != !!values.validationEnabled ||
    (defaultValues.validation_email || "") != (values.validationEmail || "") ||
    (defaultValues.validation_nom || "") != (values.validationNom || "") ||
    (defaultValues.validation_prenom || "") != (values.validationPrenom || "");

  return (
    <Button
      iconId="ri-save-3-line"
      iconPosition="left"
      type="button"
      onClick={form.handleSubmit((data) => saveMutation.mutate(data))}
      disabled={saveMutation.isPending || !canSave}
    >
      Enregistrer
    </Button>
  );
};

const DownloadCEs = () => {
  const [startDate, setStartDate] = useState(datePresets[0].startDate);
  const [endDate, setEndDate] = useState(datePresets[0].endDate);

  const user = useUser()!;

  const downloadMutation = useMutation({
    mutationFn: async (reports: { id: string; name: string }[]) => {
      if (!reports?.length) {
        return;
      }
      const zip = new JSZip();

      for (const report of reports) {
        // TODO: use local attachments since they are already downloaded
        const pdf = await api.get("/api/pdf/state-report", { query: { stateReportId: report.id } });
        zip.file(report.name, pdf as string, { base64: true });
      }

      const content = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(content);
      downloadFile(url, getCEZipFilename(startDate, endDate));
      URL.revokeObjectURL(url);
    },
  });

  const crs = useDbQuery(
    db
      .selectFrom("state_report")
      .where("created_by", "=", user.id)
      .where("service_id", "=", user.service_id)
      .where((eb) => eb.or([eb("attachment_id", "is not", null), eb("attachment_id", "is not", null)]))
      .where("disabled", "!=", 1)
      .where("created_at", ">=", startDate.toISOString())
      .where("created_at", "<=", endDate.toISOString())
      .selectAll(),
  );

  const reports = crs.data?.map((cr) => ({ id: cr.id, name: getStateReportMailName(cr) })) ?? [];

  return (
    <Flex gap="0px" flexDirection="column" width="100%" maxWidth="690px">
      <Title anchor="download-ce">5. Télécharger mes CE</Title>
      <DateRangePicker startDate={startDate} endDate={endDate} setStartDate={setStartDate} setEndDate={setEndDate} />
      <Box mb="16px">
        Pour une expérience optimale, nous vous invitons à <b>privilégier le mode Wi-Fi</b> pour le téléchargement de
        vos comptes-rendus dont le poids peut être important.
      </Box>
      <Box bgcolor={fr.colors.decisions.background.alt.blueFrance.default + " !important"} px="24px" pt="18px" pb="4px">
        {reports.length ? (
          <Download
            label={getCEZipFilename(startDate, endDate)}
            details={`ZIP - ${reports.length} constat${reports.length > 1 ? "s" : ""} d'état`}
            linkProps={{
              onClick: () => downloadMutation.mutate(reports),
              disabled: downloadMutation.isPending || reports.length === 0,
            }}
          />
        ) : (
          <Box pb="14px">Aucun CR disponible sur la période sélectionnée.</Box>
        )}
      </Box>
    </Flex>
  );
};

const DownloadCRs = () => {
  const [startDate, setStartDate] = useState(datePresets[0].startDate);
  const [endDate, setEndDate] = useState(datePresets[0].endDate);

  const user = useUser()!;

  const downloadMutation = useMutation({
    mutationFn: async (reports: { id: string; name: string }[]) => {
      if (!reports?.length) {
        return;
      }
      const zip = new JSZip();

      for (const report of reports) {
        // TODO: use local attachments since they are already downloaded
        const pdf = await api.get("/api/pdf/report", { query: { reportId: report.id } });
        zip.file(report.name, pdf as string, { base64: true });
      }

      const content = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(content);
      downloadFile(url, getZipFilename(startDate, endDate));
      URL.revokeObjectURL(url);
    },
  });

  const crs = useDbQuery(
    db
      .selectFrom("report")
      .where("createdBy", "=", user.id)
      .where("service_id", "=", user.service_id)
      .where((eb) => eb.or([eb("pdf", "is not", null), eb("attachment_id", "is not", null)]))
      .where("disabled", "!=", 1)
      .where("createdAt", ">=", startDate.toISOString())
      .where("createdAt", "<=", endDate.toISOString())
      .selectAll(),
  );

  const reports = crs.data?.map((cr) => ({ id: cr.id, name: getPDFInMailName(cr) })) ?? [];

  return (
    <Flex gap="0px" flexDirection="column" width="100%" maxWidth="690px">
      <Title anchor="download-cr">6. Télécharger mes CR</Title>
      <DateRangePicker startDate={startDate} endDate={endDate} setStartDate={setStartDate} setEndDate={setEndDate} />
      <Box mb="16px">
        Pour une expérience optimale, nous vous invitons à <b>privilégier le mode Wi-Fi</b> pour le téléchargement de
        vos comptes-rendus dont le poids peut être important.
      </Box>
      <Box bgcolor={fr.colors.decisions.background.alt.blueFrance.default + " !important"} px="24px" pt="18px" pb="4px">
        {reports.length ? (
          <Download
            label={getZipFilename(startDate, endDate)}
            details={`ZIP - ${reports.length} compte${reports.length > 1 ? "s" : ""} rendu${reports.length > 1 ? "s" : ""}`}
            linkProps={{
              onClick: () => downloadMutation.mutate(reports),
              disabled: downloadMutation.isPending || reports.length === 0,
            }}
          />
        ) : (
          <Box pb="14px">Aucun CR disponible sur la période sélectionnée.</Box>
        )}
      </Box>
    </Flex>
  );
};

const ChangeService = () => {
  const user = useUser()!;
  const service = user.service;

  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(null);

  const servicesQuery = useQuery({
    queryKey: ["services", service.id],
    queryFn: async () => {
      const response = await api.get("/api/services");
      const filteredResponse = response.filter((u) => u.id !== service.id);
      if (filteredResponse.length === 1) {
        setSelectedServiceId(filteredResponse[0].id);
      }
      return filteredResponse;
    },
  });
  const setService = useSetService();

  const changeServiceMutation = useMutation({
    mutationFn: async (service_id: string) => {
      const service = servicesQuery.data?.find((u) => u.id === service_id);
      if (!service) return;
      await api.post("/api/change-service", {
        body: { service_id },
      });

      setService(service);
    },
  });

  const { css } = useStyles();

  return (
    <Flex gap="0px" flexDirection="column" width="100%" maxWidth="690px">
      <Title anchor="change-service">7. Changer de service</Title>
      {/* @ts-ignore */}
      <Alert
        style={{
          marginTop: "16px",
          marginBottom: "16px",
        }}
        small={false}
        closable={false}
        severity="warning"
        description={
          <p>
            À noter : si vous changez de service, vous n’aurez plus accès à vos CR actuels et vos paramètres seront ceux
            ceux de votre nouvelle équipe. Cette action reste néanmoins réversible, vous pourrez changer à nouveau de
            service et retrouver vos CR.
            <br />
            <br />
            N’oubliez pas d’enregistrer pour mettre à jour vos paramètres.
          </p>
        }
      />

      <Flex gap={{ xs: 0, lg: "16px" }} flexDirection={{ xs: "column", lg: "row" }} width="100%">
        <Input
          classes={{
            nativeInputOrTextArea: css({ pr: "32px" }),
          }}
          label="Mon service"
          disabled
          nativeInputProps={{ value: service.name! }}
        />
        <Select
          label="Nouveau service"
          nativeSelectProps={{
            onChange: (e) => {
              setSelectedServiceId(e.target.value);
            },
            value: selectedServiceId ?? undefined,
          }}
        >
          <option value="" disabled hidden>
            Sélectionnez un service
          </option>
          {servicesQuery.data?.map((service) => (
            <option key={service.id} value={service.id}>
              {service.name}
            </option>
          ))}
        </Select>
      </Flex>

      <Flex justifyContent="flex-end" width="100%" mt="24px">
        <Button
          iconId="ri-save-3-line"
          iconPosition="left"
          disabled={!selectedServiceId}
          type="button"
          onClick={() => {
            if (!selectedServiceId) return;

            changeServiceMutation.mutate(selectedServiceId!);
          }}
        >
          Enregistrer
        </Button>
      </Flex>
      {changeServiceMutation.isSuccess ? <SuccessAlert /> : null}
    </Flex>
  );
};

/*
 */

const getZipFilename = (startDate: Date, endDate: Date) => {
  const formatDate = (date: Date) => format(date, "ddMMyy");

  const start = formatDate(startDate);
  const end = formatDate(endDate);

  return `mes-CR-${start}-${end}.zip`;
};

const getCEZipFilename = (startDate: Date, endDate: Date) => {
  const formatDate = (date: Date) => format(date, "ddMMyy");

  const start = formatDate(startDate);
  const end = formatDate(endDate);

  return `mes-CE-${start}-${end}.zip`;
};

const Title = ({
  children,
  anchor,
  component = "h2",
}: {
  children: React.ReactNode;
  anchor?: string;
  component?: "h2" | "h3";
}) => {
  return (
    <Typography variant="h3" component={component} id={anchor} mb="24px" fontSize="26px">
      {children}
    </Typography>
  );
};

export const GoHomeButton = () => {
  const navigate = useNavigate();
  const goBack = () => {
    navigate({ to: "/", search: { document: "compte-rendus" } as any });
  };

  return (
    <Box
      component="a"
      href={""}
      onClick={(e) => {
        e.preventDefault();
        goBack();
      }}
      sx={{
        "::before": {
          width: "16px !important",
          mr: "4px",
        },
        px: { lg: "16px", xs: 0 },
      }}
      whiteSpace="nowrap"
    >
      <Typography component="span" fontSize="12px" sx={{ textDecoration: "underline" }}>
        Retour à l'accueil
      </Typography>
    </Box>
  );
};

/** Même apparence que les titres de section de « Mon compte », mais en niveau h3 (ex. : sections de la modale Aide). */
export const TitleH3 = (props: { children: React.ReactNode; anchor?: string }) => <Title {...props} component="h3" />;

export const Route = createFileRoute("/compte")({
  component: () => (
    <EnsureUser>
      <AccountPage />
    </EnsureUser>
  ),
});

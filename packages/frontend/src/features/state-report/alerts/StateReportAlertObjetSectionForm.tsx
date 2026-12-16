import { FullWidthButton } from "#components/FullWidthButton.tsx";
import { Alert, Center, Select } from "#components/MUIDsfr.tsx";
import { Spinner } from "#components/Spinner.tsx";
import { Divider } from "#components/ui/Divider.tsx";
import { Flex } from "#components/ui/Flex.tsx";
import { RadioButtons } from "@codegouvfr/react-dsfr/RadioButtons";
import { Box, Stack, Typography } from "@mui/material";
import { useMutation, useQuery } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { Fragment, useState } from "react";
import { useWatch } from "react-hook-form";
import { PopObjet, StateReportAlert } from "../../../db/AppSchema";
import { db } from "../../../db/db";
import { Awaitable, uppercaseFirstLetterIf } from "../../../utils";
import { MenuTitle, ModalBackButton } from "../../menu/MenuTitle";
import { useIsStateReportDisabled, useStateReportFormContext } from "../utils";
import { SectionCommentaires, SectionPhotos, ShouldSendToggle, ShowInReportToggle } from "./SectionCommentaires";
import { AlertErrors, checkAlertErrors } from "./StateReportAlert.utils";
import { StateReportAlertsEmailInput } from "./StateReportAlertsEmailInput";
import { AlertSectionFieldArray, AlertSectionName, AlertSectionsForm } from "./StateReportAlertsMenu";
import { stateReportMenuTitleId, useIsEditingAlertEmail } from "../side-menu/StateReportSideMenu.store";
import { AlertWithAttachments } from "@patrinotes/pdf/utils";

const routeApi = getRouteApi("/constat/$constatId");

export const StateReportAlertObjetSectionForm = ({
  title,
  onClose,
  onBack,
  onSave,
  alerts,
  form,
  appendAlert,
  errors,
}: {
  title: string;
  onClose: () => void;
  onBack: (data?: AlertWithAttachments[]) => void;
  onSave: () => Awaitable<void>;
  alerts: { alert: AlertWithAttachments; name: AlertSectionName }[];
  form: AlertSectionsForm;
  appendAlert: () => Promise<void>;
  errors: AlertErrors | null;
}) => {
  const isFormDisabled = useIsStateReportDisabled();
  const stateReportForm = useStateReportFormContext();

  const referencePop = useWatch({ control: stateReportForm.control, name: "reference_pop" });

  const objetsQuery = useQuery({
    queryKey: ["stateReportAlerts", "objets", referencePop],
    enabled: !!referencePop,
    queryFn: async () => {
      const objets = await db
        .selectFrom("pop_objets")
        .select(["titre_editorial", "reference"])
        .where("reference_a_une_notice_merimee_mh", "like", "%" + referencePop?.trim() + "%")
        .execute();
      return objets;
    },
    refetchOnWindowFocus: false,
  });

  const [isEditingEmail, setIsEditingEmail] = useIsEditingAlertEmail();

  if (!alerts || alerts.length === 0) {
    return (
      <Center>
        <Spinner />
      </Center>
    );
  }

  const { mandatory_emails, additional_emails } = alerts[0].alert;

  if (!objetsQuery.isLoading && objetsQuery.data?.length === 0) {
    return (
      <Stack>
        <MenuTitle onClose={onClose} hideDivider leftButton={<ModalBackButton onClick={onBack} />}>
          {null}
        </MenuTitle>
        <Typography component="h2" id={stateReportMenuTitleId} className="fr-sr-only">
          Alerte : {title}
        </Typography>
        <Center width="100%">
          <Alert
            sx={{ width: "100%" }}
            title={""}
            severity="info"
            description="Aucun objet ou mobilier trouvé pour ce constat d’état."
          />
        </Center>
      </Stack>
    );
  }

  return (
    <Stack>
      <MenuTitle onClose={onClose} hideDivider leftButton={<ModalBackButton onClick={onBack} />}>
        {null}
      </MenuTitle>

      {objetsQuery.isLoading ? (
        <Center mt="180px">
          <Spinner />
        </Center>
      ) : (
        <>
          <Typography component="h2" id={stateReportMenuTitleId} color="inherit" fontSize="16px" fontWeight="bold">
            Alerte : {title}
          </Typography>

          <Alert
            severity="info"
            sx={{ mt: "24px", mb: "24px" }}
            description="Un constat d'état séparé peut être réalisé pour un objet classé ou inscrit."
            small
          ></Alert>

          <Stack>
            {alerts.map(({ alert, name }, index) => (
              <Fragment key={alert.id}>
                <AlertObjetForm form={form} name={name} objets={objetsQuery.data ?? []} index={index} />
                {index < alerts.length - 1 && <Divider my="24px" />}
              </Fragment>
            ))}

            <Divider my="24px" />
            <Stack gap="24px" mb="16px">
              <ShowInReportToggle form={form} names={alerts.map((alert) => alert.name)} />
              <ShouldSendToggle form={form} names={alerts.map((alert) => alert.name)} />
            </Stack>
            <StateReportAlertsEmailInput
              form={form}
              names={alerts.map((alert) => alert.name)}
              mandatory_emails={mandatory_emails}
              additional_emails={additional_emails}
              isEditingEmail={isEditingEmail}
              setIsEditingEmail={setIsEditingEmail}
              errors={errors}
            />

            <Flex gap="8px" mb="16px">
              <FullWidthButton
                type="button"
                iconId="ri-add-line"
                onClick={() => appendAlert()}
                disabled={isFormDisabled}
                style={{ marginTop: "16px", display: "flex", alignItems: "center", justifyContent: "center" }}
                priority="secondary"
              >
                Ajouter objet ou mobilier
              </FullWidthButton>

              <FullWidthButton
                type="button"
                onClick={() => onSave()}
                disabled={isFormDisabled}
                style={{ marginTop: "16px" }}
              >
                Valider
              </FullWidthButton>
            </Flex>
          </Stack>
        </>
      )}
    </Stack>
  );
};

const AlertObjetForm = ({
  form,
  name,
  objets,
  index,
}: {
  form: AlertSectionsForm;
  name: AlertSectionName;
  objets: Pick<PopObjet, "titre_editorial" | "reference">[];
  index?: number;
}) => {
  const constatId = routeApi.useParams().constatId;

  const alertId = useWatch({ control: form.control, name: `${name}.id` });
  const isFormDisabled = useIsStateReportDisabled();

  return (
    <Stack>
      <ObjetSelect form={form} name={name} objets={objets} index={index} />
      <ProblemeRadioButtons form={form} name={name} />

      <SectionCommentaires form={form} name={name} />
      <SectionPhotos alertId={alertId} constatId={constatId} isDisabled={isFormDisabled} />
    </Stack>
  );
};

const ObjetSelect = ({
  form,
  name,
  objets,
  index,
}: {
  form: AlertSectionsForm;
  name: AlertSectionName;
  objets: Pick<PopObjet, "titre_editorial" | "reference">[];
  index?: number;
}) => {
  const isFormDisabled = useIsStateReportDisabled();

  return (
    <Select
      sx={{
        option: { textOverflow: "clip" },
      }}
      label={<b>Objet ou mobilier concerné ({index! + 1})</b>}
      disabled={isFormDisabled}
      nativeSelectProps={{
        ...form.register(`${name}.objet_ou_mobilier`),
        onChange: (e) => {
          form.setValue(`${name}.objet_ou_mobilier`, e.target.value);
          const selectedObj = objets.find((obj) => obj.reference === e.target.value);
          form.setValue(
            `${name}.objet_ou_mobilier_name`,
            selectedObj ? uppercaseFirstLetterIf(selectedObj.titre_editorial!, true) : "",
          );
        },
      }}
    >
      <option value="" disabled>
        Sélectionner une option
      </option>
      {objets.map((obj) => (
        <option key={obj.reference} value={obj.reference!}>
          {uppercaseFirstLetterIf(obj.titre_editorial!, true)} ({obj.reference})
        </option>
      ))}
    </Select>
  );
};

const ProblemeRadioButtons = ({ form, name }: { form: AlertSectionsForm; name: AlertSectionName }) => {
  const isFormDisabled = useIsStateReportDisabled();

  const value = useWatch({ control: form.control, name: `${name}.probleme` });

  const handleChange = (newValue: string) => {
    form.setValue(`${name}.probleme`, newValue);
  };

  const options = ["Objet absent", "Dégradation importante"].map((label) => ({
    label,
    nativeInputProps: {
      checked: value === label,
      onChange: () => handleChange(label),
    },
  }));

  return (
    <RadioButtons
      disabled={isFormDisabled}
      style={{ marginBottom: 0 }}
      legend="Problème à signaler"
      options={options}
    />
  );
};

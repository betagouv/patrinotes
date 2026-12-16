import { EmailInput } from "#components/EmailInput.tsx";
import { FullWidthButton } from "#components/FullWidthButton.tsx";
import { Button } from "#components/MUIDsfr.tsx";
import { Divider } from "#components/ui/Divider.tsx";
import { Flex } from "#components/ui/Flex.tsx";
import { fr } from "@codegouvfr/react-dsfr";
import { Box, Stack, Typography } from "@mui/material";
import { useMutation } from "@tanstack/react-query";
import { getRouteApi } from "@tanstack/react-router";
import { useState } from "react";
import { UseFormReturn } from "react-hook-form";
import { v7 } from "uuid";
import { StateReportAlert } from "../../../db/AppSchema";
import { db } from "../../../db/db";
import { MenuTitle, ModalBackButton } from "../../menu/MenuTitle";
import { useIsStateReportDisabled } from "../utils";
import { SectionCommentaires, SectionPhotos, ShouldSendToggle, ShowInReportToggle } from "./SectionCommentaires";
import { AlertErrors, checkAlertErrors } from "./StateReportAlert.utils";
import { AlertSectionName, AlertSectionsForm } from "./StateReportAlertsMenu";
import { LinkButton } from "#components/ui/LinkButton.tsx";
import { StateReportAlertsEmailInput } from "./StateReportAlertsEmailInput";
import { stateReportMenuTitleId, useAlertErrors, useIsEditingAlertEmail } from "../side-menu/StateReportSideMenu.store";
import { AlertWithAttachments } from "@patrinotes/pdf/utils";
import { Awaitable } from "../../../utils";

const routeApi = getRouteApi("/constat/$constatId");

export type StateReportAlertSection = {
  commentaires: string;
  show_in_report: boolean;
  mandatory_emails?: string;
  additional_emails?: string;
};

export type StateReportAlertSectionForm = UseFormReturn<StateReportAlertSection>;

export const StateReportAlertSectionForm = ({
  title,
  onClose,
  onBack,
  onSave,
  alert,
  name,
  form,
  errors,
}: {
  title: string;
  onClose: () => void;
  onBack: (data?: AlertWithAttachments[]) => void;
  onSave: () => Awaitable<void>;
  alert: AlertWithAttachments;

  name: AlertSectionName;
  form: AlertSectionsForm;
  errors: AlertErrors | null;
}) => {
  const constatId = routeApi.useParams().constatId;
  const isFormDisabled = useIsStateReportDisabled();

  const { mandatory_emails, additional_emails } = alert;

  const [isEditingEmail, setIsEditingEmail] = useIsEditingAlertEmail();

  return (
    <Stack>
      <MenuTitle onClose={onClose} hideDivider leftButton={<ModalBackButton onClick={onBack} />}>
        {null}
      </MenuTitle>

      <Typography
        component="h2"
        id={stateReportMenuTitleId}
        color="inherit"
        fontSize="16px"
        fontWeight="bold"
        mb="16px"
      >
        Alerte : {title}
      </Typography>

      <SectionCommentaires form={form} name={name} />
      <Box
        width="100%"
        sx={{
          button: {
            display: "flex",
            width: { xs: "100%", lg: "initial" },
            justifyContent: { xs: "center", lg: "initial" },
          },
        }}
      >
        <SectionPhotos alertId={alert?.id} constatId={constatId} isDisabled={isFormDisabled} />
      </Box>

      <Divider my="24px" />
      <Stack
        gap="24px"
        mb="16px"
        flexDirection={{ xs: "column", lg: "row" }}
        alignItems={{ xs: "stretch", lg: "center" }}
      >
        <Box flex="1">
          <ShowInReportToggle form={form} names={[name]} />
        </Box>
        <Box flex="1">
          <ShouldSendToggle form={form} names={[name]} />
        </Box>
      </Stack>
      <StateReportAlertsEmailInput
        form={form}
        names={[name]}
        mandatory_emails={mandatory_emails}
        additional_emails={additional_emails}
        isEditingEmail={isEditingEmail}
        setIsEditingEmail={setIsEditingEmail}
        errors={errors}
      />
      <FullWidthButton type="button" onClick={() => onSave()} disabled={isFormDisabled} style={{ marginTop: "24px" }}>
        Valider
      </FullWidthButton>
    </Stack>
  );
};

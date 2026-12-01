import { Button } from "#components/MUIDsfr.tsx";
import { Box, Drawer, Stack, Typography } from "@mui/material";
import { getRouteApi } from "@tanstack/react-router";
import { ReactNode, useState } from "react";
import { UseFormReturn, useWatch } from "react-hook-form";
import { useSpeechToTextV2 } from "../../audio-record/SpeechRecorder.hook";
import { DictationTextArea } from "../../audio-record/DictationTextArea";
import { MenuTitle } from "../../menu/MenuTitle";
import { useIsStateReportDisabled, useStateReportFormContext } from "../utils";
import { StateReportAlertsMenu } from "../alerts/StateReportAlertsMenu";
import { createStore } from "@xstate/store";
import { StateReportMenuStates, stateReportMenuTitleId, useSideMenu } from "./StateReportSideMenu.store";
import { ENV } from "../../../envVars";

// Must stay inside the state report FormProvider: the drawer contents use the form context
export const StateReportSideMenu = () => {
  const [sideMenu, setSideMenu] = useSideMenu();
  return <MenuModal menu={sideMenu} onClose={() => setSideMenu("closed")} />;
};

// No form dependency: only toggles the side menu store, so it can be rendered anywhere
export const StateReportAlertButton = () => {
  const [, setSideMenu] = useSideMenu();

  return (
    <Button
      priority="secondary"
      onClick={() => setSideMenu("alerts")}
      sx={{ width: { xs: "100%", lg: "254px" }, justifyContent: "center" }}
      iconId="ri-alarm-warning-fill"
    >
      Signaler une alerte...
    </Button>
  );
};

export const MenuModal = ({ menu, onClose }: { menu: StateReportMenuStates; onClose: () => void }) => {
  const Content = modalContents[menu] ?? null;
  const isModalOpen = menu !== "closed";

  return (
    <Drawer
      open={isModalOpen}
      onClose={onClose}
      anchor="right"
      PaperProps={{ role: "dialog", "aria-modal": true, "aria-labelledby": stateReportMenuTitleId } as any}
    >
      <Box
        zIndex="1300 !important"
        width={{ xs: "100vw", lg: "800px" }}
        px={{ xs: 0, lg: "64px" }}
        pt={{ xs: "16px", lg: 0 }}
      >
        <Content onClose={onClose} />
      </Box>
    </Drawer>
  );
};

export type StateReportAlertModalContentProps = {
  onClose: () => void;
};

const modalContents: Record<StateReportMenuStates, (props: StateReportAlertModalContentProps) => ReactNode> = {
  alerts: (props) => <StateReportAlertsMenu {...props} />,
  notes: (props) => <StateReportNotesMenu {...props} />,
  closed: () => null,
};

const StateReportNotesMenu = ({ onClose }: StateReportAlertModalContentProps) => {
  const form = useStateReportFormContext();
  const isFormDisabled = useIsStateReportDisabled();

  const value = useWatch({ control: form.control, name: "notes" });
  const setValue = (val: string) => form.setValue("notes", val);

  const { isRecording, transcript, toggle } = useSpeechToTextV2({
    onEnd: (text) => {
      setValue(form.getValues("notes") + " " + text);
    },
  });

  const isIdleProps = form.register("notes");
  const isListeningProps = {
    ...isIdleProps,
    value: value + " " + transcript,
    onChange: () => {},
  };
  const textAreaProps = isRecording ? isListeningProps : isIdleProps;

  return (
    <Stack px={{ xs: "16px", lg: 0 }}>
      <MenuTitle hideDivider onClose={onClose} titleAs="h2" titleId={stateReportMenuTitleId}>
        Notes
      </MenuTitle>
      {isFormDisabled ? (
        <Typography color="#161616" fontSize="16px">
          {value}
        </Typography>
      ) : (
        <>
          <Typography mb="24px">
            Ces notes n’apparaîtront pas dans le document envoyé pour le constat d’état.
          </Typography>
          <Stack
            flexWrap="wrap"
            flexDirection="row"
            sx={{
              ".fr-tile__content": { paddingBottom: "0 !important" },
            }}
          >
            <DictationTextArea
              sx={{ width: "100%", mb: "8px !important" }}
              label="Notes"
              hideLabel
              disabled={(isFormDisabled || isRecording) ?? false}
              isRecording={isRecording}
              onToggleRecording={toggle}
              isDictationDisabled={isFormDisabled}
              nativeTextAreaProps={{
                ...textAreaProps,
                rows: 10,
              }}
            />
            <Typography fontSize="12px">Sauvegarde automatique.</Typography>
          </Stack>
        </>
      )}
    </Stack>
  );
};

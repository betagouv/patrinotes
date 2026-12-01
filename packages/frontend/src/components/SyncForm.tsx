import { useMutation } from "@tanstack/react-query";
import { db } from "../db/db";
import { type UseFormReturn, useFormContext, useWatch } from "react-hook-form";
import useDebounce from "react-use/lib/useDebounce";
import { Banner } from "./Banner";
import { useLocation, useNavigate } from "@tanstack/react-router";
import { fr } from "@codegouvfr/react-dsfr";
import { useIntersectionObserver } from "../hooks/useIntersectionObserver";
import { Report, Service, StateReport } from "../db/AppSchema";
import { useAppStatus } from "../hooks/useAppStatus";
import { Box, BoxProps, styled, Typography } from "@mui/material";
import { Flex } from "./ui/Flex";
import { Button, Center, Input } from "./MUIDsfr";
import { useEffect, useRef } from "react";
import { BackHomeButton } from "./BackHomeButton";

export const useSyncForm = <T extends Report | StateReport | Service>({
  form,
  baseObject,
  disabled,
  syncObject,
}: {
  form: UseFormReturn<T>;
  baseObject: T;
  disabled?: boolean;
  syncObject: (id: string, diff: Partial<Report | StateReport>) => Promise<void>;
}) => {
  const newObject = useWatch({ control: form.control });
  const diff = disabled ? {} : getDiff(newObject, baseObject);

  // Sync when unmounting so no data is lost
  useEffect(() => {
    return () => {
      syncMutation.mutate();
    };
  }, []);

  const syncMutation = useMutation({
    mutationFn: async () => {
      if (Object.keys(diff).length === 0) return;
      await syncObject(baseObject.id, diff);
    },
  });

  const [, cancelSync] = useDebounce(() => syncMutation.mutate(), 500, [diff]);

  return { newObject, syncMutation, cancelSync };
};

export function SyncFormBanner({ newObject }: { newObject: Partial<Report> }) {
  const form = useFormContext<Report>();
  const navigate = useNavigate();
  const goBack = () => navigate({ to: "/", search: { document: "compte-rendus" } });

  const { ref, isIntersecting } = useIntersectionObserver({
    threshold: 0.999999,
    initialIsIntersecting: true,
  });

  const isCollapsed = !isIntersecting;
  // const styles = syncFormBanner({ isCollapsed });

  const status = useAppStatus();

  return (
    <>
      <Banner
        status={status}
        display="flex"
        flexDirection="row"
        justifyContent="center"
        alignItems="center"
        width="100%"
      >
        <Center width="calc((100% - 800px) / 2)">
          <BackHomeButton
            display={{
              xs: "none",
              lg: "unset",
            }}
          />
          {/* <Typography
            className={"ri-arrow-left-line"}
            component="a"
            href={""}
            onClick={(e) => {
              e.preventDefault();

              goBack();
            }}
            display={{ xs: "none", lg: "inline-flex" }}
            flex={isCollapsed ? "1 0 auto" : undefined}
            fontSize="16px"
            {...{
              "::before": {
                width: "16px !important",
                height: "16px !important",
                mb: "4px !important",
                mr: "4px",
              },
            }}
          >
            Retour
          </Typography> */}
        </Center>
        <Flex
          {...{
            display: "flex",
            zIndex: 3,
            flexDirection: "column",
            justifyContent: "space-between",
            width: { xs: "100%", lg: "800px" },
            pt: { xs: 0, lg: "56px" },
            pb: { xs: "20px", lg: "76px" },
            px: "15px",
          }}
        >
          <Flex
            justifyContent="flex-start"
            alignItems="center"
            width="100%"
            maxWidth={{ xs: "100%", lg: "800px" }}
            height="100%"
          >
            {!isCollapsed ? (
              <Box display={{ xs: "block", lg: "none" }}>
                {/* @ts-ignore dsfr buttons props must have children */}
                <Button
                  title="Retour à l'accueil"
                  // className={styles.back}
                  sx={{
                    ":hover": { bgColor: "blue" },
                    "::before": {
                      width: "24px !important",
                    },
                    bgcolor: "transparent !important",
                    ml: "-10px",
                    color: "black",
                  }}
                  priority="tertiary no outline"
                  iconId="ri-arrow-left-line"
                  onClick={() => goBack()}
                  size="large"
                />
              </Box>
            ) : null}
            {/* titre de la page, même style que celui du constat d'état (constat.$constatId.tsx) */}
            <Typography fontSize="20px !important" fontWeight="normal" component="h1" mb="0 !important">
              Compte-rendu
            </Typography>
          </Flex>
          <Input
            // className={styles.input}
            {...{
              width: { xs: "100%", lg: "100%" },
              mb: "1em",
            }}
            sx={{
              "& input:not(disabled)": {
                bgcolor: "white",
              },
              "& input:disabled": {
                bgcolor: fr.colors.decisions.background.contrast.grey.default,
              },
            }}
            label="Titre compte-rendu :"
            nativeInputProps={{ ...form.register("title") }}
          />
        </Flex>
        {/* <div></div> */}
        <Box width="calc((100% - 800px) / 2)"></Box>
      </Banner>
      <Banner ref={ref} status={status} zIndex="3" position="sticky" top="-1px">
        <Flex
          // className={styles.collapsed}
          /**
           * justifyContent: "space-between",
          alignItems: "center",
          h: { xs: "56px", lg: "unset" }
           */
          {...{
            display: "flex",
            zIndex: 5,
            flexDirection: "row",
            justifyContent: isCollapsed ? "space-between" : "flex-end",
            alignItems: isCollapsed ? "center" : undefined,
            height: { xs: isCollapsed ? "56px" : "unset", lg: "unset" },
            width: "100%",
            px: "15px",
          }}
        >
          {isCollapsed ? (
            <>
              {/* @ts-ignore dsfr buttons props must have children */}
              <Button
                {...{
                  ml: "-10px",
                  color: "black",
                  _hover: { bgColor: "transparent" },
                  "::before": {
                    width: "24px !important",
                  },
                }}
                title="Retour à l'accueil"
                priority="tertiary no outline"
                iconId="ri-arrow-left-line"
                onClick={() => goBack()}
                size="large"
              />
              <Box textOverflow="ellipsis" overflow="hidden" whiteSpace="nowrap">
                {newObject.title}
              </Box>
            </>
          ) : null}
        </Flex>
      </Banner>
    </>
  );
}

export const Status = ({
  isCollapsed,
  status: baseStatus,
  ...props
}: { isCollapsed?: boolean; status?: SyncFormStatus } & BoxProps) => {
  const status = baseStatus ?? useAppStatus();

  return (
    <Box
      bgcolor={messagesColor[status]}
      display="flex"
      borderRadius="4px"
      height="20px"
      px="6px"
      color="black"
      textTransform="uppercase"
      fontWeight="500"
      {...{
        /**
         * display: "flex",
          alignSelf: "initial",
          mb: "0",
         */
        alignSelf: isCollapsed ? "initial" : "flex-end",
        mb: isCollapsed ? "0" : "16px",
        fontSize: "10px",
      }}
      {...props}
    >
      <Typography
        className={fr.cx("fr-icon-wifi-line")}
        aria-hidden={true}
        height="24px"
        {...{
          "::before": {
            width: "16px !important",
            height: "16px !important",
            verticalAlign: "middle",
          },
        }}
        mr="6px"
      />
      {messages[status]}
    </Box>
  );
};

const messages: Record<SyncFormStatus, string> = {
  offline: "Hors ligne",
  pending: "En attente",
  saved: "Connecté(e)",
  saving: "Sauvegarde",
};

const messagesColor: Record<SyncFormStatus, string> = {
  offline: "red-offline",
  pending: "yellow-waiting",
  saved: "background-open-blue-france",
  saving: "background-open-blue-france",
};

export type SyncFormStatus = "offline" | "pending" | "saved" | "saving";

export async function syncObject(id: string, diff: Record<string, any>) {
  console.log("saving", id, diff);

  await db.updateTable("report").where("id", "=", id).set(diff).execute();
}

function isPrimitive(value: any) {
  return value !== Object(value) || value instanceof Date;
}

export function getDiff(a: Record<string, any>, b: Record<string, any>) {
  const diff = Object.entries(a).reduce((acc, [key, value]) => {
    const oldValue = b[key];
    if (!isPrimitive(oldValue) || !isPrimitive(value)) return acc;

    const areDatesAndEqual =
      oldValue instanceof Date && value instanceof Date && oldValue.getTime() === value.getTime();

    if (oldValue !== value && !areDatesAndEqual) {
      acc[key] = value;
    }

    return acc;
  }, {} as any);

  return diff;
}

import { getStateReportTitle } from "@patrinotes/pdf/utils";
import { Box, Popover, Typography } from "@mui/material";
import { ReportWithUser, StateReportWithUser } from "../report/ReportList";
import { fr } from "@codegouvfr/react-dsfr";
import { useState, useRef } from "react";
import { useStyles } from "tss-react";
import { uppercaseFirstLetterIf } from "../../utils";
import { Link } from "@tanstack/react-router";
import Button, { ButtonProps } from "@codegouvfr/react-dsfr/Button";
import { ReportActions } from "../report/ReportActions";
import Badge from "@codegouvfr/react-dsfr/Badge";
import { Flex } from "#components/ui/Flex.tsx";
import { Divider } from "#components/ui/Divider.tsx";
import { StateReportActions } from "./StateReportActions";
import { MobileModalActions } from "#components/MobileModalActions.tsx";
import { useRapportMembers } from "../up/rapportGroupe";
import { CardText, enlargedLinkClassName } from "../report/ReportListItem";
import { useIsDesktop } from "../../hooks/useIsDesktop";

export const getStateReportStatus = (report: StateReportWithUser) => {
  const isDraft = !report.attachment_id;
  const status = (report.validation_status as "pending" | "accepted" | "declined") || (isDraft ? "draft" : "published");
  return status as "draft" | "pending" | "accepted" | "declined" | "published";
};

export const StateReportListItem = ({ report, isLast }: { report: StateReportWithUser; isLast?: boolean }) => {
  const { css } = useStyles();

  const title = getStateReportTitle(report) || null;
  const whereText = report.commune ? `à ${report.commune}` : null;
  const byText = report.redacted_by ? `par ${report.redacted_by}` : null;

  const status = getStateReportStatus(report);

  const to = status === "draft" ? "/constat/$constatId" : "/constat/$constatId/pdf";

  const displayTitle = title ?? "Sans titre";

  return (
    <Flex component="li" className="report-list-item" position="relative" flexDirection="column" width="100%">
      {/* Carte « lien étendu » : le lien porte le titre, son ::after couvre toute la carte. */}
      <Box
        position="relative"
        display="flex"
        flexDirection="column"
        mr="52px"
        color={fr.colors.decisions.text.actionHigh.blueFrance.default}
        fontSize="16px"
      >
        <Flex>
          <Typography textOverflow="ellipsis" fontWeight="bold" overflow="hidden" whiteSpace="nowrap">
            <Link
              className={enlargedLinkClassName(css)}
              to={to}
              params={{ constatId: report.id }}
              search={{ step: report.reference_pop ? "constat-general" : "informations", mode: "view" }}
            >
              <span className="fr-sr-only">Constat d'état : </span>
              {displayTitle}
            </Link>
          </Typography>
        </Flex>
        <CardText display="flex">
          <Typography mr="6px" component="span" fontWeight="bold">
            Constat d'état
          </Typography>
          commencé le
          {report.created_at ? (
            <Typography component="span" ml={"5px"}>
              {new Date(report.created_at).toLocaleDateString()}
            </Typography>
          ) : null}
        </CardText>
        {whereText ? <CardText>{whereText}</CardText> : null}
        {byText ? <CardText>{byText}</CardText> : null}
        <Flex mt="8px" mb={whereText ? "0" : "24px"} gap="8px" flexWrap="wrap" alignItems="center">
          <ReportBadge status={status} />
          {report.rapport_id ? <RapportGroupeBadge rapportId={report.rapport_id} isDraft={status === "draft"} /> : null}
        </Flex>
      </Box>
      <Box position="absolute" top="10px" right="10px">
        <MenuPopoverTrigger report={report} title={displayTitle} />
      </Box>
      {isLast ? null : <Divider mt="16px" mb="8px" />}
    </Flex>
  );
};

const MenuPopoverTrigger = ({
  report,
  title,
  ...props
}: {
  report: StateReportWithUser;
  title: string;
  onClick?: () => void;
}) => {
  const { css } = useStyles();
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const isDesktop = useIsDesktop();

  const onClick = (e: React.MouseEvent<HTMLButtonElement, MouseEvent>) => {
    setAnchorEl(e.currentTarget);
  };

  const onClose = () => {
    setAnchorEl(null);
  };

  const isOpen = Boolean(anchorEl);
  const popoverId = `${report.id}-actions`;
  const mobileId = `${report.id}-actions-mobile`;
  const label = `Actions pour le constat d'état « ${title} »`;

  return (
    <>
      <Button
        className={css({
          borderRadius: "50%",
          width: "32px",
          minWidth: "32px",
          maxWidth: "32px",
          height: "32px",
          minHeight: "32px",
          maxHeight: "32px",
          backgroundColor: "#ECECFE",
          boxShadow: "none",
        })}
        aria-label={label}
        aria-expanded={isOpen}
        aria-controls={isOpen ? (isDesktop ? popoverId : mobileId) : undefined}
        onClick={onClick}
        iconId="ri-more-fill"
        title={label}
        size="small"
        priority="secondary"
        type="button"
        {...props}
      />
      <Popover
        id={popoverId}
        open={isOpen}
        sx={{
          display: { xs: "none", lg: "block" },
        }}
        anchorEl={anchorEl}
        onClose={onClose}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
      >
        <StateReportActions report={report} />
      </Popover>
      {isOpen ? (
        <MobileModalActions id={mobileId} label={label} onClose={onClose}>
          <StateReportActions report={report} />
        </MobileModalActions>
      ) : null}
    </>
  );
};

type ReportStatus = "draft" | "pending" | "accepted" | "declined" | "published";
const ReportBadge = ({ status }: { status: ReportStatus }) => {
  const labels: Record<ReportStatus, string> = {
    draft: "Brouillon",
    pending: "En attente de validation",
    accepted: "Envoyé",
    declined: "Refusé",
    published: "Envoyé",
  };

  const severities: Record<ReportStatus, "info" | "success" | "error"> = {
    draft: "info",
    pending: "info",
    accepted: "success",
    declined: "info",
    published: "success",
  };

  return (
    <Badge
      severity={severities[status]}
      noIcon
      small
      style={{
        backgroundColor: colors[status][1],
        color: colors[status][0],
      }}
    >
      <Typography
        component="span"
        aria-hidden="true"
        className={icons[status]}
        sx={{
          "::before": {
            width: "12px !important",
            height: "12px !important",
            verticalAlign: "middle !important",
            mb: "4px",
          },
        }}
      />
      <Typography component="span" ml="4px" fontSize="12px" fontWeight="bold">
        {labels[status]}
      </Typography>
    </Badge>
  );
};

const icons: Record<ReportStatus, string> = {
  draft: "ri-timer-fill",
  pending: "ri-time-line",
  accepted: "ri-send-plane-fill",
  declined: "ri-close-line",
  published: "ri-send-plane-fill",
};

const colors: Record<ReportStatus, [string, string]> = {
  draft: ["#716043", "#FEECC2"] as const,
  pending: ["#695240", "#FFE9E6"] as const,
  accepted: ["#18753C", "#D1F1D9"] as const,
  declined: ["#B00020", "#FFCDD2"] as const,
  published: ["#18753C", "#D1F1D9"] as const,
};

/** Rapport groupé (MH complexe): the constats of several UP sent together. */
const RapportGroupeBadge = ({ rapportId, isDraft }: { rapportId: string; isDraft: boolean }) => {
  const members = useRapportMembers(rapportId);
  if (members.length <= 1) return null;
  return (
    <Typography
      component="span"
      fontSize="12px"
      color={fr.colors.decisions.text.mention.grey.default}
      className="ri-stack-line"
      sx={{ "::before": { width: "12px !important", height: "12px !important", mr: "4px", verticalAlign: "middle" } }}
    >
      Rapport groupé : {members.length} constats{isDraft ? ", envoyés ensemble" : ""}
    </Typography>
  );
};

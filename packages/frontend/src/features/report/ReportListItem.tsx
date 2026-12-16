import { Box, BoxProps, Popover, Typography } from "@mui/material";
import { ReportWithUser } from "./ReportList";
import { fr } from "@codegouvfr/react-dsfr";
import { useState, useRef } from "react";
import { useStyles } from "tss-react";
import { uppercaseFirstLetterIf } from "../../utils";
import { Link } from "@tanstack/react-router";
import Button, { ButtonProps } from "@codegouvfr/react-dsfr/Button";
import { useIsDesktop } from "../../hooks/useIsDesktop";
import { MobileModalActions } from "#components/MobileModalActions.tsx";
import { ReportActions } from "./ReportActions";
import Badge from "@codegouvfr/react-dsfr/Badge";
import { Flex } from "#components/ui/Flex.tsx";
import { Divider } from "#components/ui/Divider.tsx";

export const ReportListItem = ({
  report,
  isLast,
  onClick,
}: {
  report: ReportWithUser;
  isLast?: boolean;
  onClick?: () => void;
}) => {
  const { css } = useStyles();

  const whereText = report.city ? `à ${report.city}` : null;
  const forText = report.applicantName ? uppercaseFirstLetterIf(`pour ${report.applicantName}`, !whereText) : null;
  const byText = uppercaseFirstLetterIf(
    `par ${report.redactedBy ?? report.createdByName ?? ""}`,
    !whereText && !forText,
  );

  const isDraft = report.pdf === null && report.attachment_id === null;

  const title = report.title ?? "Sans titre";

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
              onClick={onClick}
              to={isDraft ? "/edit/$reportId" : "/pdf/$reportId"}
              params={{ reportId: report.id }}
            >
              <span className="fr-sr-only">Compte-rendu : </span>
              {title}
            </Link>
          </Typography>
          {report.meetDate ? (
            <Typography ml={"5px"}>{new Date(report.meetDate).toLocaleDateString()}</Typography>
          ) : null}
        </Flex>
        {whereText ? <CardText>{whereText}</CardText> : null}
        {forText ? <CardText>{forText}</CardText> : null}
        <CardText>{byText}</CardText>
        <Box mt="8px">
          <ReportBadge status={isDraft ? "draft" : "published"} />
        </Box>
      </Box>
      <Box position="absolute" top="10px" right="10px">
        <MenuPopoverTrigger report={report} title={title} />
      </Box>
      {isLast ? null : <Divider mt="16px" mb="8px" />}
    </Flex>
  );
};

/** Ligne de texte d'une carte de document (paragraphe tronqué sur une ligne, apparence d'origine). */
export const CardText = ({ children, ...props }: BoxProps) => (
  <Box component="p" m="0" textOverflow="ellipsis" overflow="hidden" whiteSpace="nowrap" {...props}>
    {children}
  </Box>
);

/** Lien titre d'une carte : apparence de texte, zone cliquable étendue à la carte (motif DSFR fr-enlarge-link). */
export const enlargedLinkClassName = (css: ReturnType<typeof useStyles>["css"]) =>
  css({
    color: "inherit",
    backgroundImage: "none",
    "&:active": {
      backgroundColor: "initial !important",
    },
    "&::after": {
      content: '""',
      position: "absolute",
      inset: 0,
    },
  });

const MenuPopoverTrigger = ({
  report,
  title,
  ...props
}: {
  report: ReportWithUser;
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
  const label = `Actions pour le compte-rendu « ${title} »`;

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
        <ReportActions report={report} />
      </Popover>
      {isOpen ? (
        <MobileModalActions id={mobileId} label={label} onClose={onClose}>
          <ReportActions report={report} />
        </MobileModalActions>
      ) : null}
    </>
  );
};

type ReportStatus = "draft" | "published";
const ReportBadge = ({ status }: { status: ReportStatus }) => {
  return (
    <Badge
      severity={status === "draft" ? "info" : "success"}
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
        {status === "draft" ? "Brouillon" : "Envoyé"}
      </Typography>
    </Badge>
  );
};

const icons: Record<ReportStatus, string> = {
  draft: "ri-timer-fill",
  published: "ri-send-plane-fill",
};

const colors: Record<ReportStatus, [string, string]> = {
  draft: ["#716043", "#FEECC2"] as const,
  published: ["#18753C", "#D1F1D9"] as const,
};

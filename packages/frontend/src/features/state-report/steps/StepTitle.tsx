import { fr } from "@codegouvfr/react-dsfr";
import { Typography } from "@mui/material";
import { ReactNode } from "react";

// Masquage accessible (équivalent de `fr-sr-only`) appliqué seulement sous le point de rupture « lg ».
const visuallyHidden = {
  position: "absolute",
  width: "1px",
  height: "1px",
  padding: "0 !important",
  margin: "-1px !important",
  overflow: "hidden",
  clip: "rect(0, 0, 0, 0)",
  whiteSpace: "nowrap",
  border: 0,
} as const;

/**
 * Titre (h2) d'une étape du constat d'état, sous le h1 « Constat d'état » de la page.
 *
 * Sur mobile le titre était masqué (`display: none`) car l'étape courante est déjà affichée dans le
 * menu des étapes : il reste masqué visuellement mais présent pour les technologies d'assistance.
 */
export const StepTitle = ({ children, mb = "40px" }: { children: ReactNode; mb?: string }) => (
  <Typography
    component="h2"
    variant="h3"
    fontSize="16px !important"
    fontWeight="500"
    pt="0 !important"
    mb={mb}
    color={fr.colors.decisions.text.actionHigh.blueFrance.default}
    sx={(theme) => ({ [theme.breakpoints.down("lg")]: visuallyHidden })}
  >
    {children}
  </Typography>
);

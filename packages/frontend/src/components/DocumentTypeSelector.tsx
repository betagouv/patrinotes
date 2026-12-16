import { fr } from "@codegouvfr/react-dsfr";
import { Box } from "@mui/material";
import { Flex } from "./ui/Flex";
import { useSelector } from "@xstate/store/react";
import { useId } from "react";
import { searchStore } from "./SearchModal";

export const DocumentTypeSelector = () => {
  const document = useSelector(searchStore, (state) => state.context.document) ?? "compte-rendus";

  const setSelected = (docType: "constats" | "compte-rendus") => {
    searchStore.send({ type: "setDocument", document: docType });
  };

  const selectedProps = {
    borderColor: fr.colors.decisions.border.active.blueFrance.default,
    color: fr.colors.decisions.text.actionHigh.blueFrance.default,
    marginBottom: "-1px",
    marginTop: "-1px",
    border: "1px solid",
  };

  const groupName = `document-type-${useId()}`;

  const options = [
    { value: "constats", label: "constats" },
    { value: "compte-rendus", label: "compte-rendus" },
  ] as const;

  // Choix exclusif : boutons radio natifs (nom de groupe = légende masquée visuellement),
  // habillés comme les anciens boutons (classes DSFR fr-btn sur le libellé).
  return (
    <Flex width="100%">
      <Flex
        component="fieldset"
        border="1px solid"
        borderRadius="4px"
        borderColor={fr.colors.decisions.border.default.grey.default}
        width={{ xs: "100%", lg: "auto" }}
        m="0"
        p="0"
        minWidth="0"
      >
        <legend className="fr-sr-only">Type de document</legend>
        {options.map((option) => {
          const isSelected = document === option.value;
          return (
            <Box
              key={option.value}
              component="label"
              className={fr.cx("fr-btn", "fr-btn--tertiary-no-outline")}
              sx={{
                py: "8px",
                width: { xs: "100%", lg: "240px" },
                textAlign: "center",
                alignItems: "center",
                justifyContent: "center",
                display: "flex",
                borderRadius: "4px",
                color: "black",
                fontWeight: "400",
                cursor: "pointer",
                "&:has(input:focus-visible)": {
                  outline: "2px solid #0a76f6",
                  outlineOffset: "2px",
                },
                ...(isSelected ? selectedProps : {}),
              }}
            >
              <input
                type="radio"
                className="fr-sr-only"
                name={groupName}
                value={option.value}
                checked={isSelected}
                onChange={() => setSelected(option.value)}
              />
              {option.label}
            </Box>
          );
        })}
      </Flex>
    </Flex>
  );
};

import { Box } from "@mui/material";
import { PropsWithChildren, useEffect, useRef } from "react";

/**
 * Feuille d'actions mobile (bas d'écran). Fenêtre modale : `role="dialog"`, nom accessible (`label`),
 * focus placé sur la première action à l'ouverture et rendu à l'élément d'origine à la fermeture,
 * fermeture avec Échap.
 */
export const MobileModalActions = ({
  onClose,
  children,
  id,
  label,
}: PropsWithChildren<{ onClose: (event: Event) => void; id?: string; label?: string }>) => {
  const sheetRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sheet = sheetRef.current;
    // feuille masquée (desktop) : ne pas voler le focus
    if (!sheet || sheet.offsetParent === null) return;
    const previouslyFocused = document.activeElement as HTMLElement | null;
    sheet
      .querySelector<HTMLElement>("a[href], button:not([disabled]), input, [tabindex]:not([tabindex='-1'])")
      ?.focus();
    return () => {
      previouslyFocused?.focus?.();
    };
  }, []);

  return (
    <Box
      bgcolor="rgba(0,0,0,.8)"
      display={{ xs: "block", lg: "none" }}
      position="fixed"
      zIndex="200000"
      top="0"
      left="0"
      right="0"
      bottom="0"
      onClick={(e) => onClose(e.nativeEvent)}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          onClose(e.nativeEvent);
        }
      }}
    >
      <Box
        ref={sheetRef}
        id={id}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        bgcolor="white"
        position="absolute"
        left="0"
        right="0"
        bottom="0"
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </Box>
    </Box>
  );
};

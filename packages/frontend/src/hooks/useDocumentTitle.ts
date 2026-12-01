import { useLocation } from "@tanstack/react-router";
import { useEffect } from "react";

export const formatDocumentTitle = (page?: string | null) => (page ? `Patrinotes | ${page}` : "Patrinotes");

/**
 * Titre d'onglet propre à la page ou à l'étape affichée (RGAA 8.6), au format « Patrinotes | <page> ».
 *
 * La route racine pose un titre par défaut à chaque changement de chemin ; ce hook le précise
 * (étape du formulaire, prévisualisation, courriels, envoi…). Il dépend aussi du chemin pour
 * reprendre la main quand la racine réécrit le titre.
 */
export const useDocumentTitle = (page: string | null | undefined) => {
  const pathname = useLocation({ select: (location) => location.pathname });

  useEffect(() => {
    if (!page) return;
    document.title = formatDocumentTitle(page);
  }, [page, pathname]);
};

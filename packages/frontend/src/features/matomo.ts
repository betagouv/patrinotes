import { createInstance } from "@datapunt/matomo-tracker-react";
import type { AnyRouter } from "@tanstack/react-router";
import { isDev } from "../envVars";

export const matomoInstance = createInstance({
  urlBase: "https://stats.beta.gouv.fr/",
  siteId: 123,
  // pas de mesure en local, pour ne pas fausser les statistiques
  disabled: isDev,
  // le suivi des liens sortants est fait par enableLinkTracking() dans App.tsx
  linkTracking: false,
  configurations: {
    // aucun cookie (_pk_id, _pk_ses) : mesure d'audience exemptée de consentement
    disableCookies: true,
  },
});

/**
 * Envoie une page vue à chaque changement de route.
 * L'URL transmise est le modèle de la route (ex. /constat/$constatId) : ni identifiant,
 * ni jeton (constat-validation, reset-password), ni paramètre de recherche ne part chez Matomo.
 */
export const trackPageViews = (router: AnyRouter) => {
  let lastUrl: string | null = null;

  const track = () => {
    const matches = router.state.matches;
    const leaf = matches[matches.length - 1];
    if (!leaf) return;

    const url = `${window.location.origin}${leaf.fullPath}`;
    if (url === lastUrl) return;

    if (lastUrl) {
      matomoInstance.pushInstruction("setReferrerUrl", lastUrl);
    } else if (document.referrer.startsWith(window.location.origin)) {
      // référent interne (rechargement) : il pourrait contenir un identifiant
      matomoInstance.pushInstruction("setReferrerUrl", `${window.location.origin}/`);
    }
    lastUrl = url;
    matomoInstance.trackPageView({ href: url, documentTitle: document.title });
  };

  return router.subscribe("onResolved", track);
};

import MuiDsfrThemeProvider from "@codegouvfr/react-dsfr/mui";
import { createRootRouteWithContext, Outlet } from "@tanstack/react-router";
import type { RouterOutputs } from "../api";
import { Layout } from "../features/Layout";
import { MonumentAlertOutbox } from "../features/fiche/alerts/MonumentAlertOutbox";
import { formatDocumentTitle } from "../hooks/useDocumentTitle";

let lastPathname: string | null = null;

export const Route = createRootRouteWithContext<Partial<RouterOutputs<"/api/login-user">>>()({
  beforeLoad: (ctx) => {
    // Titre par défaut, posé seulement quand le chemin change : un changement d'étape ou d'onglet
    // (paramètres de recherche) garde le titre précis posé par la page (useDocumentTitle).
    const pathname = ctx.location.pathname;
    if (pathname === lastPathname) return;
    lastPathname = pathname;
    document.title = formatDocumentTitle(getTitle(pathname));
  },
  component: () => (
    <>
      <MuiDsfrThemeProvider>
        <Layout>
          <Outlet />
        </Layout>
        <MonumentAlertOutbox />
      </MuiDsfrThemeProvider>
    </>
  ),
});

const titles: [prefix: string, title: string][] = [
  ["/edit/", "Compte-rendu"],
  ["/pdf/", "Compte-rendu (prévisualisation)"],
  ["/constat-validation/", "Validation du constat d'état"],
  ["/constat/", "Constat d'état"],
  ["/monument", "Fiche monument historique"],
  ["/objet/", "Fiche objet mobilier"],
  ["/connexion", "Connexion"],
  ["/inscription", "Inscription"],
  ["/reset-password", "Mot de passe oublié"],
  ["/account", "Mon compte"],
  ["/compte", "Mon compte"],
  ["/service", "Service"],
  ["/stats", "Statistiques"],
  ["/admin", "Administration"],
  ["/accessibilite", "Déclaration d'accessibilité"],
  ["/mentions-legales", "Mentions légales"],
  ["/politique-confidentialite", "Politique de confidentialité"],
  ["/cgu", "Conditions Générales d'Utilisation"],
  ["/plan-du-site", "Plan du site"],
];

const getTitle = (pathname: string) => {
  if (pathname === "/") return "Accueil";
  // « /constat/<id>/pdf » : prévisualisation (la page précise ensuite courriels / envoyé).
  if (pathname.startsWith("/constat/") && pathname.endsWith("/pdf")) return "Constat d'état (prévisualisation)";
  return titles.find(([prefix]) => pathname.startsWith(prefix))?.[1] ?? null;
};

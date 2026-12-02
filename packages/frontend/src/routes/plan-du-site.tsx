import { Center } from "#components/MUIDsfr.tsx";
import { Stack, Typography } from "@mui/material";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useIsLoggedIn } from "../contexts/AuthContext";

export const Route = createFileRoute("/plan-du-site")({
  component: RouteComponent,
});

function RouteComponent() {
  return (
    <Center mt="32px" mb="32px" flexDirection="column">
      <PlanDuSite />
    </Center>
  );
}

// RGAA 12.1 : second système de navigation (avec le menu d'en-tête), accessible depuis
// le pied de page de chaque page. Les liens reflètent l'arborescence réelle du site.
const PlanDuSite = () => {
  const isLoggedIn = useIsLoggedIn();

  return (
    <Stack width={{ xs: "100%", lg: "800px" }} gap="16px" px="16px">
      <Typography variant="h1" mb="16px">
        Plan du site
      </Typography>

      <nav role="navigation" aria-label="Plan du site">
        <ul>
          <li>
            <Link to="/" className="fr-link">
              Accueil
            </Link>
          </li>

          {isLoggedIn ? <LoggedInLinks /> : <LoggedOutLinks />}

          <li>
            <Link to="/stats" className="fr-link">
              Statistiques
            </Link>
          </li>

          <li>
            <Typography component="span" fontWeight="bold">
              Informations légales
            </Typography>
            <ul>
              <li>
                <Link to="/accessibilite" className="fr-link">
                  Déclaration d'accessibilité
                </Link>
              </li>
              <li>
                <Link to="/mentions-legales" className="fr-link">
                  Mentions légales
                </Link>
              </li>
              <li>
                <Link to="/politique-confidentialite" className="fr-link">
                  Politique de confidentialité
                </Link>
              </li>
              <li>
                <Link to="/cgu" className="fr-link">
                  Conditions générales d'utilisation
                </Link>
              </li>
              <li>
                <Link to="/plan-du-site" className="fr-link" aria-current="page">
                  Plan du site
                </Link>
              </li>
            </ul>
          </li>
        </ul>
      </nav>
    </Stack>
  );
};

const LoggedInLinks = () => {
  return (
    <>
      <li>
        <Link to="/monument" className="fr-link">
          Recherche de monuments historiques
        </Link>
      </li>
      <li>
        <Typography component="span" fontWeight="bold">
          Mon espace
        </Typography>
        <ul>
          <li>
            <Link to="/compte" className="fr-link">
              Mon compte
            </Link>
          </li>
          <li>
            <Link to="/service" className="fr-link">
              Mon service
            </Link>
          </li>
        </ul>
      </li>
    </>
  );
};

const LoggedOutLinks = () => (
  <>
    <li>
      <Link to="/connexion" className="fr-link">
        Connexion
      </Link>
    </li>
    <li>
      <Link to="/inscription" className="fr-link">
        Inscription
      </Link>
    </li>
    <li>
      <Link to="/reset-password" className="fr-link">
        Mot de passe oublié
      </Link>
    </li>
  </>
);

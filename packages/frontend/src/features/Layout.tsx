import { Flex } from "#components/ui/Flex.tsx";
import { fr } from "@codegouvfr/react-dsfr";
import { SkipLinks } from "@codegouvfr/react-dsfr/SkipLinks";
import Badge from "@codegouvfr/react-dsfr/Badge";
import { Typography } from "@mui/material";
import Box from "@mui/material/Box/Box";
import { Link, useLocation, useRouter } from "@tanstack/react-router";
import { type PropsWithChildren } from "react";
import { useIsLoggedIn, useLogout } from "../contexts/AuthContext";
import { MenuButton, MenuModal } from "../features/menu/MenuButton";
import { StatusBadge } from "./menu/StatusBadge";
import { useIsDesktop } from "../hooks/useIsDesktop";
import { useStatus } from "@powersync/react";
import { Header } from "#components/MUIDsfr.tsx";
import { menuActor } from "./menu/menuMachine";
import { useServiceType } from "./useServiceType";
import { RejectedWritesBanner } from "./sync/RejectedWritesBanner";

export const Layout = ({ children }: PropsWithChildren) => {
  const location = useLocation();
  const noProvider = ["/connexion", "/inscription", "/auth-callback"].includes(location.pathname);
  const shouldFooterTakeFullheight = location.pathname.startsWith("/constat/");
  const isLoggedIn = useIsLoggedIn();

  return (
    <Box display="flex" position="relative" flexDirection={"column"} height="100vh" sx={{ overflowX: "hidden" }}>
      <SkipLinks
        links={[
          { label: "Contenu", anchor: "#content" },
          { label: "Menu", anchor: "#header-menu" },
          { label: "Pied de page", anchor: "#fr-footer" },
        ]}
      />
      <AppHeader noProvider={noProvider} />
      {isLoggedIn ? <RejectedWritesBanner /> : null}
      <Box component="main" id="content" flex={shouldFooterTakeFullheight ? undefined : "1"}>
        {children}
      </Box>
      <AppFooter />
    </Box>
  );
};

const AppFooter = () => {
  return (
    <footer
      id="fr-footer"
      className="fr-footer"
      role="contentinfo"
      style={{ border: "none", borderBottomWidth: 0, flex: 1 }}
    >
      <div className="fr-container">
        <div className="fr-footer__body">
          <div className="fr-footer__brand fr-enlarge-link">
            <a className="active" title="Patrinotes" href="/" data-status="active">
              <p className="fr-logo">
                Ministère
                <br /> de la culture
              </p>
            </a>
          </div>
          <div className="fr-footer__content">
            <ul className="fr-footer__content-list">
              <li className="fr-footer__content-item">
                <a
                  className="fr-footer__content-link"
                  target="_blank"
                  href="https://legifrance.gouv.fr"
                  title="legifrance.gouv.fr - ouvre une nouvelle fenêtre"
                >
                  legifrance.gouv.fr
                </a>
              </li>
              <li className="fr-footer__content-item">
                <a
                  className="fr-footer__content-link"
                  target="_blank"
                  href="https://info.gouv.fr"
                  title="info.gouv.fr - ouvre une nouvelle fenêtre"
                >
                  info.gouv.fr
                </a>
              </li>
              <li className="fr-footer__content-item">
                <a
                  className="fr-footer__content-link"
                  target="_blank"
                  href="https://service-public.gouv.fr"
                  title="service-public.gouv.fr - ouvre une nouvelle fenêtre"
                >
                  service-public.gouv.fr
                </a>
              </li>
              <li className="fr-footer__content-item">
                <a
                  className="fr-footer__content-link"
                  target="_blank"
                  href="https://data.gouv.fr"
                  title="data.gouv.fr - ouvre une nouvelle fenêtre"
                >
                  data.gouv.fr
                </a>
              </li>
            </ul>
          </div>
        </div>
        <div className="fr-footer__bottom">
          <ul className="fr-footer__bottom-list">
            <li className="fr-footer__bottom-item">
              <Link to="/plan-du-site" className="fr-footer__bottom-link">
                Plan du site
              </Link>
            </li>
            <li className="fr-footer__bottom-item">
              <Link to="/accessibilite" className="fr-footer__bottom-link">
                Accessibilité: non conforme
              </Link>
            </li>
            <li className="fr-footer__bottom-item">
              <Link to="/mentions-legales" className="fr-footer__bottom-link">
                Mentions légales
              </Link>
            </li>
            <li className="fr-footer__bottom-item">
              <Link to="/politique-confidentialite" className="fr-footer__bottom-link">
                Politique de confidentialité
              </Link>
            </li>
            <li className="fr-footer__bottom-item">
              <Link to="/cgu" className="fr-footer__bottom-link">
                Conditions générales d'utilisation
              </Link>
            </li>
            <li className="fr-footer__bottom-item">
              <Link to="/stats" className="fr-footer__bottom-link">
                Statistiques
              </Link>
            </li>
            <li className="fr-footer__bottom-item">
              <a href="https://github.com/betagouv/patrinotes" target="_blank" className="fr-footer__bottom-link">
                Code source
              </a>
            </li>
          </ul>

          <Flex flexDirection="column">
            <VersionDisplay />
            <div className="fr-footer__bottom-copy">
              <p>
                Sauf mention explicite de propriété intellectuelle détenue par des tiers, les contenus de ce site sont
                proposés sous{" "}
                <a
                  href="https://github.com/etalab/licence-ouverte/blob/master/LO.md"
                  target="_blank"
                  title="licence etalab-2.0 - ouvre une nouvelle fenêtre"
                >
                  licence etalab-2.0
                </a>
              </p>
            </div>
          </Flex>
        </div>
      </div>
    </footer>
  );
};

const VersionDisplay = () => {
  const version = window.APP_VERSION;

  if (!version) return null;
  return (
    <div className="fr-footer__bottom-copy">
      <Typography mb="10px" fontSize=".75rem">
        Version {version}
      </Typography>
    </div>
  );
};

const LoggedOutHeader = () => {
  return (
    <Header
      brandTop={
        <>
          Ministère
          <br />
          de la culture
        </>
      }
      homeLinkProps={{
        href: "/",
        title: "Accueil - Patrinotes",
      }}
      serviceTagline={"Les outils du patrimoine en mobilité"}
      serviceTitle="Patrinotes"
      quickAccessItems={[]}
    />
  );
};

const LoggedInHeader = () => {
  const isDesktop = useIsDesktop();
  const logout = useLogout();

  const serviceType = useServiceType();

  const location = useLocation();
  const isHome = location.pathname === "/";

  return (
    <>
      {!isDesktop ? (
        <Box position="absolute" zIndex="751" right="64px" top="14px">
          <StatusBadge />
        </Box>
      ) : null}
      <Header
        sx={{
          ".fr-header": {
            position: "relative",
          },
          ".fr-header__menu-links::after": {
            display: "none",
          },
          ".fr-btns-group .fr-btn:hover": {
            backgroundColor: fr.colors.decisions.background.raised.grey.hover + " !important",
          },
          ".fr-btns-group li": {
            borderBottom: { xs: "1px solid", lg: "none" },
            borderColor: "#ddd",
          },
          ".fr-btns-group li:last-child": {
            borderBottom: "none",
          },
          ".fr-btns-group": {
            userSelect: "none !important",
          },
          ".fr-header__service": {},
        }}
        brandTop={
          <>
            Ministère
            <br />
            de la culture
          </>
        }
        homeLinkProps={{
          href: "/",
          title: "Accueil - Patrinotes",
        }}
        serviceTitle={
          isDesktop ? (
            <Flex alignItems="center" gap="8px">
              <Box>Patrinotes</Box>
              <Box>
                <StatusBadge />
              </Box>
            </Flex>
          ) : isHome ? (
            "Patrinotes"
          ) : undefined
        }
        serviceTagline={isDesktop || isHome ? "Les outils du patrimoine en mobilité" : undefined}
        quickAccessItems={[
          {
            iconId: "fr-icon-account-circle-fill",
            text: "Mon compte",
            linkProps: { to: "/compte" },
          },
          {
            iconId: "fr-icon-france-fill",
            text: serviceType,
            linkProps: { to: "/service" },
          },
          {
            iconId: "fr-icon-info-fill",
            text: "Aide",
            type: "button",
            buttonProps: {
              onClick: () => {
                menuActor.send({ type: "GO_TO_HELP" });
              },
            },
          },
          {
            iconId: "fr-icon-logout-box-r-line",
            text: "Déconnexion",
            type: "button",
            buttonProps: {
              onClick: () => {
                logout();
              },
            },
          },
        ]}
      />
      <MenuModal />
    </>
  );
};

const AppHeader = ({ noProvider }: { noProvider?: boolean }) => {
  const isDesktop = useIsDesktop();
  const isLoggedIn = useIsLoggedIn();

  return isLoggedIn ? <LoggedInHeader /> : <LoggedOutHeader />;

  return (
    <>
      <header
        role="banner"
        id="fr-header"
        style={
          isDesktop
            ? undefined
            : {
                boxShadow: "0 1px 3px var(--shadow-color)",
              }
        }
        className="fr-header [&amp;_.fr-btn--menu]:opacity_0 [&amp;_.fr-btn--menu]:pointer-events_none"
      >
        <div className="fr-header__body">
          <Box
            className={"fr-container"}
            marginLeft={{ xs: "0", lg: "auto" }}
            marginRight={{ xs: "0", lg: "auto" }}
            paddingX={{ xs: "0", lg: "1rem" }}
          >
            <Box
              className={"fr-header__body-row"}
              display="flex"
              justifyContent="space-between"
              width="100%"
              margin="0"
            >
              <Link style={{ textWrap: "nowrap" }} to="/" title="Patrinotes" search={{ document: "constats" }}>
                <Box
                  className="fr-header__brand"
                  sx={{
                    "&:hover": {
                      bgcolor: { xs: "transparent", lg: fr.colors.decisions.background.raised.grey.hover },
                    },
                  }}
                  bgcolor={{ xs: "transparent", lg: "unset" }}
                >
                  <div className="fr-header__brand-top">
                    <div className="fr-header__logo">
                      <p className="fr-logo" style={{ position: "relative" }}>
                        Ministère
                        <br /> de la culture
                      </p>
                    </div>
                  </div>
                  {isDesktop ? (
                    <div className="fr-header__service lg:d_unset">
                      <Flex alignItems="center" gap="24px" className="fr-header__service-title">
                        Patrinotes{" "}
                        <Box>
                          <StatusBadge noProvider={noProvider} />
                        </Box>
                      </Flex>
                    </div>
                  ) : undefined}
                </Box>
              </Link>
              <Box display="flex" alignItems="center">
                {isLoggedIn ? <MenuButton noProvider={noProvider} /> : null}
              </Box>
            </Box>
          </Box>
        </div>
      </header>
    </>
  );
};

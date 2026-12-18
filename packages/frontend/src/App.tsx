import { RouterProvider, createRouter } from "@tanstack/react-router";
import { useAuthContext } from "./contexts/AuthContext";
import { routeTree } from "./routeTree.gen";
import "./features/polyfill";
import useMatomo from "@datapunt/matomo-tracker-react/lib/useMatomo";
import { useEffect } from "react";

export const App = () => {
  const { trackPageView } = useMatomo();

  useEffect(() => {
    // track the route template (/constat/$constatId), never the real URL: it holds ids, tokens and search params
    const track = () => {
      const path = router.state.matches.at(-1)?.fullPath ?? "/";
      trackPageView({ href: window.location.origin + path, documentTitle: path });
    };
    // first navigation may already be resolved before this effect runs
    if (router.state.status === "idle" && router.state.matches.length) track();
    return router.subscribe("onResolved", ({ pathChanged }) => pathChanged && track());
  }, []);

  return <RouterProvider router={router} />;
};

const router = createRouter({
  routeTree,
  scrollToTopSelectors: [".MuiBox-root"],
  scrollRestoration: true,
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}

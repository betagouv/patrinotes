import { Box, BoxProps, styled } from "@mui/material";
import { Flex } from "./ui/Flex";
import Button from "@codegouvfr/react-dsfr/Button";
import { createContext, KeyboardEvent, useContext, useRef, useState } from "react";

/**
 * Onglets accessibles (motif « tabs » du DSFR / WAI-ARIA) : liste d'onglets `role="tablist"`,
 * onglets `role="tab"` avec `aria-selected`, un seul onglet dans l'ordre de tabulation
 * (navigation entre onglets aux flèches, Début / Fin), panneaux `role="tabpanel"`.
 * Le rendu visuel reste celui de l'application.
 */
export const Tabs = ({ options, control, onSelect, label, ...boxProps }: TabsProps & BoxProps) => {
  const [value, setValue] = control ?? useState(options[0].id);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const select = (option: TabOption) => {
    setValue(option.id);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    let next: number | null = null;
    if (e.key === "ArrowRight") next = (index + 1) % options.length;
    else if (e.key === "ArrowLeft") next = (index - 1 + options.length) % options.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = options.length - 1;
    if (next === null) return;
    e.preventDefault();
    const option = options[next];
    select(option);
    tabRefs.current[option.id]?.focus();
  };

  // Un seul jeu d'onglets par page : identifiants stables (utilisés par les tests e2e).
  const tabId = (id: string) => `tab-${id}`;
  const panelId = (id: string) => `tabpanel-${id}`;
  const hasPanels = options.every((o) => !!o.component);

  return (
    <TabContext.Provider value={{ value, setValue }}>
      <Flex flex="1" flexDirection="column" pb={{ xs: "16px", lg: "0" }} {...boxProps}>
        <Flex
          component="ul"
          role="tablist"
          aria-label={label}
          flex="1"
          flexDirection={"row"}
          justifyContent={"center"}
          width="100%"
          height="56px"
          overflow="hidden"
          m="0"
          p="0"
          sx={{ listStyle: "none" }}
        >
          {options.map((option, index) => {
            const selected = value === option.id;
            return (
              <Box component="li" role="presentation" key={option.id} display="flex" flex="1" p="0" m="0">
                <TabButton
                  ref={(el: HTMLButtonElement | null) => {
                    tabRefs.current[option.id] = el;
                  }}
                  type="button"
                  role="tab"
                  selected={selected}
                  aria-selected={selected}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => select(option)}
                  onKeyDown={(e: KeyboardEvent<HTMLButtonElement>) => onKeyDown(e, index)}
                  aria-controls={hasPanels ? panelId(option.id) : undefined}
                  id={tabId(option.id)}
                  {...option.props}
                >
                  <Box component="span" sx={option.props}>
                    {option.label}
                  </Box>
                </TabButton>
              </Box>
            );
          })}
        </Flex>

        {hasPanels ? (
          <Box flex="1" width={{ xs: "100%", lg: "100%" }} alignSelf="center">
            {options.map((option) => (
              <TabPanel
                key={option.id}
                selected={value === option.id}
                id={panelId(option.id)}
                labelledBy={tabId(option.id)}
              >
                {option.component}
              </TabPanel>
            ))}
          </Box>
        ) : null}
      </Flex>
    </TabContext.Provider>
  );
};

const TabContext = createContext<{ value: string; setValue: (value: string) => void } | null>(null);

export const useTabsContext = () => {
  const context = useContext(TabContext)!;
  return { tab: context.value, setTab: context.setValue };
};

type TabOption = {
  id: string;
  label: string;
  props: Omit<BoxProps, "onClick" | "ref">;
  component: React.ReactNode;
};
export type TabsProps = {
  options: TabOption[];
  control?: [string, (value: string) => void];
  /** Nom accessible de la liste d'onglets (ex. « Documents »). */
  label?: string;
};

const TabPanel = (props: { children?: React.ReactNode; selected: boolean; id: string; labelledBy: string }) => {
  const { children, selected, id, labelledBy } = props;

  return (
    <Box
      role="tabpanel"
      hidden={!selected}
      style={{ display: selected ? "block" : "none" }}
      id={id}
      aria-labelledby={labelledBy}
      tabIndex={-1}
      sx={{ outline: "none" }}
    >
      <Box>{children}</Box>
    </Box>
  );
};

const TabButton = styled(Button)<{ selected?: boolean }>(({ selected, theme }) => ({
  backgroundColor: selected ? "white" : "#ececfe",
  color: "black",
  fontSize: "16px",
  [theme.breakpoints.up("lg")]: {
    fontSize: "20px",
  },
  fontWeight: "bold",
  position: "relative",
  flex: "1",
  justifyContent: "start",
  textAlign: "left",
  zIndex: selected ? "2" : "1",
  height: "56px",
  whiteSpace: "nowrap",
  textOverflow: "ellipsis",
  boxShadow: selected ? "6px 0px 10px 3px rgba(0, 0, 0, .05), -6px 0px 10px 3px rgba(0, 0, 0, .05)" : "none",
  ":hover": {
    backgroundColor: selected ? "white !important" : "#dadafd !important",
  },
  ":focus-visible": {
    outline: "none !important",
    boxShadow: "inset 0 0 0 4px #0a76f6 !important",
    zIndex: 3,
  },
}));

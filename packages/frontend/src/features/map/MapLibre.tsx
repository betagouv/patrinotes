import { useEffect, useRef, useState } from "react";
import { maplibregl } from "./maplibre";
import type { ExpressionSpecification, FilterSpecification, StyleSpecification } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { Box, IconButton, Popover } from "@mui/material";
import { fr } from "@codegouvfr/react-dsfr";
import { RadioButtons } from "@codegouvfr/react-dsfr/RadioButtons";
import { PopImmeuble } from "../../db/AppSchema";
import { CanvasButton } from "#components/ui/CanvasButton.tsx";

export type SelectedParcel = { section: string; numero: string };

type Background = "vector" | "satellite";

// Every map layer comes from the IGN Géoplateforme (no API key): Plan IGN, orthophotos, cadastre (PCI) and fonts.
export const VECTOR_STYLE_URL = "https://data.geopf.fr/annexes/ressources/vectorTiles/styles/PLAN.IGN/standard.json";

/** Parcellaire Cadastral Informatisé (PCI) vector tiles; parcels are in the `parcelle` layer. */
export const CADASTRE_SOURCE_URL = "https://data.geopf.fr/tms/1.0.0/PCI/metadata.json";
export const CADASTRE_PARCEL_LAYER = "parcelle";
/** The PCI tiles hold parcels from zoom 15 (overzoomed past 19). */
export const CADASTRE_MIN_ZOOM = 15;

/** Fonts served with the Plan IGN style: the only ones the glyph endpoint knows. */
export const IGN_FONT_REGULAR = "Source Sans Pro Regular";
export const IGN_FONT_BOLD = "Source Sans Pro Bold";

export const SATELLITE_STYLE: StyleSpecification = {
  version: 8,
  glyphs: "https://data.geopf.fr/annexes/ressources/vectorTiles/fonts/{fontstack}/{range}.pbf",
  sources: {
    satellite: {
      type: "raster",
      tiles: [
        "https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=ORTHOIMAGERY.ORTHOPHOTOS&STYLE=normal&TILEMATRIXSET=PM&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&FORMAT=image%2Fjpeg",
      ],
      tileSize: 256,
      attribution: "© IGN",
      maxzoom: 19,
    },
  },
  layers: [{ id: "satellite-bg", type: "raster", source: "satellite" }],
};

export function parseReferenceCadastrale(ref: string | null | undefined): SelectedParcel[] {
  if (!ref) return [];
  return ref.split(";").flatMap((r) => {
    const trimmed = r.trim();
    const spaceIdx = trimmed.indexOf(" ");
    if (spaceIdx === -1) return [];
    return [{ section: trimmed.slice(0, spaceIdx), numero: trimmed.slice(spaceIdx + 1) }];
  });
}

/*
 * References are stored as « section numero » without leading zeros (« D 367 », « AB 12 »), as in POP.
 * The PCI pads them: section on 2 characters (« 0D »), numero on 4 digits (« 0367 »).
 */
const stripLeadingZeros = (value: string) => value.replace(/^0+(?=.)/, "");

/** IGN PCI properties → stored reference. */
export function parcelFromPci(properties: { section?: unknown; numero?: unknown }): SelectedParcel {
  return {
    section: stripLeadingZeros(String(properties.section ?? "").trim()),
    numero: stripLeadingZeros(String(properties.numero ?? "").trim()),
  };
}

/** Stored reference → IGN PCI properties. */
export function parcelToPci(parcel: SelectedParcel): { section: string; numero: string } {
  return {
    section: stripLeadingZeros(parcel.section.trim().toUpperCase()).padStart(2, "0"),
    numero: stripLeadingZeros(parcel.numero.trim()).padStart(4, "0"),
  };
}

export function buildParcelFilter(parcels: SelectedParcel[]): FilterSpecification {
  if (!parcels.length) return ["==", ["literal", "1"], ["literal", "2"]];
  return [
    "any",
    ...parcels.map((p) => {
      const { section, numero } = parcelToPci(p);
      return ["all", ["==", ["get", "section"], section], ["==", ["get", "numero"], numero]];
    }),
  ] as FilterSpecification;
}

/** Compares references whatever their padding (« D 367 » = « 0D 0367 »). */
export function isSameParcel(a: SelectedParcel, b: SelectedParcel): boolean {
  const pa = parcelToPci(a);
  const pb = parcelToPci(b);
  return pa.section === pb.section && pa.numero === pb.numero;
}

/** « D 367 » rather than the padded « 0D 0367 » of the PCI. */
const PARCEL_LABEL = [
  "concat",
  ["case", ["==", ["slice", ["get", "section"], 0, 1], "0"], ["slice", ["get", "section"], 1], ["get", "section"]],
  " ",
  ["to-string", ["to-number", ["get", "numero"], 0]],
] as ExpressionSpecification;

function addCadastreLayers(map: maplibregl.Map) {
  if (map.getSource("cadastre")) return;
  map.addSource("cadastre", {
    type: "vector",
    url: CADASTRE_SOURCE_URL,
  });
  map.addLayer({
    id: "parcelles-fill",
    type: "fill",
    source: "cadastre",
    "source-layer": CADASTRE_PARCEL_LAYER,
    minzoom: CADASTRE_MIN_ZOOM,
    paint: { "fill-color": "rgba(255, 255, 255, 0.60)" },
  });
  map.addLayer({
    id: "parcelles-highlight",
    type: "fill",
    source: "cadastre",
    "source-layer": CADASTRE_PARCEL_LAYER,
    minzoom: CADASTRE_MIN_ZOOM,
    paint: { "fill-color": "rgba(184, 254, 201, 0.90)" },
    filter: ["==", ["literal", "1"], ["literal", "2"]],
  });
  map.addLayer({
    id: "parcelles-outline",
    type: "line",
    source: "cadastre",
    "source-layer": CADASTRE_PARCEL_LAYER,
    minzoom: CADASTRE_MIN_ZOOM,
    paint: { "line-color": "#000091", "line-width": 1 },
  });
  map.addLayer({
    id: "parcelles-highlight-outline",
    type: "line",
    source: "cadastre",
    "source-layer": CADASTRE_PARCEL_LAYER,
    minzoom: CADASTRE_MIN_ZOOM,
    paint: { "line-color": "#000091", "line-width": 3 },
    filter: ["==", ["literal", "1"], ["literal", "2"]],
  });
  map.addLayer({
    id: "parcelles-label",
    type: "symbol",
    source: "cadastre",
    "source-layer": CADASTRE_PARCEL_LAYER,
    minzoom: 16,
    layout: {
      "text-field": PARCEL_LABEL,
      "text-size": 14,
      "text-font": [IGN_FONT_REGULAR],
      "text-anchor": "center",
    },
    paint: {
      "text-color": "#1e1e1e",
      "text-halo-color": "#ffffff",
      "text-halo-width": 1.5,
    },
  });
}

/**
 * The Géoplateforme geocoder (api-adresse redirects there) answers 400 to a query of more than 200 characters
 * or not starting with a letter or digit, which POP addresses sometimes are (lists, parentheses…).
 */
export const toGeocodingQuery = (adresse: string) => {
  const query = adresse
    .split(/[;\n]/)[0]!
    .replace(/^[^\p{L}\p{N}]+/u, "")
    .replace(/\s+/g, " ")
    .trim();
  if (query.length <= 200) return query;
  const cut = query.slice(0, 200);
  return cut.slice(0, cut.lastIndexOf(" ") > 0 ? cut.lastIndexOf(" ") : 200);
};

export async function geocode(adresse: string): Promise<[number, number] | null> {
  const query = toGeocodingQuery(adresse);
  if (query.length < 3) return null;
  const res = await fetch(`https://data.geopf.fr/geocodage/search?q=${encodeURIComponent(query)}&limit=1`);
  if (!res.ok) return null;
  const data = await res.json();
  const coords = data.features?.[0]?.geometry?.coordinates;
  return coords ?? null;
}

type Props = {
  popMH: PopImmeuble | null;
  onClose: () => void;
  onSaveCoordinates?: (coordonnees: string) => void;
  onSaveReferenceCadastrale?: (ref: string) => void;
  /** Hides the cadastre and pin tools: the map can only be viewed. */
  readOnly?: boolean;
  initialCoordinates: string | null;
  initialReferenceCadastrale: string | null;
  singleCadastreSelection?: boolean;
  initialMode?: MapMode;
};

type MapMode = "move" | "pin" | "cadastre";

export const MapLibre = ({
  popMH,
  onClose,
  onSaveCoordinates,
  onSaveReferenceCadastrale,
  readOnly,
  initialCoordinates,
  initialReferenceCadastrale,
  singleCadastreSelection = false,
  initialMode = "move",
}: Props) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markerRef = useRef<maplibregl.Marker | null>(null);
  const [mode, setMode] = useState<MapMode>(initialMode);
  const [background, setBackground] = useState<Background>("vector");
  const [isLayerPopoverOpen, setIsLayerPopoverOpen] = useState(false);
  const layerButtonRef = useRef<HTMLButtonElement>(null);
  const [selectedParcels, setSelectedParcels] = useState<SelectedParcel[]>(() =>
    parseReferenceCadastrale(initialReferenceCadastrale),
  );
  const selectedParcelsRef = useRef<SelectedParcel[]>(selectedParcels);

  useEffect(() => {
    selectedParcelsRef.current = selectedParcels;
  }, [selectedParcels]);

  useEffect(() => {
    if (!containerRef.current) return;
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: VECTOR_STYLE_URL,
      center: [2.3488, 48.8534],
      zoom: 13,
    });
    mapRef.current = map;
    map.on("style.load", () => {
      addCadastreLayers(map);
      const filter = buildParcelFilter(selectedParcelsRef.current);
      map.setFilter("parcelles-highlight", filter);
      map.setFilter("parcelles-highlight-outline", filter);
    });
    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.getLayer("parcelles-highlight")) return;
    const filter = buildParcelFilter(selectedParcels);
    map.setFilter("parcelles-highlight", filter);
    map.setFilter("parcelles-highlight-outline", filter);
  }, [selectedParcels]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || mode !== "cadastre") return;

    map.getCanvas().style.cursor = "pointer";

    const handler = (e: maplibregl.MapMouseEvent) => {
      const features = map.queryRenderedFeatures(e.point, { layers: ["parcelles-fill"] });
      if (!features.length) return;

      const clicked = parcelFromPci(features[0].properties);
      if (!clicked.section || !clicked.numero) return;

      setSelectedParcels((prev) => {
        const alreadySelected = prev.some((p) => isSameParcel(p, clicked));
        if (singleCadastreSelection) return alreadySelected ? [] : [clicked];
        return alreadySelected ? prev.filter((p) => !isSameParcel(p, clicked)) : [...prev, clicked];
      });
    };

    map.on("click", handler);
    return () => {
      map.off("click", handler);
      map.getCanvas().style.cursor = "";
    };
  }, [mode, singleCadastreSelection]);

  const handleZoom = (direction: "in" | "out") => {
    const map = mapRef.current;
    if (!map) return;
    direction === "in" ? map.zoomIn() : map.zoomOut();
  };

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    map.setStyle(background === "satellite" ? SATELLITE_STYLE : VECTOR_STYLE_URL);
  }, [background]);

  useEffect(() => {
    if (!popMH) return;

    const flyTo = (coords: [number, number]) => {
      const map = mapRef.current;
      if (!map) return;
      map.flyTo({ center: coords, zoom: 17 });
      markerRef.current?.remove();
      markerRef.current = new maplibregl.Marker({ color: fr.colors.decisions.background.active.blueFrance.default })
        .setLngLat(coords)
        .addTo(map);
    };

    const raw = initialCoordinates ?? popMH.coordonnees_au_format_wgs84;
    if (raw) {
      const [lat, lng] = raw.split(",").map(Number);
      if (!isNaN(lat) && !isNaN(lng)) {
        flyTo([lng, lat]);
        return;
      }
    }

    const adresse = popMH.adresse_forme_editoriale;
    if (adresse) geocode(adresse).then((coords) => coords && flyTo(coords));
  }, [popMH]);

  const handleActivateCadastre = () => {
    if (mode === "cadastre") return handleCancelCadastre();
    setMode("cadastre");
  };

  const handleCancelCadastre = () => {
    setSelectedParcels([]);
    setMode("move");
  };

  const handleValidateCadastre = () => {
    const refs = selectedParcels.map((p) => `${p.section} ${p.numero}`).join(";");
    onSaveReferenceCadastrale?.(refs);
    setMode("move");
  };

  const handleActivatePin = () => {
    if (mode === "pin") return handleCancelPin();
    if (mode === "cadastre") handleCancelCadastre();

    const map = mapRef.current;
    if (!map) return;
    const marker = markerRef.current;
    if (marker) {
      const { lng, lat } = marker.getLngLat();
      map.flyTo({ center: [lng, lat], zoom: 17 });
      marker.getElement().style.display = "none";
    }
    setMode("pin");
  };

  const handleCancelPin = () => {
    const marker = markerRef.current;
    if (marker) marker.getElement().style.display = "";
    setMode("move");
  };

  const handleValidatePin = () => {
    const map = mapRef.current;
    if (!map) return;
    const { lng, lat } = map.getCenter();
    const marker = markerRef.current;
    if (marker) {
      marker.setLngLat([lng, lat]);
      marker.getElement().style.display = "";
    } else {
      markerRef.current = new maplibregl.Marker({ color: fr.colors.decisions.background.active.blueFrance.default })
        .setLngLat([lng, lat])
        .addTo(map);
    }
    onSaveCoordinates?.(`${lat},${lng}`);
    setMode("move");
  };

  return (
    <Box
      position="relative"
      width="100%"
      height="100%"
      sx={{
        ".maplibregl-ctrl-attrib": {
          display: "none",
        },
      }}
    >
      <div ref={containerRef} style={{ width: "100%", height: "100%" }} />

      {mode === "pin" && (
        <Box
          position="absolute"
          top="50%"
          left="50%"
          sx={{
            transform: "translate(-50%, -100%)",
            pointerEvents: "none",
            zIndex: 2,
            fontSize: "36px",
            lineHeight: 1,
            color: fr.colors.decisions.background.active.blueFrance.default,
            filter: "drop-shadow(0 2px 3px rgba(0,0,0,0.45))",
          }}
        >
          <span className={fr.cx("ri-map-pin-2-fill")} />
        </Box>
      )}

      <Box position="absolute" top={8} right={8} zIndex={1} display="flex" flexDirection="row">
        {mode === "pin" ? (
          <CanvasButton onClick={handleValidatePin} title="Valider la nouvelle position" iconId="ri-check-fill">
            Valider
          </CanvasButton>
        ) : mode === "cadastre" ? (
          <CanvasButton onClick={handleValidateCadastre} title="Valider la sélection cadastrale" iconId="ri-check-fill">
            Valider
          </CanvasButton>
        ) : (
          <CanvasButton onClick={onClose} title="Fermer le plan de situation" iconId="ri-close-line">
            Fermer
          </CanvasButton>
        )}
      </Box>

      {mode === "pin" || mode === "cadastre" ? (
        <Box position="absolute" top={8} left={8} zIndex={1}>
          <CanvasButton
            onClick={mode === "pin" ? handleCancelPin : handleCancelCadastre}
            title={mode === "pin" ? "Annuler le placement" : "Annuler la sélection"}
            iconId="ri-arrow-go-back-fill"
          >
            Annuler
          </CanvasButton>
        </Box>
      ) : null}

      <Box ref={layerButtonRef} position="absolute" top={56} right={8} zIndex={1}>
        <CanvasButton
          onClick={() => setIsLayerPopoverOpen(true)}
          title="Choisir le fond de carte"
          iconId="ri-stack-fill"
          isSelected={isLayerPopoverOpen}
        />
      </Box>

      <Popover
        open={isLayerPopoverOpen}
        anchorEl={layerButtonRef.current}
        onClose={() => setIsLayerPopoverOpen(false)}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        sx={{ zIndex: 1500 }}
      >
        <Box p={2} minWidth={220}>
          <Box display="flex" alignItems="center" justifyContent="space-between" mb={1}>
            <Box component="span" fontWeight="bold">
              Fond de carte
            </Box>
            <IconButton size="small" onClick={() => setIsLayerPopoverOpen(false)} aria-label="Fermer">
              <span className={fr.cx("ri-close-line")} />
            </IconButton>
          </Box>
          <RadioButtons
            name="background"
            options={[
              {
                label: "Satellite",
                nativeInputProps: {
                  checked: background === "satellite",
                  onChange: () => setBackground("satellite"),
                },
              },
              {
                label: "Vectoriel",
                nativeInputProps: {
                  checked: background === "vector",
                  onChange: () => setBackground("vector"),
                },
              },
            ]}
            style={{ marginBottom: 0 }}
          />
        </Box>
      </Popover>

      <Box
        position="absolute"
        bottom={8}
        left={8}
        zIndex={1}
        display={readOnly ? "none" : "flex"}
        flexDirection="row"
        gap={0}
      >
        <CanvasButton
          onClick={handleActivateCadastre}
          title="Sélectionner un cadastre"
          iconId="ri-collage-fill"
          isSelected={mode === "cadastre"}
        />
        <CanvasButton
          onClick={handleActivatePin}
          title="Placer le point de localisation"
          iconId="ri-map-pin-line"
          isSelected={mode === "pin"}
          sx={{ marginLeft: "-1px" }}
        />
      </Box>

      <Box position="absolute" bottom={8} right={8} zIndex={1} display="flex" flexDirection="column">
        {(["in", "out"] as const).map((dir) => (
          <CanvasButton
            key={dir}
            onClick={() => handleZoom(dir)}
            title={dir === "in" ? "Zoom avant" : "Zoom arrière"}
            iconId={dir === "in" ? "ri-zoom-in-line" : "ri-zoom-out-line"}
            sx={dir === "out" ? { marginTop: "-1px" } : undefined}
          ></CanvasButton>
        ))}
      </Box>
    </Box>
  );
};

# Map Feature Plan

## Goal

A reusable map component that:
- Shows cadastre parcel polygons (from the French government open tile server)
- Lets the user switch between a **satellite** background and a **vector** background
- Nothing else (no drawing, no selection, no other layers)

---

## Status: implemented ✓

Replaced the OpenStreetMap iframe in `PlanDeSituationModal` with a MapLibre GL map.

**Component:** `packages/frontend/src/features/map/MapLibre.tsx`

---

## Library: MapLibre GL JS (raw, no react-map-gl wrapper)

- `maplibre-gl` installed in `@patrinotes/frontend`
- Used directly via `useRef` + `useEffect` — no React wrapper needed for this read-only use case

---

## Background Layers

| Mode | Source | Type |
|---|---|---|
| **Plan** (default) | Plan IGN (Geopf) | Vector style URL: `https://data.geopf.fr/annexes/ressources/vectorTiles/styles/PLAN.IGN/standard.json` |
| **Satellite** | IGN Geopf | WMTS: `https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&...&LAYER=ORTHOIMAGERY.ORTHOPHOTOS&TILEMATRIXSET=PM` |

Both are free, no API key required. Switching triggers `map.setStyle()`, which fires `style.load` and re-adds the cadastre overlay automatically.

---

## Cadastre Overlay

Always visible. Source: IGN Parcellaire Cadastral Informatisé (source layer `parcelle`, from zoom 15):
```
https://data.geopf.fr/tms/1.0.0/PCI/metadata.json
```

The PCI pads references (section `0D`, numero `0367`); stored references stay unpadded (`D 367`, as in POP).
`parcelFromPci` / `parcelToPci` in `MapLibre.tsx` convert between the two.

Layers added after every style load:
- `parcelles-fill` — semi-transparent white fill (minzoom 15)
- `parcelles-outline` — blue stroke (minzoom 15)
- highlight fill/outline for the selected parcels, labels from zoom 16

---

## Address Centering

Uses the French government geocoding API:
```
https://api-adresse.data.gouv.fr/search/?q={adresse}&limit=1
```

On geocode success: `map.flyTo({ center, zoom: 17 })` + a marker pin.

---

## Possible Next Steps

- Add a buildings layer (`batiments`) for context at high zoom
- Make cadastre a toggleable overlay (add a third toggle button)
- Expose `onCoordinatesChange` prop if a route ever needs to save a location

import type * as MapLibreType from '@maplibre/maplibre-react-native';
import type { StyleSpecification } from '@maplibre/maplibre-react-native';
import { TurboModuleRegistry } from 'react-native';

export type MapLibreModule = typeof MapLibreType;

/**
 * Estilo MapLibre v8 inline con tiles oscuros Carto Dark Matter (basados en OpenStreetMap).
 * Al definirse inline (sin descargar un style.json remoto), el mapa inicia incluso offline
 * mostrando el fondo oscuro `#121212` y el recorrido GeoJSON encima.
 */
export const FORJA_DARK_MAP_STYLE: StyleSpecification = {
  version: 8,
  sources: {
    cartoDark: {
      type: 'raster',
      tiles: [
        'https://a.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png',
        'https://b.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png',
        'https://c.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}@2x.png',
      ],
      tileSize: 256,
      maxzoom: 19,
      attribution: '© OpenStreetMap © CARTO',
    },
  },
  layers: [
    {
      id: 'forja-canvas-bg',
      type: 'background',
      paint: { 'background-color': '#121212' },
    },
    {
      id: 'carto-dark-raster',
      type: 'raster',
      source: 'cartoDark',
      minzoom: 0,
      maxzoom: 22,
    },
  ],
};

let cachedModule: MapLibreModule | null | undefined;

/**
 * Carga `@maplibre/maplibre-react-native` solo si el TurboModule nativo existe en el binario.
 * Evita que `TurboModuleRegistry.getEnforcing("MLRNMapViewModule")` lance al importar en Expo Go,
 * tests unitarios o binarios anteriores sin MapLibre compilado.
 */
export function getMapLibreModule(): MapLibreModule | null {
  if (cachedModule !== undefined) {
    return cachedModule;
  }
  try {
    if (!TurboModuleRegistry.get('MLRNMapViewModule')) {
      cachedModule = null;
      return null;
    }
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    cachedModule = require('@maplibre/maplibre-react-native') as MapLibreModule;
    return cachedModule;
  } catch {
    cachedModule = null;
    return null;
  }
}

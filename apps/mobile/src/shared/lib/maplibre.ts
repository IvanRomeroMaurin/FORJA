import type * as MapLibreType from '@maplibre/maplibre-react-native';
import type { StyleSpecification } from '@maplibre/maplibre-react-native';
import { TurboModuleRegistry } from 'react-native';

export type MapLibreModule = typeof MapLibreType;
export type MapTheme = 'dark' | 'light';

/**
 * Estilos vectoriales de OpenFreeMap (basados en OpenStreetMap, 100% gratuitos,
 * sin API key ni marcas de agua): `dark` carbón y `liberty` claro tipo Google/Apple Maps.
 */
export const FORJA_DARK_MAP_STYLE_URL = 'https://tiles.openfreemap.org/styles/dark';
export const FORJA_LIGHT_MAP_STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';

/**
 * Estilo inline mínimo para modo sin conexión si el estilo remoto todavía no está en caché:
 * garantiza que la ruta GeoJSON y los marcadores se sigan dibujando sobre fondo `#121212`.
 */
export const FORJA_OFFLINE_MAP_STYLE: StyleSpecification = {
  version: 8,
  sources: {},
  layers: [
    {
      id: 'forja-canvas-bg',
      type: 'background',
      paint: { 'background-color': '#121212' },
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

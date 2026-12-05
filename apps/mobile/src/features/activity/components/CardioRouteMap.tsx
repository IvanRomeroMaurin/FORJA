import { useCallback, useMemo, useRef, useState } from 'react';
import { Modal, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { CameraRef, LngLatBounds } from '@maplibre/maplibre-react-native';
import { Crosshair, Maximize2, Moon, Sun, X } from 'lucide-react-native';
import { type CardioRoutePoint, type CardioSplit, computeRouteBounds } from '@forja/domain';
import {
  FORJA_DARK_MAP_STYLE_URL,
  FORJA_LIGHT_MAP_STYLE_URL,
  FORJA_OFFLINE_MAP_STYLE,
  getMapLibreModule,
  type MapLibreModule,
  type MapTheme,
} from '@/shared/lib/maplibre';
import { UI_COLORS } from '@/shared/ui/tokens';
import { CardioRouteSvgFallback } from './CardioRouteSvgFallback';

interface CardioRouteMapProps {
  points: readonly CardioRoutePoint[];
  splits: readonly CardioSplit[];
  height?: number;
}

const START_COLOR = '#22C55E';

function buildRouteGeoJson(
  points: readonly CardioRoutePoint[],
): GeoJSON.Feature<GeoJSON.LineString> {
  return {
    type: 'Feature',
    properties: {},
    geometry: {
      type: 'LineString',
      coordinates: points.map((p) => [p.lon, p.lat]),
    },
  };
}

function buildEndpointsGeoJson(
  points: readonly CardioRoutePoint[],
): GeoJSON.FeatureCollection<GeoJSON.Point> {
  const first = points[0]!;
  const last = points[points.length - 1]!;
  return {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: { kind: 'start' },
        geometry: { type: 'Point', coordinates: [first.lon, first.lat] },
      },
      {
        type: 'Feature',
        properties: { kind: 'end' },
        geometry: { type: 'Point', coordinates: [last.lon, last.lat] },
      },
    ],
  };
}

interface InteractiveMapCanvasProps {
  maplibre: MapLibreModule;
  routeGeoJson: GeoJSON.Feature<GeoJSON.LineString>;
  endpointsGeoJson: GeoJSON.FeatureCollection<GeoJSON.Point>;
  bounds: LngLatBounds;
  fullSplits: readonly CardioSplit[];
  fullscreen: boolean;
  mapTheme: MapTheme;
  onToggleTheme: () => void;
  onExpand?: () => void;
}

function InteractiveMapCanvas({
  maplibre,
  routeGeoJson,
  endpointsGeoJson,
  bounds,
  fullSplits,
  fullscreen,
  mapTheme,
  onToggleTheme,
  onExpand,
}: InteractiveMapCanvasProps) {
  const cameraRef = useRef<CameraRef>(null);
  const [offlineFallback, setOfflineFallback] = useState(false);
  const { Map, Camera, GeoJSONSource, Layer, Marker } = maplibre;

  const activeStyleUrl =
    mapTheme === 'light' ? FORJA_LIGHT_MAP_STYLE_URL : FORJA_DARK_MAP_STYLE_URL;

  const handleToggleTheme = useCallback(() => {
    setOfflineFallback(false);
    onToggleTheme();
  }, [onToggleTheme]);

  const padding = useMemo(
    () =>
      fullscreen
        ? { top: 96, right: 44, bottom: 72, left: 44 }
        : { top: 36, right: 36, bottom: 36, left: 36 },
    [fullscreen],
  );

  const recenter = useCallback(() => {
    cameraRef.current?.fitBounds(bounds, {
      padding,
      duration: 450,
      easing: 'ease',
    });
  }, [bounds, padding]);

  return (
    <View className="flex-1">
      <Map
        style={{ flex: 1 }}
        mapStyle={offlineFallback ? FORJA_OFFLINE_MAP_STYLE : activeStyleUrl}
        onDidFailLoadingMap={() => setOfflineFallback(true)}
        // En tarjeta dentro de ScrollView, TextureView respeta border-radius sin parpadeo en Android.
        androidView={fullscreen ? 'surface' : 'texture'}
        dragPan
        touchZoom
        doubleTapZoom
        touchRotate={fullscreen}
        touchPitch={false}
        logo={false}
        attribution
        attributionPosition={{ bottom: 6, left: 6 }}
        compass={fullscreen}
        compassPosition={{ top: 96, left: 12 }}
        scaleBar={false}
      >
        <Camera ref={cameraRef} initialViewState={{ bounds, padding }} minZoom={3} maxZoom={19} />

        <GeoJSONSource id="forja-route-source" data={routeGeoJson} tolerance={0}>
          <Layer
            id="forja-route-glow"
            type="line"
            layout={{ 'line-cap': 'round', 'line-join': 'round' }}
            paint={{
              'line-color': UI_COLORS.accent,
              'line-opacity': 0.28,
              'line-width': 11,
            }}
          />
          <Layer
            id="forja-route-line"
            type="line"
            layout={{ 'line-cap': 'round', 'line-join': 'round' }}
            paint={{
              'line-color': UI_COLORS.accent,
              'line-width': 4,
            }}
          />
        </GeoJSONSource>

        <GeoJSONSource id="forja-endpoints-source" data={endpointsGeoJson}>
          <Layer
            id="forja-start-point"
            type="circle"
            filter={['==', ['get', 'kind'], 'start']}
            paint={{
              'circle-radius': 6.5,
              'circle-color': START_COLOR,
              'circle-stroke-width': 2.5,
              'circle-stroke-color': UI_COLORS.bg,
            }}
          />
          <Layer
            id="forja-end-point"
            type="circle"
            filter={['==', ['get', 'kind'], 'end']}
            paint={{
              'circle-radius': 6.5,
              'circle-color': UI_COLORS.accent,
              'circle-stroke-width': 2.5,
              'circle-stroke-color': mapTheme === 'light' ? UI_COLORS.bg : UI_COLORS.ink,
            }}
          />
        </GeoJSONSource>

        {fullSplits.map((split) => (
          <Marker
            key={`split-${split.splitNumber}`}
            id={`split-${split.splitNumber}`}
            lngLat={[split.marker.lon, split.marker.lat]}
            anchor="center"
          >
            <View className="h-5 w-5 items-center justify-center rounded-full border border-cardio bg-surface">
              <Text className="text-[10px] font-bold text-ink">{split.splitNumber}</Text>
            </View>
          </Marker>
        ))}
      </Map>

      <View
        className="absolute right-2.5 gap-2"
        style={{ top: fullscreen ? undefined : 10, bottom: fullscreen ? 28 : undefined }}
      >
        <Pressable
          accessibilityLabel={
            mapTheme === 'dark' ? 'Cambiar a mapa claro' : 'Cambiar a mapa oscuro'
          }
          onPress={handleToggleTheme}
          className="h-10 w-10 items-center justify-center rounded-xl border border-line bg-surface/90 active:opacity-80"
        >
          {mapTheme === 'dark' ? (
            <Sun size={18} color={UI_COLORS.ink} />
          ) : (
            <Moon size={18} color={UI_COLORS.ink} />
          )}
        </Pressable>
        <Pressable
          accessibilityLabel="Centrar recorrido"
          onPress={recenter}
          className="h-10 w-10 items-center justify-center rounded-xl border border-line bg-surface/90 active:opacity-80"
        >
          <Crosshair size={18} color={UI_COLORS.ink} />
        </Pressable>
        {!fullscreen && onExpand ? (
          <Pressable
            accessibilityLabel="Ampliar mapa"
            onPress={onExpand}
            className="h-10 w-10 items-center justify-center rounded-xl border border-line bg-surface/90 active:opacity-80"
          >
            <Maximize2 size={18} color={UI_COLORS.ink} />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

export function CardioRouteMap({ points, splits, height = 240 }: CardioRouteMapProps) {
  const [fullscreen, setFullscreen] = useState(false);
  const [mapTheme, setMapTheme] = useState<MapTheme>('dark');
  const insets = useSafeAreaInsets();
  const maplibre = useMemo(() => getMapLibreModule(), []);
  const toggleTheme = useCallback(
    () => setMapTheme((prev) => (prev === 'dark' ? 'light' : 'dark')),
    [],
  );

  const routeBounds = useMemo(() => computeRouteBounds(points), [points]);
  const lngLatBounds = useMemo<LngLatBounds | null>(
    () =>
      routeBounds
        ? [routeBounds.west, routeBounds.south, routeBounds.east, routeBounds.north]
        : null,
    [routeBounds],
  );
  const routeGeoJson = useMemo(() => buildRouteGeoJson(points), [points]);
  const endpointsGeoJson = useMemo(
    () => (points.length >= 2 ? buildEndpointsGeoJson(points) : null),
    [points],
  );
  const fullSplits = useMemo(() => splits.filter((split) => !split.isPartial), [splits]);

  if (points.length < 2 || !lngLatBounds || !endpointsGeoJson) {
    return null;
  }

  return (
    <View className="mx-4 mb-3 rounded-2xl bg-surface p-4">
      <View className="mb-3 flex-row items-center justify-between">
        <Text className="text-[15px] font-semibold text-ink">Recorrido GPS</Text>
        <View className="flex-row items-center gap-3">
          <View className="flex-row items-center gap-1.5">
            <View className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: START_COLOR }} />
            <Text className="text-[12px] text-ink-muted">Inicio</Text>
          </View>
          <View className="flex-row items-center gap-1.5">
            <View
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: UI_COLORS.accent }}
            />
            <Text className="text-[12px] text-ink-muted">Fin</Text>
          </View>
        </View>
      </View>

      {maplibre ? (
        <>
          <View className="overflow-hidden rounded-xl bg-canvas" style={{ height }}>
            <InteractiveMapCanvas
              maplibre={maplibre}
              routeGeoJson={routeGeoJson}
              endpointsGeoJson={endpointsGeoJson}
              bounds={lngLatBounds}
              fullSplits={fullSplits}
              fullscreen={false}
              mapTheme={mapTheme}
              onToggleTheme={toggleTheme}
              onExpand={() => setFullscreen(true)}
            />
          </View>

          <Modal
            visible={fullscreen}
            animationType="slide"
            statusBarTranslucent
            onRequestClose={() => setFullscreen(false)}
          >
            <View className="flex-1 bg-canvas">
              <InteractiveMapCanvas
                maplibre={maplibre}
                routeGeoJson={routeGeoJson}
                endpointsGeoJson={endpointsGeoJson}
                bounds={lngLatBounds}
                fullSplits={fullSplits}
                fullscreen
                mapTheme={mapTheme}
                onToggleTheme={toggleTheme}
              />

              <View
                className="absolute left-3 right-3 flex-row items-center justify-between rounded-2xl border border-line bg-surface/95 px-4 py-3"
                style={{ top: insets.top + 10 }}
              >
                <View className="flex-row items-center gap-4">
                  <Text className="text-[15px] font-semibold text-ink">Recorrido GPS</Text>
                  <View className="flex-row items-center gap-1.5">
                    <View
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: START_COLOR }}
                    />
                    <Text className="text-[12px] text-ink-muted">Inicio</Text>
                  </View>
                  <View className="flex-row items-center gap-1.5">
                    <View
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: UI_COLORS.accent }}
                    />
                    <Text className="text-[12px] text-ink-muted">Fin</Text>
                  </View>
                </View>

                <Pressable
                  accessibilityLabel="Cerrar mapa"
                  onPress={() => setFullscreen(false)}
                  className="h-9 w-9 items-center justify-center rounded-xl bg-canvas active:opacity-80"
                >
                  <X size={18} color={UI_COLORS.ink} />
                </Pressable>
              </View>
            </View>
          </Modal>
        </>
      ) : (
        <CardioRouteSvgFallback points={points} splits={splits} height={height} />
      )}
    </View>
  );
}

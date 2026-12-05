import type { CardioRoutePoint } from '../contracts/activity.schema';

export interface CardioSplit {
  splitNumber: number;
  distanceMeters: number;
  isPartial: boolean;
  durationSeconds: number;
  paceMinPerKm: number;
  marker: { lat: number; lon: number };
}

export interface ProjectedPoint {
  x: number;
  y: number;
}

export interface ProjectedSplitMarker extends ProjectedPoint {
  splitNumber: number;
}

export interface ProjectedRoute {
  polyline: ProjectedPoint[];
  start: ProjectedPoint;
  end: ProjectedPoint;
  markers: ProjectedSplitMarker[];
}

export interface RouteBounds {
  west: number;
  south: number;
  east: number;
  north: number;
  center: { lat: number; lon: number };
}

const MIN_PARTIAL_SPLIT_METERS = 50;
// Evita zoom extremo en recorridos muy cortos o puntos estacionarios (~130 m).
const MIN_BOUNDS_SPAN_DEG = 0.0012;

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Calcula parciales por km (o por milla si se pasa `1609.344`) interpolando el punto exacto
 * donde el recorrido cruza cada múltiplo de `splitLengthMeters`. Si sobra un tramo final de
 * al menos 50 m, lo incluye marcado como `isPartial: true`.
 */
export function computeCardioSplits(
  points: readonly CardioRoutePoint[],
  splitLengthMeters = 1000,
): CardioSplit[] {
  if (points.length < 2 || splitLengthMeters <= 0) {
    return [];
  }

  const splits: CardioSplit[] = [];
  let nextThreshold = splitLengthMeters;
  let prevSplitElapsed = points[0]?.elapsedSeconds ?? 0;
  let prevSplitDistance = points[0]?.distanceMeters ?? 0;

  for (let i = 1; i < points.length; i += 1) {
    const prev = points[i - 1]!;
    const curr = points[i]!;
    const deltaMeters = curr.distanceMeters - prev.distanceMeters;
    if (deltaMeters <= 0) {
      continue;
    }

    while (curr.distanceMeters >= nextThreshold) {
      const ratio = (nextThreshold - prev.distanceMeters) / deltaMeters;
      const crossElapsed =
        prev.elapsedSeconds + ratio * (curr.elapsedSeconds - prev.elapsedSeconds);
      const crossLat = prev.lat + ratio * (curr.lat - prev.lat);
      const crossLon = prev.lon + ratio * (curr.lon - prev.lon);
      const segmentMeters = nextThreshold - prevSplitDistance;
      const durationSeconds = Math.max(1, Math.round(crossElapsed - prevSplitElapsed));
      const paceMinPerKm = round2(durationSeconds / 60 / (segmentMeters / 1000));

      splits.push({
        splitNumber: splits.length + 1,
        distanceMeters: Math.round(segmentMeters),
        isPartial: false,
        durationSeconds,
        paceMinPerKm,
        marker: { lat: crossLat, lon: crossLon },
      });

      prevSplitElapsed = crossElapsed;
      prevSplitDistance = nextThreshold;
      nextThreshold += splitLengthMeters;
    }
  }

  const last = points[points.length - 1]!;
  const remainingMeters = last.distanceMeters - prevSplitDistance;
  if (remainingMeters >= MIN_PARTIAL_SPLIT_METERS) {
    const durationSeconds = Math.max(1, Math.round(last.elapsedSeconds - prevSplitElapsed));
    const paceMinPerKm = round2(durationSeconds / 60 / (remainingMeters / 1000));
    splits.push({
      splitNumber: splits.length + 1,
      distanceMeters: Math.round(remainingMeters),
      isPartial: true,
      durationSeconds,
      paceMinPerKm,
      marker: { lat: last.lat, lon: last.lon },
    });
  }

  return splits;
}

/**
 * Proyecta una ruta GPS `(lat, lon)` a coordenadas SVG 2D con corrección de coseno de latitud
 * (proyección equirectangular local) para conservar las proporciones reales del recorrido.
 */
export function projectRouteToViewport(
  points: readonly CardioRoutePoint[],
  markers: ReadonlyArray<{ splitNumber: number; lat: number; lon: number }>,
  width: number,
  height: number,
  padding = 24,
): ProjectedRoute | null {
  if (points.length < 2 || width <= padding * 2 || height <= padding * 2) {
    return null;
  }

  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLon = Infinity;
  let maxLon = -Infinity;

  for (const p of points) {
    if (p.lat < minLat) minLat = p.lat;
    if (p.lat > maxLat) maxLat = p.lat;
    if (p.lon < minLon) minLon = p.lon;
    if (p.lon > maxLon) maxLon = p.lon;
  }

  const midLatRad = (((minLat + maxLat) / 2) * Math.PI) / 180;
  const lonScale = Math.max(0.01, Math.cos(midLatRad));

  const spanX = (maxLon - minLon) * lonScale;
  const spanY = maxLat - minLat;
  const innerW = width - padding * 2;
  const innerH = height - padding * 2;

  const scale =
    spanX === 0 && spanY === 0
      ? 1
      : spanX === 0
        ? innerH / spanY
        : spanY === 0
          ? innerW / spanX
          : Math.min(innerW / spanX, innerH / spanY);

  const drawnW = spanX * scale;
  const drawnH = spanY * scale;
  const offsetX = padding + (innerW - drawnW) / 2;
  const offsetY = padding + (innerH - drawnH) / 2;

  const project = (lat: number, lon: number): ProjectedPoint => ({
    x: round2(offsetX + (lon - minLon) * lonScale * scale),
    // Eje Y invertido: el Norte apunta hacia arriba en pantalla.
    y: round2(offsetY + (maxLat - lat) * scale),
  });

  const polyline = points.map((p) => project(p.lat, p.lon));
  const projectedMarkers = markers.map((m) => ({
    splitNumber: m.splitNumber,
    ...project(m.lat, m.lon),
  }));

  return {
    polyline,
    start: polyline[0]!,
    end: polyline[polyline.length - 1]!,
    markers: projectedMarkers,
  };
}

/** Calcula la caja geográfica `[west, south, east, north]` y el centro del recorrido GPS. */
export function computeRouteBounds(points: readonly CardioRoutePoint[]): RouteBounds | null {
  if (points.length === 0) {
    return null;
  }

  let minLat = Infinity;
  let maxLat = -Infinity;
  let minLon = Infinity;
  let maxLon = -Infinity;

  for (const p of points) {
    if (p.lat < minLat) minLat = p.lat;
    if (p.lat > maxLat) maxLat = p.lat;
    if (p.lon < minLon) minLon = p.lon;
    if (p.lon > maxLon) maxLon = p.lon;
  }

  const centerLat = (minLat + maxLat) / 2;
  const centerLon = (minLon + maxLon) / 2;
  const halfLat = Math.max((maxLat - minLat) / 2, MIN_BOUNDS_SPAN_DEG / 2);
  const halfLon = Math.max((maxLon - minLon) / 2, MIN_BOUNDS_SPAN_DEG / 2);

  return {
    west: centerLon - halfLon,
    south: centerLat - halfLat,
    east: centerLon + halfLon,
    north: centerLat + halfLat,
    center: { lat: centerLat, lon: centerLon },
  };
}

function perpendicularDistanceSquared(
  p: CardioRoutePoint,
  a: CardioRoutePoint,
  b: CardioRoutePoint,
  lonScale: number,
): number {
  const px = p.lon * lonScale;
  const py = p.lat;
  const ax = a.lon * lonScale;
  const ay = a.lat;
  const bx = b.lon * lonScale;
  const by = b.lat;
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) {
    return (px - ax) ** 2 + (py - ay) ** 2;
  }
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
  const projX = ax + t * dx;
  const projY = ay + t * dy;
  return (px - projX) ** 2 + (py - projY) ** 2;
}

/**
 * Reduce una ruta muy larga preservando inicio, fin y todos los giros/esquinas relevantes
 * (simplificación top-K tipo Ramer-Douglas-Peucker) para no cortar esquinas al comprimir.
 */
export function downsampleRoutePoints(
  points: readonly CardioRoutePoint[],
  maxPoints = 1200,
): CardioRoutePoint[] {
  if (points.length <= maxPoints || maxPoints < 2) {
    return [...points];
  }

  const midLat = (points[0]!.lat + points[points.length - 1]!.lat) / 2;
  const lonScale = Math.max(0.01, Math.cos((midLat * Math.PI) / 180));

  type Segment = { start: number; end: number; bestIdx: number; bestDistSq: number };
  const evaluate = (start: number, end: number): Segment | null => {
    if (end - start <= 1) {
      return null;
    }
    const a = points[start]!;
    const b = points[end]!;
    let bestIdx = -1;
    let bestDistSq = -1;
    for (let i = start + 1; i < end; i += 1) {
      const distSq = perpendicularDistanceSquared(points[i]!, a, b, lonScale);
      if (distSq > bestDistSq) {
        bestDistSq = distSq;
        bestIdx = i;
      }
    }
    return bestIdx >= 0 ? { start, end, bestIdx, bestDistSq } : null;
  };

  const kept = new Set<number>([0, points.length - 1]);
  const segments: Segment[] = [];
  const initial = evaluate(0, points.length - 1);
  if (initial) {
    segments.push(initial);
  }

  while (kept.size < maxPoints && segments.length > 0) {
    let pickPos = 0;
    for (let i = 1; i < segments.length; i += 1) {
      if (segments[i]!.bestDistSq > segments[pickPos]!.bestDistSq) {
        pickPos = i;
      }
    }
    const seg = segments.splice(pickPos, 1)[0]!;
    kept.add(seg.bestIdx);
    const left = evaluate(seg.start, seg.bestIdx);
    const right = evaluate(seg.bestIdx, seg.end);
    if (left) segments.push(left);
    if (right) segments.push(right);
  }

  return [...kept].sort((a, b) => a - b).map((idx) => points[idx]!);
}

import { describe, expect, it } from 'vitest';
import {
  type CardioRoutePoint,
  computeCardioSplits,
  computeRouteBounds,
  downsampleRoutePoints,
  projectRouteToViewport,
} from '@forja/domain';

describe('computeCardioSplits', () => {
  it('returns empty array for fewer than 2 points', () => {
    expect(computeCardioSplits([])).toEqual([]);
    expect(
      computeCardioSplits([{ lat: -34.6, lon: -58.38, elapsedSeconds: 0, distanceMeters: 0 }]),
    ).toEqual([]);
  });

  it('interpolates exact 1 km splits and includes a trailing partial split >= 50 m', () => {
    // 2.4 km totales: primer km en 300s (5:00/km), segundo km en 360s (6:00/km), último 400m en 120s (5:00/km).
    const points: CardioRoutePoint[] = [
      { lat: -34.6, lon: -58.38, elapsedSeconds: 0, distanceMeters: 0 },
      { lat: -34.595, lon: -58.38, elapsedSeconds: 150, distanceMeters: 500 },
      { lat: -34.585, lon: -58.38, elapsedSeconds: 480, distanceMeters: 1500 },
      { lat: -34.576, lon: -58.38, elapsedSeconds: 780, distanceMeters: 2400 },
    ];

    const splits = computeCardioSplits(points, 1000);
    expect(splits).toHaveLength(3);

    expect(splits[0]).toMatchObject({
      splitNumber: 1,
      distanceMeters: 1000,
      isPartial: false,
      durationSeconds: 315, // 150 + 0.5 * (480 - 150)
      paceMinPerKm: 5.25,
    });
    expect(splits[1]).toMatchObject({
      splitNumber: 2,
      distanceMeters: 1000,
      isPartial: false,
    });
    expect(splits[2]).toMatchObject({
      splitNumber: 3,
      distanceMeters: 400,
      isPartial: true,
    });
  });

  it('ignores tiny trailing remainder under 50 meters', () => {
    const points: CardioRoutePoint[] = [
      { lat: -34.6, lon: -58.38, elapsedSeconds: 0, distanceMeters: 0 },
      { lat: -34.59, lon: -58.38, elapsedSeconds: 300, distanceMeters: 1000 },
      { lat: -34.5898, lon: -58.38, elapsedSeconds: 310, distanceMeters: 1020 },
    ];
    const splits = computeCardioSplits(points, 1000);
    expect(splits).toHaveLength(1);
    expect(splits[0]?.isPartial).toBe(false);
  });
});

describe('projectRouteToViewport', () => {
  it('projects coordinates inside the padded viewport with north pointing up', () => {
    const points: CardioRoutePoint[] = [
      { lat: -34.61, lon: -58.39, elapsedSeconds: 0, distanceMeters: 0 },
      { lat: -34.6, lon: -58.38, elapsedSeconds: 300, distanceMeters: 1400 },
    ];
    const projected = projectRouteToViewport(
      points,
      [{ splitNumber: 1, lat: -34.605, lon: -58.385 }],
      300,
      200,
      20,
    );

    expect(projected).not.toBeNull();
    expect(projected!.start.y).toBeGreaterThan(projected!.end.y); // Norte arriba
    expect(projected!.start.x).toBeLessThan(projected!.end.x); // Este a la derecha
    expect(projected!.markers).toHaveLength(1);
    expect(projected!.markers[0]!.x).toBeGreaterThanOrEqual(20);
    expect(projected!.markers[0]!.x).toBeLessThanOrEqual(280);
  });

  it('returns null for invalid viewport or fewer than 2 points', () => {
    expect(projectRouteToViewport([], [], 300, 200)).toBeNull();
    expect(
      projectRouteToViewport(
        [
          { lat: 0, lon: 0, elapsedSeconds: 0, distanceMeters: 0 },
          { lat: 1, lon: 1, elapsedSeconds: 10, distanceMeters: 100 },
        ],
        [],
        20,
        20,
        24,
      ),
    ).toBeNull();
  });
});

describe('computeRouteBounds', () => {
  it('returns null for empty routes', () => {
    expect(computeRouteBounds([])).toBeNull();
  });

  it('computes exact bounding box and center for multi-point routes', () => {
    const bounds = computeRouteBounds([
      { lat: -34.61, lon: -58.4, elapsedSeconds: 0, distanceMeters: 0 },
      { lat: -34.59, lon: -58.38, elapsedSeconds: 300, distanceMeters: 2500 },
    ]);
    expect(bounds).not.toBeNull();
    expect(bounds!.west).toBeCloseTo(-58.4, 5);
    expect(bounds!.east).toBeCloseTo(-58.38, 5);
    expect(bounds!.south).toBeCloseTo(-34.61, 5);
    expect(bounds!.north).toBeCloseTo(-34.59, 5);
    expect(bounds!.center.lat).toBeCloseTo(-34.6, 5);
    expect(bounds!.center.lon).toBeCloseTo(-58.39, 5);
  });

  it('enforces a minimum span when points are identical so map zoom stays usable', () => {
    const bounds = computeRouteBounds([
      { lat: -34.6, lon: -58.38, elapsedSeconds: 0, distanceMeters: 0 },
      { lat: -34.6, lon: -58.38, elapsedSeconds: 10, distanceMeters: 0 },
    ]);
    expect(bounds).not.toBeNull();
    expect(bounds!.east - bounds!.west).toBeGreaterThanOrEqual(0.001);
    expect(bounds!.north - bounds!.south).toBeGreaterThanOrEqual(0.001);
  });
});

describe('downsampleRoutePoints', () => {
  it('preserves first and last points while capping length', () => {
    const raw: CardioRoutePoint[] = Array.from({ length: 1000 }, (_, i) => ({
      lat: -34.6 + i * 0.0001,
      lon: -58.38,
      elapsedSeconds: i * 2,
      distanceMeters: i * 5,
    }));
    const sampled = downsampleRoutePoints(raw, 100);
    expect(sampled).toHaveLength(100);
    expect(sampled[0]).toEqual(raw[0]);
    expect(sampled[99]).toEqual(raw[999]);
  });

  it('preserves a sharp 90-degree street corner when compressing a route', () => {
    const northLeg: CardioRoutePoint[] = Array.from({ length: 50 }, (_, i) => ({
      lat: -34.6 + i * 0.00005,
      lon: -58.38,
      elapsedSeconds: i,
      distanceMeters: i * 5,
    }));
    const corner = northLeg[northLeg.length - 1]!;
    const eastLeg: CardioRoutePoint[] = Array.from({ length: 50 }, (_, i) => ({
      lat: corner.lat,
      lon: -58.38 + (i + 1) * 0.00005,
      elapsedSeconds: 50 + i,
      distanceMeters: 250 + (i + 1) * 5,
    }));
    const sampled = downsampleRoutePoints([...northLeg, ...eastLeg], 5);
    expect(sampled).toHaveLength(5);
    expect(sampled).toContainEqual(corner);
  });
});

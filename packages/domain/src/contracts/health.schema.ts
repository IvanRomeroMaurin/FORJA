import { z } from 'zod';

export const DatabaseProbeResultSchema = z.object({
  status: z.enum(['up', 'down']),
  latencyMs: z.number().nonnegative(),
  error: z.string().optional(),
});

export type DatabaseProbeResult = z.infer<typeof DatabaseProbeResultSchema>;

export const HealthResponseSchema = z.object({
  status: z.enum(['ok', 'degraded', 'error']),
  service: z.literal('forja-api'),
  timestamp: z.string().datetime(),
  uptimeSec: z.number().int().nonnegative(),
  checks: z.object({
    database: DatabaseProbeResultSchema,
  }),
});

export type HealthResponse = z.infer<typeof HealthResponseSchema>;

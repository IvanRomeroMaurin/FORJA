import { z } from 'zod';

const DURATION_REGEX = /^(\d+)(s|m|h|d)$/;

const DURATION_MULTIPLIERS_SEC: Record<string, number> = {
  s: 1,
  m: 60,
  h: 3600,
  d: 86400,
};

export function parseDurationToSeconds(duration: string): number {
  const match = DURATION_REGEX.exec(duration.trim());
  if (!match) {
    throw new Error(`Duración inválida: "${duration}". Usá formato <n><s|m|h|d> (ej. 15m, 30d).`);
  }
  const amount = Number(match[1]);
  const unit = match[2] ?? 's';
  const multiplier = DURATION_MULTIPLIERS_SEC[unit] ?? 1;
  return amount * multiplier;
}

const DurationSchema = z
  .string()
  .trim()
  .regex(DURATION_REGEX, 'Formato de duración inválido (ej. 15m, 30d).');

export const DatabaseSslModeSchema = z.enum(['disable', 'require', 'no-verify']);
export type DatabaseSslMode = z.infer<typeof DatabaseSslModeSchema>;

export const ApiEnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  API_HOST: z.string().trim().min(1).default('0.0.0.0'),
  API_PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  PORT: z.coerce.number().int().min(1).max(65535).optional(),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL es obligatoria'),
  DATABASE_SSL: DatabaseSslModeSchema.optional(),
  JWT_ACCESS_SECRET: z.string().min(32, 'JWT_ACCESS_SECRET debe tener al menos 32 caracteres'),
  JWT_REFRESH_SECRET: z.string().min(32, 'JWT_REFRESH_SECRET debe tener al menos 32 caracteres'),
  JWT_ACCESS_TTL: DurationSchema.default('15m'),
  JWT_REFRESH_TTL: DurationSchema.default('30d'),
});

export type ApiEnv = z.infer<typeof ApiEnvSchema>;

export function loadApiEnv(raw: NodeJS.ProcessEnv = process.env): ApiEnv {
  return ApiEnvSchema.parse(raw);
}

/** En PaaS (Fly.io, Render, Railway) la plataforma inyecta `PORT`; en local se usa `API_PORT`. */
export function resolveApiPort(env: Pick<ApiEnv, 'PORT' | 'API_PORT'>): number {
  return env.PORT ?? env.API_PORT;
}

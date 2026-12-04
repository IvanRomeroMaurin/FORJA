# syntax=docker/dockerfile:1

FROM node:22-bookworm-slim AS builder

ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"

RUN corepack enable && corepack prepare pnpm@9.15.0 --activate

WORKDIR /app

# Solo instalamos el subgrafo de @forja/api (+ @forja/domain), evitando bajar Expo/React Native.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc tsconfig.base.json turbo.json ./
COPY packages/domain/package.json ./packages/domain/
COPY apps/api/package.json ./apps/api/

RUN pnpm install --frozen-lockfile --filter @forja/api...

COPY packages/domain ./packages/domain
COPY apps/api ./apps/api

RUN pnpm --filter @forja/domain build && pnpm --filter @forja/api build
# Reinstala solo dependencias de producción en modo aislado desde el store local (sin red y sin hoistear mobile).
RUN rm -rf node_modules apps/api/node_modules packages/domain/node_modules \
  && CI=true pnpm install --prod --frozen-lockfile --offline --config.node-linker=isolated --filter @forja/api...

FROM node:22-bookworm-slim AS runner

ENV NODE_ENV=production
ENV API_HOST=0.0.0.0
ENV PORT=3000

WORKDIR /app

COPY --from=builder /app/package.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/packages/domain/package.json ./packages/domain/
COPY --from=builder /app/packages/domain/dist ./packages/domain/dist
COPY --from=builder /app/packages/domain/node_modules ./packages/domain/node_modules
COPY --from=builder /app/apps/api/package.json ./apps/api/
COPY --from=builder /app/apps/api/dist ./apps/api/dist
COPY --from=builder /app/apps/api/drizzle ./apps/api/drizzle
COPY --from=builder /app/apps/api/node_modules ./apps/api/node_modules

WORKDIR /app/apps/api
USER node
EXPOSE 3000

CMD ["node", "dist/main.js"]

# syntax=docker/dockerfile:1
# ==============================================================================
# AI Forge V3 — Production Multi-Stage Dockerfile (Node.js 22 LTS · Non-Root)
# ==============================================================================
# Build:
#   docker build -t ai-forge-web:0.3.0 .
# Local loopback rehearsal (safe — binds only to 127.0.0.1 on host):
#   docker run --rm -p 127.0.0.1:3100:3000 ai-forge-web:0.3.0
# ==============================================================================

FROM node:22-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:22-bookworm-slim AS builder
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    AI_FORGE_WEB_PUBLIC=1 \
    NEXT_PUBLIC_ENABLE_REFERENCE_ARCHIVE=false

COPY --from=deps /app/node_modules ./node_modules
COPY package.json package-lock.json next.config.ts tsconfig.json postcss.config.mjs next-env.d.ts LICENSE THIRD_PARTY_NOTICES.md ./
COPY scripts ./scripts
COPY src ./src
COPY content ./content
COPY public ./public

# Provisions Pyodide 0.29.5 (SHA-256 verified wheels) & Monaco 0.58.0,
# removes public/data/reference, builds Next.js, stamps .next/WEB_PUBLIC_MARKER.json,
# then strips devDependencies (Playwright, Vitest, ESLint, TypeScript) before runner copy.
RUN npm run build:web && npm prune --omit=dev

FROM node:22-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    AI_FORGE_WEB_PUBLIC=1 \
    NEXT_PUBLIC_ENABLE_REFERENCE_ARCHIVE=false \
    HOST=0.0.0.0 \
    HOSTNAME=0.0.0.0 \
    PORT=3000

COPY --from=builder --chown=node:node /app/package.json /app/package-lock.json /app/next.config.ts /app/LICENSE /app/THIRD_PARTY_NOTICES.md ./
COPY --from=builder --chown=node:node /app/node_modules ./node_modules
COPY --from=builder --chown=node:node /app/.next ./.next
COPY --from=builder --chown=node:node /app/public ./public
COPY --from=builder --chown=node:node /app/content ./content
COPY --from=builder --chown=node:node /app/scripts ./scripts
COPY --from=builder --chown=node:node /app/src/lib/code-runner/pyodidePackages.json ./src/lib/code-runner/pyodidePackages.json

USER node
EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD ["node", "scripts/smoke-web-public.mjs", "--healthcheck"]

CMD ["node", "scripts/start-web-public.mjs"]

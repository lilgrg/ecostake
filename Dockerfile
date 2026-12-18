# ==============================================================================
# EcoStake Autonomous AI Agent Fleet — Production Multi-Stage Dockerfile
# ==============================================================================

# ---- Stage 1: Base & Dependencies ----
FROM node:20-alpine AS base
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@9.15.0 --activate

# ---- Stage 2: Monorepo Builder ----
FROM base AS builder
WORKDIR /app

# Copy dependency manifests
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml turbo.json tsconfig.base.json ./
COPY packages/contracts/package.json ./packages/contracts/
COPY packages/sdk/package.json ./packages/sdk/
COPY packages/oracle/package.json ./packages/oracle/
COPY packages/agents/package.json ./packages/agents/
COPY apps/dashboard/package.json ./apps/dashboard/

# Install dependencies (fetch & link)
RUN pnpm install --frozen-lockfile

# Copy source code across workspace
COPY packages/sdk ./packages/sdk
COPY packages/oracle ./packages/oracle
COPY packages/agents ./packages/agents

# Build typescript projects
RUN pnpm --filter @ecostake/sdk build && \
    pnpm --filter @ecostake/oracle build && \
    pnpm --filter @ecostake/agents build

# ---- Stage 3: Production Fleet Runner ----
FROM node:20-alpine AS runner
WORKDIR /app
RUN corepack enable && corepack prepare pnpm@9.15.0 --activate
RUN apk add --no-cache curl

ENV NODE_ENV=production

# Copy build artifacts and node_modules from builder
COPY --from=builder /app /app

# Default port for health checks (overridden per service)
EXPOSE 9100 9101 9102 9103

# Entrypoint fallback
CMD ["pnpm", "--filter", "@ecostake/oracle", "start:daemon"]

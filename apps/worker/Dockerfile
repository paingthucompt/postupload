FROM node:20-alpine AS base
WORKDIR /app
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY tsconfig.base.json ./
COPY apps/worker/package.json ./apps/worker/package.json
COPY packages/shared/package.json ./packages/shared/package.json
RUN npm install -g pnpm@8.15.5
RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm --filter @apps/worker build

FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=base /app/apps/worker/dist ./dist
COPY --from=base /app/node_modules ./node_modules
COPY --from=base /app/apps/worker/node_modules ./apps/worker/node_modules
COPY --from=base /app/package.json /app/pnpm-workspace.yaml /app/tsconfig.base.json ./
COPY --from=base /app/apps/worker/package.json ./apps/worker/package.json
COPY --from=base /app/packages/shared ./packages/shared
CMD ["node", "dist/index.js"]

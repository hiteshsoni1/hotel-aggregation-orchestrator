# ---- build stage ----
# Use Debian (glibc) rather than Alpine (musl): the Temporal SDK's native
# core-bridge ships prebuilt binaries for glibc.
FROM node:20-bookworm-slim AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY tsconfig.json ./
COPY src ./src
RUN npm run build

# ---- runtime stage ----
FROM node:20-bookworm-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN npm ci --omit=dev
COPY --from=build /app/dist ./dist
EXPOSE 3000
# Default command runs the API. The worker service overrides this in compose.
CMD ["node", "dist/index.js"]

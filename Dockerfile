# Build the front end with the full toolchain, then ship only what runs.
FROM node:22-slim AS build
WORKDIR /app
COPY package*.json ./
# The build needs Vite and React; sharp/fbx2gltf are asset tools, not runtime.
RUN npm ci --ignore-scripts
COPY . .
RUN npm run build

FROM node:22-slim AS runtime
ENV NODE_ENV=production
WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev --ignore-scripts && npm cache clean --force

COPY server ./server
COPY --from=build /app/dist ./dist

# Content and uploads live on a mounted volume, never inside the image.
ENV DATA_DIR=/data/db \
    UPLOAD_DIR=/data/uploads \
    API_PORT=5176
RUN mkdir -p /data/db /data/uploads && chown -R node:node /data

USER node
EXPOSE 5176

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s \
  CMD node -e "fetch('http://127.0.0.1:5176/api/content').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

CMD ["node", "server/index.js"]

# 1. Construye la página
FROM node:24-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY shared ./shared
COPY client ./client
RUN npm run build

# 2. Deja solo lo necesario para funcionar
FROM node:24-slim
ENV NODE_ENV=production DATA_FOLDER=/data
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY shared ./shared
COPY server ./server
COPY --from=build /app/dist ./dist
RUN mkdir /data && chown node:node /data
USER node
VOLUME /data
EXPOSE 3000
HEALTHCHECK CMD node -e "fetch('http://localhost:3000/api/salud').then(response => process.exit(response.ok ? 0 : 1), () => process.exit(1))"
CMD ["npm", "start"]

FROM node:22-bookworm-slim
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts --no-audit --no-fund
COPY src/settings.js src/server.js src/providers.js src/schema.json ./src/
COPY scripts/check.js ./scripts/
COPY src/public ./src/public
ENV SHIPSHOT_CONTAINER=1
RUN mkdir /app/data && chown node:node /app/data
USER node
EXPOSE 4178
CMD ["node","src/server.js"]

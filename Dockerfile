FROM node:22-bookworm-slim
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts --no-audit --no-fund
COPY check.js server.js providers.js schema.json ./
COPY public ./public
ENV SHIPSHOT_CONTAINER=1
USER node
EXPOSE 4178
CMD ["node","server.js"]

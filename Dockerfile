FROM node:22-bookworm-slim
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts --no-audit --no-fund
COPY settings.js check.js server.js providers.js schema.json ./
COPY public ./public
ENV SHIPSHOT_CONTAINER=1
RUN mkdir /app/data && chown node:node /app/data
USER node
EXPOSE 4178
CMD ["node","server.js"]

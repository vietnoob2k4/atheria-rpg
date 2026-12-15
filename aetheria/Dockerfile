FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts --no-audit --no-fund
COPY --chown=node:node server.mjs ./
COPY --chown=node:node lib ./lib
COPY --chown=node:node db ./db
COPY --chown=node:node client ./client
COPY --chown=node:node dist ./dist
USER node
EXPOSE 4173
CMD ["node", "server.mjs"]

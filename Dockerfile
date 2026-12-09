# One image for both parts. docker-compose.yml runs it once as the BFF and once as the website.
FROM node:26-alpine
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# Next.js fixes the /api address at build time.
ENV BFF_URL=http://bff:4100
RUN npm run build && npm prune --omit=dev
ENV NODE_ENV=production
USER node

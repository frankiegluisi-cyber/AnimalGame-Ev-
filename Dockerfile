# Stage 1: Build Vite frontend
FROM node:22-alpine AS builder
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

ARG VITE_USE_GEMINI_TTS=false
ENV VITE_USE_GEMINI_TTS=${VITE_USE_GEMINI_TTS}

RUN npm run build

# Stage 2: Production Cloud Run server
FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=8080

COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/server.ts ./server.ts
COPY --from=builder /app/src/game/petEngine.ts ./src/game/petEngine.ts

EXPOSE 8080

CMD ["npx", "tsx", "server.ts"]

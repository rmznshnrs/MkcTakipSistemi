FROM node:22-alpine AS derle
WORKDIR /uygulama
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:22-alpine
WORKDIR /uygulama
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1
COPY --from=derle /uygulama ./
EXPOSE 3000
CMD ["npx", "next", "start", "-p", "3000"]

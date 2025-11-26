FROM oven/bun:1.2.22 AS builder

WORKDIR /app

COPY . .

RUN bun install --frozen-lockfile

RUN bun build ./server --compile --outfile ./server

RUN bun run build

FROM ubuntu:22.04

WORKDIR /app

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/server ./server

CMD [ "/app/server" ]

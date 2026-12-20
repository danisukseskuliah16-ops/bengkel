# Stage 1: Build Vite + Inertia React frontend assets...
FROM node:24-slim AS frontend
WORKDIR /build
COPY package.json package-lock.json ./
RUN npm ci
COPY vite.config.ts tsconfig.json ./
COPY resources ./resources
COPY public ./public
RUN npm run build

# Stage 2: Compile single native Laravel Rust binary (run on GitHub Actions, NOT Render Free 512MB)...
FROM rust:1.100-slim AS backend
WORKDIR /build
RUN apt-get update && apt-get install -y --no-install-recommends pkg-config libssl-dev ca-certificates && rm -rf /var/lib/apt/lists/*
COPY Cargo.toml Cargo.lock build.rs rustfmt.toml ./
COPY .cargo ./.cargo
COPY src ./src
COPY database ./database
COPY resources/views ./resources/views
COPY --from=frontend /build/public/build ./public/build
ENV CARGO_BUILD_BUILD_DIR=/build/target
RUN cargo build --release --locked

# Stage 3: Minimal runtime container for Render Free (512 MB RAM)...
FROM debian:bookworm-slim AS runtime
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates libssl3 && rm -rf /var/lib/apt/lists/*
COPY --from=backend /build/target/release/app /app/app
COPY --from=frontend /build/public /app/public
COPY resources/views /app/resources/views
RUN groupadd --system --gid 10001 appgroup \
    && useradd --system --uid 10001 --gid appgroup --no-create-home appuser \
    && mkdir -p /app/storage/app/private/evidences /app/storage/logs \
    && chown -R appuser:appgroup /app/storage

USER appuser

ENV APP_ENV=production
ENV APP_DEBUG=false
ENV INERTIA_SSR=false
EXPOSE 8000

CMD ["sh", "-c", "./app migrate --force && exec ./app serve --host 0.0.0.0 --port ${PORT:-8000}"]

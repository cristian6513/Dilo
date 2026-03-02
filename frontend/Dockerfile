# --- Build Stage ---
FROM node:20-alpine AS builder

WORKDIR /app

# Install native build tools required by gifsicle, mozjpeg and other native addons
RUN apk add --no-cache \
    autoconf \
    automake \
    libtool \
    nasm \
    gcc \
    g++ \
    make \
    python3 \
    pkgconf \
    libpng-dev \
    zlib-dev

# Copy package files and install dependencies
COPY package*.json ./
RUN npm ci --frozen-lockfile

# Build arg for Wompi public key (baked into JS bundle at build time)
ARG VITE_WOMPI_PUBLIC_KEY
ENV VITE_WOMPI_PUBLIC_KEY=$VITE_WOMPI_PUBLIC_KEY

# Copy source and build
COPY . .
RUN npm run build

# --- Runtime Stage: serve with nginx ---
FROM nginx:1.27-alpine

# Remove default nginx config
RUN rm /etc/nginx/conf.d/default.conf

# Copy custom nginx config
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copy built assets
COPY --from=builder /app/dist /usr/share/nginx/html

# Health check — verifica que nginx sirve el SPA (no el API, eso lo monitorea el backend)
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD wget -qO /dev/null http://127.0.0.1/ || exit 1

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]

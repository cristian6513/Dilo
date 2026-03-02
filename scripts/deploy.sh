#!/bin/bash
# ============================================================
# DILO — Script de deployment en VPS
# Uso:
#   ./deploy.sh            → Full deploy (todo)
#   ./deploy.sh backend    → Solo backend
#   ./deploy.sh frontend   → Solo frontend
#   ./deploy.sh pull       → Solo git pull (sin rebuild)
# ============================================================
set -euo pipefail

APP_DIR="/var/www/dilo"
COMPOSE="docker compose"
TARGET="${1:-all}"

log() { echo -e "\033[0;34m[DILO Deploy]\033[0m $*"; }
success() { echo -e "\033[0;32m[✓]\033[0m $*"; }
error() { echo -e "\033[0;31m[✗]\033[0m $*"; exit 1; }

cd "$APP_DIR" || error "No se encontró $APP_DIR"

# ── 1. Git pull ────────────────────────────────────────────
log "Actualizando código desde git..."
git fetch origin main
LOCAL=$(git rev-parse HEAD)
REMOTE=$(git rev-parse origin/main)

if [ "$LOCAL" = "$REMOTE" ] && [ "$TARGET" = "all" ]; then
  log "No hay cambios nuevos en main. Usa './deploy.sh backend' para forzar rebuild."
fi

git pull origin main
success "Código actualizado ($(git rev-parse --short HEAD))"

# ── 2. Cargar .env para variables ──────────────────────────
if [ -f .env ]; then
  export $(grep -v '^#' .env | grep -v '^$' | xargs)
fi

# ── 3. Rebuild selectivo ───────────────────────────────────
case "$TARGET" in
  backend)
    log "Rebuilding backend..."
    $COMPOSE build backend
    $COMPOSE up -d backend
    success "Backend actualizado"
    ;;
  frontend)
    log "Rebuilding frontend..."
    $COMPOSE build frontend
    $COMPOSE up -d frontend
    success "Frontend actualizado"
    ;;
  pull)
    success "Solo pull, sin rebuild"
    ;;
  all)
    log "Rebuilding backend y frontend..."
    $COMPOSE build backend frontend
    log "Reemplazando contenedores con zero-downtime..."
    $COMPOSE up -d --no-deps backend
    sleep 3  # Dar tiempo al backend a levantar antes de que frontend lo necesite
    $COMPOSE up -d --no-deps frontend
    success "Full deploy completado"
    ;;
  *)
    error "Target desconocido: $TARGET. Usa: all | backend | frontend | pull"
    ;;
esac

# ── 4. Health check post-deploy ────────────────────────────
log "Verificando salud de los servicios..."
sleep 5

BACKEND_HEALTH=$(docker inspect --format='{{.State.Health.Status}}' dilo_backend 2>/dev/null || echo "no-health")
FRONTEND_UP=$(docker inspect -f '{{.State.Running}}' dilo_frontend 2>/dev/null || echo "false")

if [ "$FRONTEND_UP" = "true" ]; then
  # HTTP check
  HTTP_STATUS=$(curl -s -o /dev/null -w "%{http_code}" http://localhost/ --max-time 10 || echo "000")
  if [ "$HTTP_STATUS" = "200" ]; then
    success "Frontend responde HTTP $HTTP_STATUS"
  else
    echo "⚠️  Frontend devuelve HTTP $HTTP_STATUS"
  fi
fi

log "Backend health: $BACKEND_HEALTH"
log "Contenedores activos:"
docker compose ps --format "table {{.Name}}\t{{.Status}}\t{{.Ports}}"

success "=== Deploy finalizado ($(git rev-parse --short HEAD)) ==="

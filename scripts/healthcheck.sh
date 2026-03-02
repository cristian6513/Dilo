#!/bin/bash
# ============================================================
# DILO — Monitor de salud de servicios
# Cron recomendado: */5 * * * * /var/www/dilo/scripts/healthcheck.sh
# Envía alerta si algún servicio está caído
# ============================================================
set -uo pipefail

# ── Configuración ──────────────────────────────────────────
APP_URL="https://solodilo.cloud"
API_URL="https://solodilo.cloud/api/health"
ALERT_WEBHOOK="${HEALTH_ALERT_WEBHOOK:-}"   # URL Slack/Discord webhook
LOG_FILE="/var/log/dilo/healthcheck.log"
COOLDOWN_FILE="/tmp/dilo_alert_sent"
COOLDOWN_MINUTES=30   # No repetir alerta por 30 min

CONTAINERS=("dilo_caddy" "dilo_frontend" "dilo_backend" "dilo_db" "dilo_redis")

# ── Funciones ──────────────────────────────────────────────
mkdir -p "$(dirname $LOG_FILE)"
log() { echo "[$(date +'%Y-%m-%d %H:%M:%S')] $*" | tee -a "$LOG_FILE"; }

alert() {
  local msg="$1"
  # Cooldown: no spamear alertas
  if [ -f "$COOLDOWN_FILE" ]; then
    local last_alert=$(cat "$COOLDOWN_FILE")
    local now=$(date +%s)
    local diff=$(( (now - last_alert) / 60 ))
    if [ "$diff" -lt "$COOLDOWN_MINUTES" ]; then
      log "⏱ Alerta en cooldown (${diff}/${COOLDOWN_MINUTES} min)"
      return
    fi
  fi

  log "🚨 ENVIANDO ALERTA: $msg"
  date +%s > "$COOLDOWN_FILE"

  if [ -n "$ALERT_WEBHOOK" ]; then
    curl -s -X POST "$ALERT_WEBHOOK" \
      -H "Content-Type: application/json" \
      -d "{\"text\":\"🚨 [DILO Monitor] ${msg}\"}" \
      --max-time 10 || true
  fi
}

# ── Checks ─────────────────────────────────────────────────
FAILURES=()

# 1. Verificar contenedores Docker (también detecta restart loops)
for container in "${CONTAINERS[@]}"; do
  STATUS=$(docker inspect -f '{{.State.Running}}' "$container" 2>/dev/null || echo "missing")
  RESTARTS=$(docker inspect -f '{{.RestartCount}}' "$container" 2>/dev/null || echo "0")
  if [ "$STATUS" != "true" ]; then
    FAILURES+=("Contenedor $container está DOWN (status: $STATUS)")
    log "❌ $container: DOWN"
  elif [ "$RESTARTS" -gt 3 ]; then
    FAILURES+=("Contenedor $container en crash loop (${RESTARTS} reinicios)")
    log "⚠️  $container: crash loop (${RESTARTS} reinicios)"
  fi
done

# 2. HTTP check al frontend (curl -w siempre escribe http_code, no usar || echo)
HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" "$APP_URL" --max-time 15 || true)
HTTP_CODE="${HTTP_CODE:-000}"
if [ "$HTTP_CODE" != "200" ]; then
  FAILURES+=("Frontend devuelve HTTP $HTTP_CODE (esperado 200)")
  log "❌ HTTP $APP_URL → $HTTP_CODE"
fi

# 3. API health check
API_CODE=$(curl -s -o /dev/null -w "%{http_code}" "$API_URL" --max-time 10 || true)
API_CODE="${API_CODE:-000}"
if [ "$API_CODE" != "200" ]; then
  FAILURES+=("API /health devuelve HTTP $API_CODE")
  log "❌ API health → $API_CODE"
fi

# 4. Uso de disco (alerta si >85%)
DISK_USAGE=$(df / | awk 'NR==2 {print int($5)}')
if [ "$DISK_USAGE" -gt 85 ]; then
  FAILURES+=("Disco al ${DISK_USAGE}% — crítico")
  log "⚠️  Disco: ${DISK_USAGE}%"
fi

# ── Resultado ──────────────────────────────────────────────
if [ ${#FAILURES[@]} -eq 0 ]; then
  log "✅ Todos los servicios OK | HTTP: $HTTP_CODE | Disco: ${DISK_USAGE}%"
  # Limpiar cooldown si todo está bien
  rm -f "$COOLDOWN_FILE"
else
  FAILURE_MSG=$(IFS=$'\n'; echo "${FAILURES[*]}")
  alert "Servidor DILO con problemas:\n${FAILURE_MSG}"
  log "Total fallas: ${#FAILURES[@]}"
fi

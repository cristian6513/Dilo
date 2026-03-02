#!/bin/bash
# ============================================================
# DILO — Backup automático de PostgreSQL
# Ubicación en VPS: /var/www/dilo/scripts/backup.sh
# Cron recomendado: 0 3 * * * /var/www/dilo/scripts/backup.sh
# ============================================================
set -euo pipefail

# ── Cargar .env para obtener DB_USER, DB_NAME, BACKUP_ALERT_WEBHOOK ──────────
APP_DIR="/var/www/dilo"
if [ -f "${APP_DIR}/.env" ]; then
  set -a
  # shellcheck source=/dev/null
  source "${APP_DIR}/.env"
  set +a
fi

# ── Configuración ──────────────────────────────────────────
BACKUP_DIR="/var/backups/dilo"
CONTAINER="dilo_db"
DB_NAME="${DB_NAME:-dilo_db}"
DB_USER="${DB_USER:-dilo_user}"
RETENTION_DAYS=7          # Mantener backups de los últimos 7 días
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_FILE="${BACKUP_DIR}/dilo_backup_${TIMESTAMP}.sql.gz"

# Webhook de alerta (opcional — pegar URL de Slack/Discord/UptimeRobot)
ALERT_WEBHOOK="${BACKUP_ALERT_WEBHOOK:-}"

# ── Funciones ──────────────────────────────────────────────
log() { echo "[$(date +'%Y-%m-%d %H:%M:%S')] $*"; }

alert() {
  local status="$1" msg="$2"
  log "$msg"
  if [ -n "$ALERT_WEBHOOK" ]; then
    curl -s -X POST "$ALERT_WEBHOOK" \
      -H "Content-Type: application/json" \
      -d "{\"text\":\"[DILO Backup] ${status}: ${msg}\"}" \
      --max-time 10 || true
  fi
}

# ── Main ───────────────────────────────────────────────────
log "=== Iniciando backup de PostgreSQL ==="

# Crear directorio de backups si no existe
mkdir -p "$BACKUP_DIR"

# Verificar que el contenedor está corriendo
if ! docker inspect -f '{{.State.Running}}' "$CONTAINER" 2>/dev/null | grep -q "true"; then
  alert "❌ ERROR" "El contenedor $CONTAINER no está corriendo. Backup cancelado."
  exit 1
fi

# Ejecutar pg_dump dentro del contenedor y comprimir
log "Ejecutando pg_dump en contenedor $CONTAINER..."
if docker exec "$CONTAINER" pg_dump -U "$DB_USER" "$DB_NAME" | gzip > "$BACKUP_FILE"; then
  SIZE=$(du -sh "$BACKUP_FILE" | cut -f1)
  log "✅ Backup exitoso: $BACKUP_FILE ($SIZE)"
  alert "✅ OK" "Backup completado: $(basename $BACKUP_FILE) ($SIZE)"
else
  alert "❌ ERROR" "Falló el backup de PostgreSQL. Revisar logs en VPS."
  exit 1
fi

# Eliminar backups más antiguos que RETENTION_DAYS días
log "Limpiando backups anteriores a ${RETENTION_DAYS} días..."
find "$BACKUP_DIR" -name "dilo_backup_*.sql.gz" -mtime "+${RETENTION_DAYS}" -delete
REMAINING=$(ls "$BACKUP_DIR" | grep -c "dilo_backup_" || true)
log "Backups retenidos: $REMAINING"

log "=== Backup completado ==="

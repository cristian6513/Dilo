import os
import json
import re
import logging
import html as html_mod
import unicodedata
import threading
import secrets
from concurrent.futures import ThreadPoolExecutor
from cryptography.fernet import Fernet, InvalidToken

# Configure Logging
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

from flask import Flask, jsonify, request, Response
from sqlalchemy.sql import func
from sqlalchemy import text as sa_text
from sqlalchemy.orm import joinedload, subqueryload
from sqlalchemy.exc import IntegrityError
from flask_sqlalchemy import SQLAlchemy
from flask_cors import CORS
from dotenv import load_dotenv
# datetime imported below with timedelta
from openai import OpenAI
from pgvector.sqlalchemy import Vector
from pypdf import PdfReader
import io
import math
import hmac
import hashlib
import pytz
from urllib.parse import parse_qsl
import requests as _requests
import stripe
import resend
import uuid
# Auth & Security
from flask_bcrypt import Bcrypt
from flask_jwt_extended import JWTManager, create_access_token, jwt_required, get_jwt_identity, decode_token
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address

def get_real_ip():
    """Read real client IP from X-Forwarded-For (set by Caddy/Nginx reverse proxy).
    Falls back to request.remote_addr if no proxy header is present."""
    forwarded_for = request.headers.get("X-Forwarded-For", "")
    if forwarded_for:
        # X-Forwarded-For can be a comma-separated list; first entry is the original client
        return forwarded_for.split(",")[0].strip()
    return request.remote_addr
from datetime import datetime, timedelta, timezone

load_dotenv()

# Sentry — error monitoring (optional: only activates when SENTRY_DSN is set in .env)
_sentry_dsn = os.getenv("SENTRY_DSN")
if _sentry_dsn:
    import sentry_sdk
    from sentry_sdk.integrations.flask import FlaskIntegration
    sentry_sdk.init(
        dsn=_sentry_dsn,
        integrations=[FlaskIntegration()],
        traces_sample_rate=0.05,   # 5% of requests for performance tracing
        send_default_pii=False,    # GDPR: no PII in events
    )
    logger.info("✅ Sentry initialized")

app = Flask(__name__)
# SECURITY: Restrict CORS to known frontend origins only
allowed_origins = [
    "http://localhost:5173",
    "http://localhost:5174",
    "http://localhost:5175",
    "http://localhost:5176",
    "http://localhost:5177",
    "http://localhost:5178",
    "http://localhost:5179",
    "http://localhost:5180",
    "http://127.0.0.1:5173",
    "https://solodilo.cloud",
    "https://www.solodilo.cloud"
]
CORS(app, resources={r"/api/*": {"origins": allowed_origins}}, supports_credentials=True)

# SECURITY: Limit max upload/request size to 20 MB (PDFs + product images)
app.config['MAX_CONTENT_LENGTH'] = 20 * 1024 * 1024



# Rate Limiter Configuration
is_dev = os.getenv('FLASK_ENV') == 'development'
default_limits = ["100000 per day", "20000 per hour"] if is_dev else ["10000 per day", "2000 per hour"]
# Use Redis for shared rate limiting across gunicorn workers; fall back to memory in dev
_redis_url = os.getenv('REDIS_URL')
_limiter_storage = _redis_url if _redis_url else "memory://"
if not _redis_url and not is_dev:
    logger.warning("REDIS_URL not set — using in-memory rate limiter (not shared across workers)")
limiter = Limiter(
    get_real_ip,
    app=app,
    default_limits=default_limits,
    storage_uri=_limiter_storage
)

# SECURITY: DATABASE_URL must be set — crash early if missing
_db_url = os.getenv('DATABASE_URL')
if not _db_url:
    raise RuntimeError("CRITICAL: DATABASE_URL environment variable is not set.")
app.config['SQLALCHEMY_DATABASE_URI'] = _db_url
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
# Connection pooling: 4 workers × 2 threads = 8 concurrent connections max
app.config['SQLALCHEMY_ENGINE_OPTIONS'] = {
    'pool_size': 5,           # Conexiones persistentes en el pool
    'max_overflow': 10,       # Conexiones adicionales bajo pico
    'pool_timeout': 30,       # Segundos esperando una conexión libre
    'pool_recycle': 1800,     # Reciclar conexiones cada 30 min (evita timeouts de red)
    'pool_pre_ping': True,    # Validar conexión antes de usarla (evita "connection closed")
}

# SECURITY: JWT secret must be set in production — crash early if missing or weak
jwt_secret = os.getenv('JWT_SECRET_KEY')
_is_production = os.getenv('FLASK_ENV', '').lower() not in ('development', 'dev', 'test')
if not jwt_secret:
    if _is_production:
        raise RuntimeError("CRITICAL: JWT_SECRET_KEY must be set in production!")
    jwt_secret = 'dev-secret-change-in-prod'
    logger.warning("Using default JWT secret — ONLY acceptable in development!")
elif len(jwt_secret) < 32 and _is_production:
    raise RuntimeError("CRITICAL: JWT_SECRET_KEY is too short (minimum 32 characters).")
app.config['JWT_SECRET_KEY'] = jwt_secret

# SECURITY: At-rest encryption for API tokens (WhatsApp/Telegram)
_fernet_key = os.getenv('FERNET_KEY')
if not _fernet_key:
    if _is_production:
        raise RuntimeError("CRITICAL: FERNET_KEY must be set in production!")
    _fernet_key = Fernet.generate_key().decode()
    logger.warning("FERNET_KEY not set — ephemeral key in use (tokens lost on restart)")
_fernet = Fernet(_fernet_key.encode() if isinstance(_fernet_key, str) else _fernet_key)

def encrypt_token(token: str) -> str:
    return _fernet.encrypt(token.encode()).decode()

def decrypt_token(stored) -> str | None:
    """Decrypt stored token. Falls back to plaintext for legacy unencrypted values (lazy migration)."""
    if not stored:
        return None
    try:
        return _fernet.decrypt(stored.encode()).decode()
    except (InvalidToken, Exception):
        return stored  # Legacy plaintext — still works, encrypted on next save

# Thread pool for background async tasks (WA/TG webhooks) — bounded to avoid unbounded thread growth
_executor = ThreadPoolExecutor(max_workers=20)

# Stripe Configuration
stripe.api_key = os.getenv('STRIPE_SECRET_KEY')
endpoint_secret = os.getenv('STRIPE_WEBHOOK_SECRET')

db = SQLAlchemy(app)
bcrypt = Bcrypt(app)
jwt = JWTManager(app)
client = OpenAI(api_key=os.getenv('OPENAI_API_KEY'), timeout=90.0)

resend.api_key = os.getenv('RESEND_API_KEY')


# SECURITY: Add protective headers to all responses
@app.after_request
def set_security_headers(response):
    response.headers['X-Content-Type-Options'] = 'nosniff'
    # X-Frame-Options: skip for static files and embed-related API routes
    # so the widget iframe can load logos and make API calls from external sites
    _path = request.path
    if not (_path.startswith('/static/') or _path.startswith('/api/chat') or _path.startswith('/api/business/')):
        response.headers['X-Frame-Options'] = 'SAMEORIGIN'
    response.headers['X-XSS-Protection'] = '1; mode=block'
    response.headers['Referrer-Policy'] = 'strict-origin-when-cross-origin'
    response.headers['Permissions-Policy'] = 'camera=(), microphone=(), geolocation=()'
    response.headers['Content-Security-Policy'] = (
        "default-src 'self'; "
        "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://checkout.wompi.co https://telegram.org; "
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; "
        "font-src 'self' https://fonts.gstatic.com; "
        "img-src 'self' data: blob: https:; "
        "connect-src 'self' https://api.openai.com https://checkout.wompi.co https://api.resend.com; "
        "frame-src https://checkout.wompi.co; "
        "object-src 'none'; "
        "base-uri 'self'"
    )
    return response


# Ensure upload directories exist (important for Docker volume mount)
os.makedirs(os.path.join(app.root_path, 'static', 'business_logos'), exist_ok=True)
os.makedirs(os.path.join(app.root_path, 'static', 'product_images'), exist_ok=True)


# --- MODELOS DE BASE DE DATOS ---

class User(db.Model):
    __tablename__ = 'users'
    id = db.Column(db.Integer, primary_key=True)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password = db.Column(db.String(200), nullable=False)
    name = db.Column(db.String(100), nullable=True)
    phone = db.Column(db.String(20), nullable=True)
    role = db.Column(db.String(20), default='CLIENT')  # ADMIN | CLIENT | SUPER_ADMIN
    is_active = db.Column(db.Boolean, default=True)
    is_pro = db.Column(db.Boolean, default=False)
    
    # Password Reset
    reset_token = db.Column(db.String(100), nullable=True)
    reset_token_expires = db.Column(db.DateTime, nullable=True)

    businesses = db.relationship('Business', backref='owner', lazy=True)

    def create_reset_token(self):
        # Generate a random token
        reset_token = str(uuid.uuid4())
        # Hash the token before storing it
        self.reset_token = hashlib.sha256(reset_token.encode()).hexdigest()
        self.reset_token_expires = datetime.now(timezone.utc).replace(tzinfo=None) + timedelta(hours=1)
        db.session.commit()
        return reset_token

    def verify_reset_token(self, token):
        # Hash the incoming token to compare with stored hash
        hashed_token = hashlib.sha256(token.encode()).hexdigest()
        # SECURITY: use hmac.compare_digest to prevent timing attacks
        if not hmac.compare_digest(self.reset_token or '', hashed_token):
            return False
        if datetime.now(timezone.utc).replace(tzinfo=None) > self.reset_token_expires:
            return False
        return True


class Business(db.Model):
    __tablename__ = 'businesses'
    id = db.Column(db.Integer, primary_key=True)
    owner_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)

    name = db.Column(db.String(100), nullable=False)
    category = db.Column(db.String(50), nullable=False)
    plan_tier = db.Column(db.String(20), default='FREE')
    raw_context = db.Column(db.Text, nullable=True)

    # Bot & Usage Control
    is_bot_active = db.Column(db.Boolean, default=True)
    conversations_count = db.Column(db.Integer, default=0)
    plan_expires_at = db.Column(db.DateTime, nullable=True)  # null = no expiration (FREE)
    
    # Geolocation
    address = db.Column(db.Text, nullable=True)
    latitude = db.Column(db.Float, nullable=True)
    longitude = db.Column(db.Float, nullable=True)
    delivery_radius_km = db.Column(db.Float, default=5.0)
    schedule = db.Column(db.Text, nullable=True)  # JSON string

    # Brand Customization
    brand_color = db.Column(db.String(10), default='#F97316')
    logo_url = db.Column(db.String(500), nullable=True)
    
    # Internationalization (i18n)
    timezone = db.Column(db.String(50), default='America/Bogota')
    currency_symbol = db.Column(db.String(5), default='$')
    currency_code = db.Column(db.String(5), default='COP')

    # NUEVOS CAMPOS (Fase 1: Monetización)
    last_payment_reference = db.Column(db.String(100), nullable=True)
    last_reset_at = db.Column(db.DateTime, nullable=True)  # When conversations were last reset
    extra_messages = db.Column(db.Integer, default=0)  # Handles ADDON purchases (rollover balance)

    # WhatsApp Business API
    whatsapp_phone_id = db.Column(db.String(50), nullable=True, unique=True)
    whatsapp_token = db.Column(db.String(500), nullable=True)
    whatsapp_verify_token = db.Column(db.String(100), nullable=True)
    whatsapp_enabled = db.Column(db.Boolean, default=False)

    # Telegram Bot Integration
    telegram_token = db.Column(db.String(500), nullable=True)
    telegram_bot_username = db.Column(db.String(100), nullable=True)
    telegram_webhook_secret = db.Column(db.String(100), nullable=True)
    telegram_enabled = db.Column(db.Boolean, default=False)

    products = db.relationship('Product', backref='business', lazy=True)
    orders = db.relationship('Order', backref='business', lazy=True)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc).replace(tzinfo=None))

    def _parse_schedule(self):
        if not self.schedule:
            return None
        if isinstance(self.schedule, dict):
            return self.schedule
        try:
            return json.loads(self.schedule)
        except (json.JSONDecodeError, TypeError):
            return None

    def to_dict(self):
        return {
            'id': self.id,
            'name': self.name,
            'category': self.category,
            'owner_id': self.owner_id,
            'plan_tier': self.plan_tier,
            'address': self.address,
            'latitude': self.latitude,
            'longitude': self.longitude,
            'delivery_radius_km': self.delivery_radius_km,
            'raw_context': self.raw_context,
            'brand_color': self.brand_color,
            'logo_url': self.logo_url,
            'timezone': self.timezone,
            'currency_symbol': self.currency_symbol,
            'currency_code': self.currency_code,
            'conversations_count': self.conversations_count,
            'extra_messages': self.extra_messages,
            'plan_expires_at': self.plan_expires_at.isoformat() if self.plan_expires_at else None,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'is_bot_active': self.is_bot_active,
            'schedule': self._parse_schedule(),
            'whatsapp_enabled': self.whatsapp_enabled,
            'whatsapp_phone_id': self.whatsapp_phone_id,
            'telegram_enabled': self.telegram_enabled,
            'telegram_bot_username': self.telegram_bot_username,
        }


class WhatsAppSession(db.Model):
    __tablename__ = 'whatsapp_sessions'
    id = db.Column(db.Integer, primary_key=True)
    business_id = db.Column(db.Integer, db.ForeignKey('businesses.id'), nullable=False)
    phone_number = db.Column(db.String(20), nullable=False)  # +573001234567
    history = db.Column(db.Text, default='[]')  # JSON array of messages
    last_message_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc).replace(tzinfo=None))


class TelegramSession(db.Model):
    __tablename__ = 'telegram_sessions'
    id = db.Column(db.Integer, primary_key=True)
    business_id = db.Column(db.Integer, db.ForeignKey('businesses.id'), nullable=False)
    chat_id = db.Column(db.String(50), nullable=False)  # Telegram chat.id
    history = db.Column(db.Text, default='[]')
    last_message_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc).replace(tzinfo=None))


class Product(db.Model):
    __tablename__ = 'products'
    id = db.Column(db.Integer, primary_key=True)
    business_id = db.Column(db.Integer, db.ForeignKey('businesses.id'), nullable=False)
    name = db.Column(db.Text, nullable=False)
    price = db.Column(db.Float, nullable=False)
    description = db.Column(db.Text, nullable=True)
    icon = db.Column(db.String(10), default='📦')
    image_url = db.Column(db.String(500), nullable=True)
    is_visible = db.Column(db.Boolean, default=True)


class Order(db.Model):
    __tablename__ = 'orders'
    id = db.Column(db.Integer, primary_key=True)
    business_id = db.Column(db.Integer, db.ForeignKey('businesses.id'), nullable=False)
    customer_info = db.Column(db.String(200), default="Cliente Web")
    customer_name = db.Column(db.String(100), nullable=True)
    customer_phone = db.Column(db.String(20), nullable=True)
    notes = db.Column(db.Text, nullable=True)
    items_summary = db.Column(db.Text)
    total_amount = db.Column(db.Float, default=0.0)
    
    # Hybrid Commerce: ORDER | BOOKING | LEAD
    type = db.Column(db.String(20), default='ORDER')
    booking_date = db.Column(db.DateTime, nullable=True)
    delivery_address = db.Column(db.Text, nullable=True)
    delivery_lat = db.Column(db.Float, nullable=True)
    delivery_lng = db.Column(db.Float, nullable=True)
    
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc).replace(tzinfo=None))
    status = db.Column(db.String(20), default='PENDIENTE')
    
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=True)


class KnowledgeBase(db.Model):
    __tablename__ = 'knowledge_base'
    id = db.Column(db.Integer, primary_key=True)
    business_id = db.Column(db.Integer, db.ForeignKey('businesses.id'), nullable=False)
    content_text = db.Column(db.Text, nullable=False)
    embedding = db.Column(Vector(1536))
    source_type = db.Column(db.String(50), default='MANUAL_INPUT')




class Review(db.Model):
    __tablename__ = 'reviews'
    id = db.Column(db.Integer, primary_key=True)
    order_id = db.Column(db.Integer, db.ForeignKey('orders.id'), unique=True, nullable=False)
    business_id = db.Column(db.Integer, db.ForeignKey('businesses.id'), nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    rating = db.Column(db.Integer, nullable=False)  # 1-5 stars
    comment = db.Column(db.Text, nullable=True)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc).replace(tzinfo=None))


    order = db.relationship('Order', backref=db.backref('review', uselist=False))
    business = db.relationship('Business', backref='reviews')
    user = db.relationship('User', backref='reviews')


# Modelo de Broadcasts del Sistema (Fase 1)
class SystemBroadcast(db.Model):
    __tablename__ = 'system_broadcasts'
    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(200), nullable=False)
    message = db.Column(db.Text, nullable=False)
    action_url = db.Column(db.String(500), nullable=True)
    is_active = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc).replace(tzinfo=None))

    def to_dict(self):
        return {
            'id': self.id,
            'title': self.title,
            'message': self.message,
            'action_url': self.action_url,
            'is_active': self.is_active,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }


# Modelo de Tickets de Soporte
class SupportTicket(db.Model):
    __tablename__ = 'support_tickets'
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    business_id = db.Column(db.Integer, db.ForeignKey('businesses.id'), nullable=True)
    subject = db.Column(db.String(200), nullable=False)
    message = db.Column(db.Text, nullable=False)
    status = db.Column(db.String(20), default='OPEN')  # OPEN | CLOSED
    created_at = db.Column(db.DateTime, default=lambda: datetime.now(timezone.utc).replace(tzinfo=None))
    closed_at = db.Column(db.DateTime, nullable=True)

    user = db.relationship('User', backref='support_tickets')
    business = db.relationship('Business', backref='support_tickets')

    def to_dict(self):
        return {
            'id': self.id,
            'user_id': self.user_id,
            'user_email': self.user.email if self.user else None,
            'user_name': self.user.name if self.user else None,
            'business_id': self.business_id,
            'business_name': self.business.name if self.business else None,
            'subject': self.subject,
            'message': self.message,
            'status': self.status,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'closed_at': self.closed_at.isoformat() if self.closed_at else None,
        }



with app.app_context():
    from sqlalchemy import text
    # Enable pgvector extension before creating tables
    with db.engine.connect() as conn:
        conn.execute(text("CREATE EXTENSION IF NOT EXISTS vector"))
        conn.commit()
    db.create_all()
    def safe_migrate(sql):
        try:
            with db.engine.connect() as conn:
                conn.execute(text(sql))
                conn.commit()
                logger.info(f"✅ Migration OK: {sql[:80]}")
        except Exception:
            pass

    # Users
    safe_migrate("ALTER TABLE users ADD COLUMN name VARCHAR(100)")
    safe_migrate("ALTER TABLE users ADD COLUMN is_active BOOLEAN DEFAULT TRUE")
    safe_migrate("ALTER TABLE users ADD COLUMN is_pro BOOLEAN DEFAULT FALSE")
    
    # Businesses
    safe_migrate("ALTER TABLE businesses ADD COLUMN is_bot_active BOOLEAN DEFAULT TRUE")
    safe_migrate("ALTER TABLE businesses ADD COLUMN conversations_count INTEGER DEFAULT 0")
    safe_migrate("ALTER TABLE businesses ADD COLUMN address TEXT")
    safe_migrate("ALTER TABLE businesses ADD COLUMN latitude FLOAT")
    safe_migrate("ALTER TABLE businesses ADD COLUMN longitude FLOAT")
    safe_migrate("ALTER TABLE businesses ADD COLUMN delivery_radius_km FLOAT DEFAULT 5.0")
    safe_migrate("ALTER TABLE businesses ADD COLUMN schedule TEXT")
    safe_migrate("ALTER TABLE businesses ADD COLUMN brand_color VARCHAR(10) DEFAULT '#F97316'")
    safe_migrate("ALTER TABLE businesses ADD COLUMN logo_url VARCHAR(500)")
    # i18n Migrations
    safe_migrate("ALTER TABLE businesses ADD COLUMN timezone VARCHAR(50) DEFAULT 'America/Bogota'")
    safe_migrate("ALTER TABLE businesses ADD COLUMN currency_symbol VARCHAR(5) DEFAULT '$'")
    safe_migrate("ALTER TABLE businesses ADD COLUMN currency_code VARCHAR(5) DEFAULT 'COP'")

    # FASE 1: Monetización
    safe_migrate("ALTER TABLE businesses ADD COLUMN plan_expires_at TIMESTAMP")
    safe_migrate("ALTER TABLE businesses ADD COLUMN last_payment_reference VARCHAR(100)")
    safe_migrate("ALTER TABLE businesses ADD COLUMN last_reset_at TIMESTAMP")
    safe_migrate("ALTER TABLE businesses ADD COLUMN extra_messages INTEGER DEFAULT 0")

    # WhatsApp Business API
    safe_migrate("ALTER TABLE businesses ADD COLUMN whatsapp_phone_id VARCHAR(50) UNIQUE")
    safe_migrate("ALTER TABLE businesses ADD COLUMN whatsapp_token VARCHAR(500)")
    safe_migrate("ALTER TABLE businesses ADD COLUMN whatsapp_verify_token VARCHAR(100)")
    safe_migrate("ALTER TABLE businesses ADD COLUMN whatsapp_enabled BOOLEAN DEFAULT FALSE")

    # Telegram Bot Integration
    safe_migrate("ALTER TABLE businesses ADD COLUMN telegram_token VARCHAR(500)")
    safe_migrate("ALTER TABLE businesses ADD COLUMN telegram_bot_username VARCHAR(100)")
    safe_migrate("ALTER TABLE businesses ADD COLUMN telegram_webhook_secret VARCHAR(100)")
    safe_migrate("ALTER TABLE businesses ADD COLUMN telegram_enabled BOOLEAN DEFAULT FALSE")

    # SystemBroadcast se crea automaticamente con db.create_all() si no existe tabla

    # Orders
    safe_migrate("ALTER TABLE orders ADD COLUMN type VARCHAR(20) DEFAULT 'ORDER'")
    safe_migrate("ALTER TABLE orders ADD COLUMN booking_date TIMESTAMP")
    safe_migrate("ALTER TABLE orders ADD COLUMN delivery_address TEXT")
    safe_migrate("ALTER TABLE orders ADD COLUMN delivery_lat FLOAT")
    safe_migrate("ALTER TABLE orders ADD COLUMN delivery_lng FLOAT")
    safe_migrate("ALTER TABLE orders ADD COLUMN user_id INTEGER REFERENCES users(id)")
    safe_migrate("ALTER TABLE users ADD COLUMN phone VARCHAR(20)")

    # Products
    safe_migrate("ALTER TABLE products ADD COLUMN icon VARCHAR(10) DEFAULT '📦'")
    safe_migrate("ALTER TABLE products ADD COLUMN image_url VARCHAR(500)")
    safe_migrate("ALTER TABLE products ADD COLUMN is_visible BOOLEAN DEFAULT TRUE")
    safe_migrate("ALTER TABLE products ALTER COLUMN name TYPE TEXT")
    safe_migrate("ALTER TABLE products ALTER COLUMN description TYPE TEXT")
    safe_migrate("ALTER TABLE orders ADD COLUMN customer_name VARCHAR(100)")
    safe_migrate("ALTER TABLE orders ADD COLUMN customer_phone VARCHAR(20)")
    safe_migrate("ALTER TABLE orders ADD COLUMN notes TEXT")

    # Performance indices — idempotent (CREATE INDEX IF NOT EXISTS)
    safe_migrate("CREATE INDEX IF NOT EXISTS idx_businesses_owner ON businesses(owner_id)")
    safe_migrate("CREATE INDEX IF NOT EXISTS idx_businesses_plan ON businesses(plan_tier)")
    safe_migrate("CREATE INDEX IF NOT EXISTS idx_orders_business ON orders(business_id)")
    safe_migrate("CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status)")
    safe_migrate("CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id)")
    safe_migrate("CREATE INDEX IF NOT EXISTS idx_products_business ON products(business_id)")
    safe_migrate("CREATE INDEX IF NOT EXISTS idx_kb_business ON knowledge_base(business_id)")
    safe_migrate("CREATE INDEX IF NOT EXISTS idx_reviews_business ON reviews(business_id)")
    safe_migrate("CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at)")
    safe_migrate("CREATE INDEX IF NOT EXISTS idx_orders_booking ON orders(booking_date)")
    safe_migrate("CREATE INDEX IF NOT EXISTS idx_users_email ON users(email)")
    # Session lookup indices — critical for WhatsApp/Telegram hot path (every message)
    safe_migrate("CREATE INDEX IF NOT EXISTS idx_wa_sessions_biz_phone ON whatsapp_sessions(business_id, phone_number)")
    safe_migrate("CREATE INDEX IF NOT EXISTS idx_tg_sessions_biz_chat ON telegram_sessions(business_id, chat_id)")
    # WhatsApp webhook verify: lookup by verify_token
    safe_migrate("CREATE INDEX IF NOT EXISTS idx_businesses_wa_verify_token ON businesses(whatsapp_verify_token) WHERE whatsapp_verify_token IS NOT NULL")
    # Password reset token lookup (used on every reset-password request)
    safe_migrate("CREATE INDEX IF NOT EXISTS idx_users_reset_token ON users(reset_token) WHERE reset_token IS NOT NULL")
    # Duplicate-order check in chat uses customer_phone + business_id + created_at
    safe_migrate("CREATE INDEX IF NOT EXISTS idx_orders_customer_phone ON orders(customer_phone)")

    # Vector similarity index — HNSW for fast ANN search (pgvector >= 0.5)
    # Without this, each RAG query does a full sequential scan of all embeddings
    safe_migrate(
        "CREATE INDEX IF NOT EXISTS idx_kb_embedding_hnsw "
        "ON knowledge_base USING hnsw (embedding vector_cosine_ops) "
        "WITH (m = 16, ef_construction = 64)"
    )

    # Auto-register @SoloDiloBot webhook on startup
    _dilobot_token_boot = os.getenv('DILOBOT_TOKEN', '')
    _dilobot_secret_boot = os.getenv('DILOBOT_SECRET', '')
    if _dilobot_token_boot and _dilobot_secret_boot:
        try:
            _wh = _requests.post(
                f"https://api.telegram.org/bot{_dilobot_token_boot}/setWebhook",
                json={"url": "https://solodilo.cloud/api/dilobot/webhook", "secret_token": _dilobot_secret_boot},
                timeout=10
            )
            logger.info(f"🤖 [DiloBot] Webhook: {_wh.json().get('description', 'registrado')}")
        except Exception as _e:
            logger.warning(f"⚠️ [DiloBot] No se pudo registrar webhook en startup: {_e}")


# --- HELPER FUNCTIONS ---
def parse_products_with_ai(menu_text, category='RESTAURANTE'):
    if len(menu_text) < 10: return []

    chunk_size = 10000
    chunks = [menu_text[i:i+chunk_size] for i in range(0, len(menu_text), chunk_size)]
    all_products = []

    # --- Prompt por categoría ---
    if category == 'SOPORTE':
        system_instruction = """Eres un extractor de preguntas frecuentes (FAQ).
Tu misión: extraer TODAS las preguntas y sus respuestas del texto.
Reglas:
1. "name": la pregunta completa (ej: "¿Cuáles son los horarios de atención?").
2. "description": la respuesta completa y clara a esa pregunta.
3. "icon": un emoji que represente el tema. Ejemplos:
   - Horarios → 🕐, Precios → 💰, Contacto → 📞, Proceso → 🔄
   - Envíos → 🚚, Garantía → ✅, Cancelación → ❌, Soporte → 💬
   - Si no sabes, usa ❓
4. "price": siempre 0.
5. Ignora textos que no sean pregunta-respuesta (títulos, presentaciones, etc.).
RESPONDE SOLO CON EL JSON ARRAY. SIN MARKDOWN.
[{"name": "¿...?", "price": 0, "icon": "❓", "description": "..."}, ...]"""

    elif category in ('CITAS', 'SALUD'):
        system_instruction = """Eres un extractor de servicios médicos y citas.
Tu misión: extraer TODOS los servicios o tipos de consulta del texto.
Reglas:
1. "name": nombre del servicio o tipo de consulta (ej: "Consulta General", "Limpieza Dental").
2. "description": descripción breve del servicio si aparece en el texto. Si no, deja vacío.
3. "price": precio NUMÉRICO entero. Si es rango usa el menor. Si no hay, pon 0.
4. "icon": emoji representativo:
   - Consulta → 🩺, Dental → 🦷, Cirugía → 🔬, Terapia → 🧘
   - Pediatría → 👶, Dermatología → 🧴, Nutrición → 🥗, Psicología → 🧠
   - Inyección → 💉, Examen → 📋, Si no sabes → 🏥
5. Ignora horarios, direcciones y textos administrativos que no sean servicios.
RESPONDE SOLO CON EL JSON ARRAY. SIN MARKDOWN.
[{"name": "...", "price": 0, "icon": "🩺", "description": "..."}, ...]"""

    elif category == 'HOSPEDAJE':
        system_instruction = """Eres un extractor de habitaciones, suites y paquetes de hotel/hospedaje.
Tu misión: extraer TODAS las opciones de alojamiento del texto.
Reglas:
1. "name": nombre de la habitación o paquete (ej: "Suite Ejecutiva", "Habitación Doble").
2. "description": características incluidas (capacidad, cama, amenities, vista, etc.) si aparecen.
3. "price": precio NUMÉRICO entero por noche. Si es rango usa el menor. Si no hay, pon 0.
4. "icon": emoji representativo:
   - Suite → 🛏️, Sencilla → 🛏, Cabaña → 🏕️, Villa → 🏡
   - Paquete → 📦, Desayuno incluido → 🍳, Si no sabes → 🏨
5. Ignora servicios del hotel que no sean alojamiento (spa, restaurante interno, etc.) a menos que sean paquetes.
RESPONDE SOLO CON EL JSON ARRAY. SIN MARKDOWN.
[{"name": "...", "price": 0, "icon": "🛏️", "description": "..."}, ...]"""

    elif category == 'SERVICIOS':
        system_instruction = """Eres un extractor de servicios de negocios (peluquerías, spas, talleres, etc.).
Tu misión: extraer TODOS los servicios y sus precios del texto.
Reglas:
1. "name": nombre del servicio (ej: "Corte de Cabello", "Manicure Semipermanente").
2. "description": descripción breve o detalles del servicio si aparecen en el texto.
3. "price": precio NUMÉRICO entero. Si es rango usa el menor. Si no hay, pon 0.
4. "icon": emoji representativo:
   - Corte → 💇, Manicure → 💅, Masaje → 💆, Maquillaje → 💄
   - Mecánica → 🔧, Limpieza → 🧹, Diseño → 🎨, Si no sabes → ⚙️
5. Ignora textos administrativos o descriptivos del negocio.
RESPONDE SOLO CON EL JSON ARRAY. SIN MARKDOWN.
[{"name": "...", "price": 0, "icon": "⚙️", "description": "..."}, ...]"""

    elif category == 'BELLEZA':
        system_instruction = """Eres un extractor de servicios de salones de belleza, spas y estéticas.
Tu misión: extraer TODOS los servicios disponibles del texto.
Reglas:
1. "name": nombre del servicio (ej: "Corte y Secado", "Manicure Semipermanente", "Depilación Piernas").
2. "description": descripción breve, duración o detalle del servicio si aparece en el texto.
3. "price": precio NUMÉRICO entero. Si es rango usa el menor. Si no hay, pon 0.
4. "icon": emoji representativo:
   - Corte → 💇, Manicure → 💅, Pedicure → 🦶, Maquillaje → 💄
   - Tinte → 🎨, Masaje → 💆, Depilación → ✨, Facial → 🧖
   - Uñas acrílicas → 💎, Cejas → 👁️, Pestañas → 👀, Si no sabes → 💅
5. Ignora textos administrativos, horarios o información del negocio que no sean servicios.
RESPONDE SOLO CON EL JSON ARRAY. SIN MARKDOWN.
[{"name": "...", "price": 0, "icon": "💅", "description": "..."}, ...]"""

    elif category == 'TIENDA':
        system_instruction = """Eres un extractor de catálogo de productos para tiendas y retail.
Tu misión: extraer TODOS los productos disponibles del texto.
Reglas:
1. "name": nombre completo del producto (ej: "Pelota de Fútbol Talla 5", "Cuaderno Universitario 100 Hojas").
2. "description": variantes, tallas, colores, materiales o detalles relevantes si aparecen en el texto.
3. "price": precio NUMÉRICO entero. Si es rango usa el menor. Si no hay, pon 0.
4. "icon": emoji representativo:
   - Ropa → 👕, Zapatos → 👟, Juguete → 🧸, Libro → 📚
   - Electrónico → 📱, Papelería → 📝, Deporte → ⚽, Hogar → 🏠
   - Joyería → 💍, Cosméticos → 💄, Alimento → 🛒, Si no sabes → 🛍️
5. Ignora textos administrativos o descriptivos del negocio.
RESPONDE SOLO CON EL JSON ARRAY. SIN MARKDOWN.
[{"name": "...", "price": 0, "icon": "🛍️", "description": "..."}, ...]"""

    else:  # RESTAURANTE, OTRO, default
        system_instruction = """Eres un extractor de menú de restaurante o negocio de comida.
Tu misión: extraer TODOS los platos, bebidas y productos vendibles del texto.
Reglas:
1. "name": nombre completo del plato o producto (ej: "Hamburguesa Doble con Queso").
2. "description": ingredientes o descripción breve si aparecen en el texto.
3. "price": precio NUMÉRICO entero. Si es rango usa el menor. Si no hay, pon 0.
4. "icon": emoji del alimento:
   - Hamburguesa → 🍔, Pizza → 🍕, Ensalada → 🥗, Sushi → 🍣
   - Café → ☕, Jugo → 🧃, Cerveza → 🍺, Postre → 🍰
   - Pollo → 🍗, Carne → 🥩, Pasta → 🍝, Tacos → 🌮
   - Si no sabes → 🍽️
5. Ignora categorías, encabezados y textos que no sean platos vendibles.
RESPONDE SOLO CON EL JSON ARRAY. SIN MARKDOWN.
[{"name": "...", "price": 0, "icon": "🍔", "description": "..."}, ...]"""

    for i, chunk in enumerate(chunks):
        prompt = f"{system_instruction}\n\nTexto (Parte {i+1}):\n{chunk}"
        try:
            ai_extract = client.chat.completions.create(
                model="gpt-4o-mini",
                messages=[{"role": "user", "content": prompt}],
                timeout=75.0
            )
            content = ai_extract.choices[0].message.content.strip()
            if content.startswith("```"):
                content = content.split("```")[1]
                if content.startswith("json"):
                    content = content[4:]
            chunk_products = json.loads(content)
            if isinstance(chunk_products, list):
                all_products.extend(chunk_products)
        except Exception as e:
            logger.warning(f"⚠️ [Import] Error extrayendo chunk #{i} (cat={category}): {e}")
            continue

    return all_products


# --- AUTHENTICATION ---

@app.route('/api/register', methods=['POST'])
@limiter.limit("3 per hour") # Prevent account creation spam
def register():
    data = request.json
    email = data.get('email')
    password = data.get('password')
    name = data.get('name') or "Usuario"

    # SECURITY: Allow ADMIN (business owner) but never SUPER_ADMIN via self-registration
    requested_role = data.get('role', 'CLIENT')
    role = 'ADMIN' if requested_role == 'ADMIN' else 'CLIENT'

    # Email validation
    if not email or not re.match(r'^[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}$', email):
        return jsonify({"error": "Formato de correo inválido"}), 400

    # SECURITY: Password strength validation
    if not password or len(password) < 8:
        return jsonify({"error": "La contraseña debe tener al menos 8 caracteres"}), 400
    if not re.search(r"[A-Z]", password):
        return jsonify({"error": "La contraseña debe contener al menos una letra mayúscula"}), 400
    if not re.search(r"[a-z]", password):
        return jsonify({"error": "La contraseña debe contener al menos una letra minúscula"}), 400
    if not re.search(r"[0-9]", password):
        return jsonify({"error": "La contraseña debe contener al menos un número"}), 400
    if not re.search(r"[!@#$%^&*(),.?\":{}|<>]", password):
        return jsonify({"error": "La contraseña debe contener al menos un carácter especial"}), 400

    if User.query.filter_by(email=email).first():
        return jsonify({"error": "El correo ya está registrado"}), 400

    hashed_password = bcrypt.generate_password_hash(password).decode('utf-8')
    new_user = User(email=email, password=hashed_password, role=role, name=name)
    db.session.add(new_user)
    try:
        db.session.commit()
    except IntegrityError:
        db.session.rollback()
        return jsonify({"error": "El correo ya está registrado"}), 400

    return jsonify({"message": "Usuario creado exitosamente"}), 201


@app.route('/api/login', methods=['POST'])
@limiter.limit("5 per minute") # Brute-force protection
def login():
    data = request.json
    email = data.get('email')
    password = data.get('password')

    if not email or not password:
        return jsonify({"error": "Credenciales incorrectas"}), 401

    user = User.query.filter_by(email=email).first()

    if not user:
        return jsonify({"error": "Credenciales incorrectas"}), 401

    if not bcrypt.check_password_hash(user.password, password):
        return jsonify({"error": "Credenciales incorrectas"}), 401

    if user.is_active is False:
        return jsonify({"error": "Tu cuenta ha sido desactivada. Contacta soporte."}), 403

    expires = timedelta(hours=24)
    access_token = create_access_token(identity=json.dumps({'id': user.id, 'role': user.role}), expires_delta=expires)

    return jsonify(access_token=access_token, role=user.role, user_id=user.id), 200



# --- WOMPI SIGNATURE ENDPOINT ---
@app.route('/api/wompi-signature', methods=['GET'])
@jwt_required()
def get_wompi_signature():
    reference = request.args.get('reference')
    amount_in_cents = request.args.get('amount_in_cents')
    currency = request.args.get('currency', 'COP')
    
    integrity_secret = os.getenv('WOMPI_INTEGRITY_SECRET')
    
    if not integrity_secret:
        return jsonify({"error": "Configuration error"}), 500
        
    if not reference or not amount_in_cents:
        return jsonify({"error": "Missing parameters"}), 400

    raw_signature = f"{reference}{amount_in_cents}{currency}{integrity_secret}"
    signature = hashlib.sha256(raw_signature.encode('utf-8')).hexdigest()
    
    # SECURITY: Only log non-sensitive info
    logger.debug(f"Wompi signature generated for ref: {reference}")

    return jsonify({"signature": signature, "hash": signature}), 200


# --- PAYMENT ROUTES (Stripe) ---

@app.route('/api/create-checkout-session', methods=['POST'])
@jwt_required()
def create_checkout_session():
    data = request.json
    price_id = data.get('price_id') # e.g. price_H5ggYwtDq4fbrJ
    business_id = data.get('business_id')
    
    current_user = json.loads(get_jwt_identity())
    user = db.session.get(User, current_user['id'])

    if not user:
        return jsonify({"error": "Usuario no encontrado"}), 404

    try:
        checkout_session = stripe.checkout.Session.create(
            line_items=[
                {
                    'price': price_id,
                    'quantity': 1,
                },
            ],
            mode='subscription',
            success_url=f"https://solodilo.cloud/admin?session_id={{CHECKOUT_SESSION_ID}}&status=success",
            cancel_url=f"https://solodilo.cloud/admin?status=cancelled",
            customer_email=user.email,
            client_reference_id=str(user.id),
            metadata={
                "business_id": business_id,
                "user_id": user.id
            }
        )
        return jsonify({"url": checkout_session.url}), 200
    except Exception as e:
        logger.error(f"Stripe Error: {e}")
        return jsonify({"error": "Error al procesar el pago"}), 500


@app.route('/api/webhook/stripe', methods=['POST'])
def stripe_webhook():
    payload = request.get_data(as_text=True)
    sig_header = request.headers.get('Stripe-Signature')

    try:
        event = stripe.Webhook.construct_event(
            payload, sig_header, endpoint_secret
        )
    except ValueError as e:
        # Invalid payload
        return jsonify({"error": "Invalid payload"}), 400
    except stripe.error.SignatureVerificationError as e:
        # Invalid signature
        return jsonify({"error": "Invalid signature"}), 400

    # Handle the event
    if event['type'] == 'checkout.session.completed':
        session = event['data']['object']
        
        # Fulfill the purchase...
        user_id = session.get('client_reference_id')
        business_id = session.get('metadata', {}).get('business_id')

        try:
            user_id = int(user_id) if user_id else None
            business_id = int(business_id) if business_id else None
        except (ValueError, TypeError):
            logger.error(f"⚠️ [Stripe] IDs inválidos: user_id={user_id}, business_id={business_id}")
            return jsonify({"error": "Invalid metadata IDs"}), 400

        if user_id:
            user = db.session.get(User, user_id)
            if user:
                user.is_pro = True
                logger.info(f"✅ [Stripe] User {user.email} upgraded to PRO")
                
                # Update specific business if provided, or all businesses owned by user?
                # For now, let's upgrade the user globally (simpler) or specific biz logic
                if business_id:
                    biz = db.session.get(Business, int(business_id))
                    if biz:
                        biz.plan_tier = 'PRO'
                        biz.conversations_count = 0
                        # Accumulate days: if plan hasn't expired, add remaining days
                        if biz.plan_expires_at and biz.plan_expires_at > datetime.now(timezone.utc).replace(tzinfo=None):
                            remaining = biz.plan_expires_at - datetime.now(timezone.utc).replace(tzinfo=None)
                            biz.plan_expires_at = datetime.now(timezone.utc).replace(tzinfo=None) + timedelta(days=30) + remaining
                        else:
                            biz.plan_expires_at = datetime.now(timezone.utc).replace(tzinfo=None) + timedelta(days=30)
                
                db.session.commit()

    elif event['type'] == 'invoice.payment_succeeded':
         # Subscription renewed
         pass
    
    elif event['type'] == 'customer.subscription.deleted':
         # Handle cancellation
         pass

    return jsonify({"status": "success"}), 200


# --- HEALTH CHECK ---

@app.route('/api/health', methods=['GET'])
def health_check():
    """Load balancer / uptime monitor probe."""
    return jsonify({"status": "ok", "timestamp": datetime.now(timezone.utc).replace(tzinfo=None).isoformat()})


# --- SITEMAP DINÁMICO ---

@app.route('/sitemap.xml', methods=['GET'])
def sitemap_xml():
    """Sitemap dinámico — páginas estáticas + todos los negocios activos."""
    BASE = 'https://solodilo.cloud'
    today = datetime.now(timezone.utc).replace(tzinfo=None).strftime('%Y-%m-%d')

    static_urls = [
        {'loc': f'{BASE}/',               'lastmod': today,        'changefreq': 'weekly',  'priority': '1.0'},
        {'loc': f'{BASE}/app',            'lastmod': today,        'changefreq': 'weekly',  'priority': '0.9'},
        {'loc': f'{BASE}/precios',        'lastmod': today,        'changefreq': 'monthly', 'priority': '0.8'},
        {'loc': f'{BASE}/blog',                          'lastmod': today,        'changefreq': 'weekly',  'priority': '0.8'},
        {'loc': f'{BASE}/para-restaurantes',             'lastmod': today,        'changefreq': 'monthly', 'priority': '0.9'},
        {'loc': f'{BASE}/para-salones-de-belleza',       'lastmod': today,        'changefreq': 'monthly', 'priority': '0.9'},
        {'loc': f'{BASE}/para-clinicas',                 'lastmod': today,        'changefreq': 'monthly', 'priority': '0.9'},
        {'loc': f'{BASE}/para-servicios-profesionales',  'lastmod': today,        'changefreq': 'monthly', 'priority': '0.9'},
        {'loc': f'{BASE}/blog/chatbot-whatsapp-restaurante',  'lastmod': '2026-03-16', 'changefreq': 'monthly', 'priority': '0.7'},
        {'loc': f'{BASE}/blog/chatbot-salon-belleza-citas',   'lastmod': '2026-03-16', 'changefreq': 'monthly', 'priority': '0.7'},
        {'loc': f'{BASE}/blog/dilo-vs-manychat-latinoamerica','lastmod': '2026-03-16', 'changefreq': 'monthly', 'priority': '0.7'},
        {'loc': f'{BASE}/blog/crear-chatbot-sin-programar',   'lastmod': '2026-03-16', 'changefreq': 'monthly', 'priority': '0.7'},
        {'loc': f'{BASE}/faq',            'lastmod': today,        'changefreq': 'monthly', 'priority': '0.6'},
        {'loc': f'{BASE}/legal/terminos', 'lastmod': '2026-02-12', 'changefreq': 'yearly',  'priority': '0.5'},
        {'loc': f'{BASE}/legal/privacy',  'lastmod': '2026-02-12', 'changefreq': 'yearly',  'priority': '0.5'},
    ]

    businesses = Business.query.filter_by(is_bot_active=True).order_by(Business.id).all()
    business_urls = [
        {
            'loc': f'{BASE}/embed/{biz.id}',
            'lastmod': biz.created_at.strftime('%Y-%m-%d') if biz.created_at else today,
            'changefreq': 'weekly',
            'priority': '0.7',
        }
        for biz in businesses
    ]

    lines = [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ]
    for u in static_urls + business_urls:
        lines += [
            '  <url>',
            f'    <loc>{u["loc"]}</loc>',
            f'    <lastmod>{u["lastmod"]}</lastmod>',
            f'    <changefreq>{u["changefreq"]}</changefreq>',
            f'    <priority>{u["priority"]}</priority>',
            '  </url>',
        ]
    lines.append('</urlset>')

    resp = Response('\n'.join(lines), mimetype='application/xml')
    resp.headers['Cache-Control'] = 'public, max-age=3600'
    return resp


# --- BUSINESS ROUTES ---

@app.route('/api/businesses', methods=['GET'])
@limiter.limit("100 per minute")
def get_businesses():
    """Public marketplace listing with ratings. Supports ?category=X&page=N&per_page=N."""
    category = request.args.get('category')
    page = max(1, int(request.args.get('page', 1) or 1))
    per_page = min(100, max(1, int(request.args.get('per_page', 100) or 100)))

    q = Business.query
    if category:
        q = q.filter_by(category=category)
    businesses = q.order_by(Business.id).limit(per_page).offset((page - 1) * per_page).all()

    # Batch all rating aggregations for returned businesses in a single query to avoid N+1
    biz_ids = [b.id for b in businesses]
    rating_rows = db.session.query(
        Review.business_id,
        func.avg(Review.rating).label('average'),
        func.count(Review.id).label('count')
    ).filter(Review.business_id.in_(biz_ids)).group_by(Review.business_id).all() if biz_ids else []
    rating_map = {r.business_id: (round(r.average, 1) if r.average else 0, r.count) for r in rating_rows}

    result = []
    for b in businesses:
        avg_rating, total_reviews = rating_map.get(b.id, (0, 0))
        b_dict = b.to_dict()
        b_dict.pop('raw_context', None)           # SECURITY: Never expose knowledge base publicly
        b_dict.pop('owner_id', None)              # SECURITY: Never expose owner ID publicly
        b_dict.pop('plan_tier', None)             # SECURITY: Never expose billing plan publicly
        b_dict.pop('conversations_count', None)   # SECURITY: Internal metric
        b_dict.pop('extra_messages', None)        # SECURITY: Internal metric
        b_dict['average_rating'] = avg_rating
        b_dict['review_count'] = total_reviews
        result.append(b_dict)

    return jsonify(result)


@app.route('/api/business/<int:business_id>', methods=['GET'])
@limiter.limit("200 per minute")
def get_public_business(business_id):
    """Public endpoint for embed widget to get business info."""
    business = db.session.get(Business, business_id)
    if not business:
        return jsonify({"error": "Negocio no encontrado"}), 404
    

    # Calcular tier efectivo (si el plan expiró, se trata como FREE)
    _effective_tier = business.plan_tier or 'FREE'
    if _effective_tier != 'FREE' and business.plan_expires_at:
        if datetime.now(timezone.utc).replace(tzinfo=None) > business.plan_expires_at:
            _effective_tier = 'FREE'

    return jsonify({
        "id": business.id,
        "name": business.name,
        "category": business.category,
        "is_bot_active": business.is_bot_active,
        "brand_color": business.brand_color,
        "logo_url": business.logo_url,
        "plan_tier": _effective_tier,
        "currency_symbol": business.currency_symbol or '$',
        "currency_code": business.currency_code or 'COP'
    })


@app.route('/api/business/<int:business_id>/public-products', methods=['GET'])
@limiter.limit("200 per minute")
def get_public_products(business_id):
    """Public endpoint — returns products for the marketplace view (no auth required)."""
    business = db.session.get(Business, business_id)
    if not business:
        return jsonify({"error": "Negocio no encontrado"}), 404
    products = Product.query.filter_by(business_id=business_id, is_visible=True).all()

    # Hide images for FREE plan to incentivize upgrade (handles lazy DB updates & nulls)
    default_tier = business.plan_tier or 'FREE'
    is_free = default_tier == 'FREE' or (
        business.plan_expires_at and datetime.now(timezone.utc).replace(tzinfo=None) > business.plan_expires_at
    )

    return jsonify([
        {
            'id': p.id,
            'name': p.name,
            'price': p.price,
            'icon': p.icon or '📦',
            'image_url': None if is_free else p.image_url,
            'description': p.description or ''
        }
        for p in products
    ])


@app.route('/api/my-businesses', methods=['GET'])
@limiter.limit("2000 per hour", methods=['GET'])
@jwt_required()
def get_my_businesses():
    """Returns only businesses owned by the logged-in user."""
    current_user = json.loads(get_jwt_identity())
    businesses = Business.query.filter_by(owner_id=current_user['id']).all()
    return jsonify([b.to_dict() for b in businesses])


@app.route('/api/setup', methods=['POST'])
@limiter.limit("5 per hour")
@jwt_required()
def setup_business():
    """Onboarding: Creates a new business with products and knowledge base."""
    current_user = json.loads(get_jwt_identity())


    if current_user['role'] != 'ADMIN':
        return jsonify({"error": "Solo cuentas de empresa pueden crear negocios"}), 403

    # Freemium limit: 1 business per free user
    existing_count = Business.query.filter_by(owner_id=current_user['id']).count()

    # SECURITY: user.is_pro is never reset when plan expires, so check for an active paid business instead
    has_active_paid_biz = Business.query.filter(
        Business.owner_id == current_user['id'],
        Business.plan_tier.in_(['BASIC', 'PRO', 'ENTERPRISE']),
        db.or_(Business.plan_expires_at == None, Business.plan_expires_at > datetime.now(timezone.utc).replace(tzinfo=None))
    ).first()
    USER_IS_PRO = has_active_paid_biz is not None

    if existing_count >= 1 and not USER_IS_PRO:
        return jsonify({
            "error": "Límite alcanzado. Las cuentas gratuitas solo pueden tener 1 negocio.",
            "code": "LIMIT_REACHED"
        }), 403


    data = request.form if request.form else request.json

    
    business_name = data.get('name')
    category = data.get('category')

    # SECURITY: Input length validation
    if not business_name or len(business_name) > 100:
        return jsonify({"error": "Nombre inválido (máx 100 caracteres)"}), 400
    if not category or len(category) > 50:
        return jsonify({"error": "Categoría inválida (máx 50 caracteres)"}), 400
    
    menu_text = data.get('menu_text', '')
    rules_text = data.get('rules_text', '')
    
    latitude = data.get('latitude')
    longitude = data.get('longitude')
    if latitude is not None or longitude is not None:
        try:
            latitude = float(latitude) if latitude is not None else None
            longitude = float(longitude) if longitude is not None else None
            if latitude is not None and not (-90 <= latitude <= 90):
                return jsonify({"error": "Latitud inválida (debe estar entre -90 y 90)"}), 400
            if longitude is not None and not (-180 <= longitude <= 180):
                return jsonify({"error": "Longitud inválida (debe estar entre -180 y 180)"}), 400
        except (ValueError, TypeError):
            return jsonify({"error": "Las coordenadas deben ser números"}), 400

    _PDF_MAX_PAGES = 50  # DoS protection — reject PDFs with more than 50 pages

    # PDF processing for menu
    if 'file_menu' in request.files:
        file = request.files['file_menu']
        if file.filename != '':
            try:
                pdf = PdfReader(file)
                if len(pdf.pages) > _PDF_MAX_PAGES:
                    return jsonify({"error": f"El PDF del menú no puede superar {_PDF_MAX_PAGES} páginas."}), 400
                extracted = ""
                for page in pdf.pages: extracted += page.extract_text() + "\n"
                menu_text += "\n" + extracted
            except Exception as e:
                logger.warning(f"⚠️ [Setup] Error parsing Menu PDF: {e}")
                return jsonify({"error": "No se pudo leer el PDF del menú. Verifica que sea un archivo válido."}), 400

    if 'file_rules' in request.files:
        file = request.files['file_rules']
        if file.filename != '':
            try:
                pdf = PdfReader(file)
                if len(pdf.pages) > _PDF_MAX_PAGES:
                    return jsonify({"error": f"El PDF de reglas no puede superar {_PDF_MAX_PAGES} páginas."}), 400
                extracted = ""
                for page in pdf.pages: extracted += page.extract_text() + "\n"
                rules_text += "\n" + extracted
            except Exception as e:
                logger.warning(f"⚠️ [Setup] Error parsing Rules PDF: {e}")
                return jsonify({"error": "No se pudo leer el PDF de reglas. Verifica que sea un archivo válido."}), 400

    # Legacy 'file' key fallback
    if 'file' in request.files:
        file = request.files['file']
        if file.filename != '':
            try:
                pdf = PdfReader(file)
                if len(pdf.pages) > _PDF_MAX_PAGES:
                    return jsonify({"error": f"El PDF no puede superar {_PDF_MAX_PAGES} páginas."}), 400
                extracted = ""
                for page in pdf.pages: extracted += page.extract_text() + "\n"
                menu_text += "\n" + extracted
            except Exception as e:
                logger.warning(f"⚠️ [Setup] Legacy PDF parse error for '{file.filename}': {e}")



    # Validate PDF content (detect image-only PDFs)
    force_create = data.get('force_create') == 'true'
    warnings = []

    if 'file_menu' in request.files and len(menu_text.strip()) < 50 and not data.get('products'):
        warnings.append("MENU_IMAGE")

    if 'file_rules' in request.files and len(rules_text.strip()) < 50:
        warnings.append("RULES_IMAGE")
    
    if warnings and not force_create:
        return jsonify({"error": "PDF Image Detected", "warnings": warnings}), 409

    try:
        # Inherit the actual plan tier and expiry from the user's existing paid business
        _inherited_tier = has_active_paid_biz.plan_tier if has_active_paid_biz else 'FREE'
        _inherited_expires = has_active_paid_biz.plan_expires_at if has_active_paid_biz else None

        new_biz = Business(
            name=business_name,
            category=category,
            raw_context=rules_text,
            plan_tier=_inherited_tier,
            plan_expires_at=_inherited_expires,
            is_bot_active=True,
            owner_id=current_user['id'],
            address=data.get('address'),
            latitude=latitude,
            longitude=longitude,
            timezone=data.get('timezone', 'America/Bogota'),
            currency_code=data.get('currency_code', 'COP'),
            currency_symbol=data.get('currency_symbol', '$'),
        )
        

        schedule_data = data.get('schedule')
        if schedule_data:
            if isinstance(schedule_data, (dict, list)):
                 new_biz.schedule = json.dumps(schedule_data)
            else:
                 new_biz.schedule = schedule_data 

        db.session.add(new_biz)
        db.session.flush()

        # RAG: Generate embeddings for knowledge base
        rag_text = f"MENU/SERVICIOS:\n{menu_text}\n\nREGLAS/CONTEXTO:\n{rules_text}"
        
        if len(rag_text.strip()) > 10:

            def chunk_text(text, chunk_size=800, overlap=100):
                chunks = []
                start = 0
                while start < len(text):
                    end = start + chunk_size
                    chunks.append(text[start:end])
                    start = end - overlap
                    if start >= end: start = end
                return [c.strip() for c in chunks if c.strip()]

            chunks = chunk_text(rag_text)
            
            for chunk in chunks:
                try:
                    response = client.embeddings.create(input=chunk, model="text-embedding-3-small")
                    embedding_vector = response.data[0].embedding
                    
                    kb_item = KnowledgeBase(
                        business_id=new_biz.id,
                        content_text=chunk,
                        embedding=embedding_vector,
                        source_type='PDF_UPLOAD' if 'file' in request.files else 'MANUAL'
                    )
                    db.session.add(kb_item)
                except Exception as e:
                    logger.warning(f"⚠️ [Embedding] Error generando embedding para chunk: {e}")
                    continue
            


        # Plan FREE: max 15 productos en setup
        _free_limit = 15 if (_inherited_tier == 'FREE') else None
        _products_added = 0

        # Product extraction (Priority: Manual list > AI extraction)
        manual_products = data.get('products')
        if manual_products:

            if isinstance(manual_products, str):
                try:
                    manual_products = json.loads(manual_products)
                except (ValueError, TypeError):
                    manual_products = []

            for prod in manual_products:
                if _free_limit and _products_added >= _free_limit:
                    logger.info(f"[Setup] FREE plan: límite de {_free_limit} productos alcanzado en setup manual.")
                    break
                try:
                    _raw_price = prod.get('price', 0)
                    price_clean = float(_raw_price) if isinstance(_raw_price, (int, float)) else float(str(_raw_price).replace('.', '').replace(',', '') or 0)
                    new_product = Product(business_id=new_biz.id, name=prod.get('name'), price=price_clean, icon=prod.get('icon', '📦'))
                    db.session.add(new_product)
                    _products_added += 1
                except Exception as e:
                    logger.warning(f"⚠️ [Setup] Producto manual omitido: {prod} — {e}")
                    continue

        elif len(menu_text) > 10:
            try:
                products_list = parse_products_with_ai(menu_text)
                for prod in products_list:
                    if _free_limit and _products_added >= _free_limit:
                        logger.info(f"[Setup] FREE plan: límite de {_free_limit} productos alcanzado en setup IA.")
                        break
                    try:
                        _raw_price = prod.get('price', 0)
                        price_clean = float(_raw_price) if isinstance(_raw_price, (int, float)) else float(str(_raw_price).replace('.', '').replace(',', '') or 0)
                        new_product = Product(business_id=new_biz.id, name=prod.get('name'), price=price_clean, icon=prod.get('icon', '📦'))
                        db.session.add(new_product)
                        _products_added += 1
                    except Exception as e:
                        logger.warning(f"⚠️ [Setup] Producto omitido (datos inválidos): {prod} — {e}")
                        continue
            except Exception as e:
                logger.warning(f"⚠️ [Setup] Error extrayendo productos con IA: {e}")



        db.session.commit()

        # Obtener productos creados para devolverlos al frontend
        created_products = Product.query.filter_by(business_id=new_biz.id).all()
        products_list = [
            {'id': p.id, 'name': p.name, 'price': p.price, 'description': p.description,
             'icon': p.icon, 'image_url': p.image_url, 'is_visible': p.is_visible}
            for p in created_products
        ]

        return jsonify({
            "message": "Business created!",
            "business": new_biz.to_dict(),
            "products": products_list,
            "products_extracted": len(products_list) > 0
        }), 201
    except Exception as e:
        db.session.rollback()
        logger.error(f"Setup business error: {e}")
        return jsonify({"error": "Error interno del servidor"}), 500


# --- ORDERS ---
@app.route('/api/business/<int:business_id>/orders', methods=['GET'])
@limiter.limit("2000 per hour", methods=['GET'])
@jwt_required()
def get_business_orders(business_id):
    current_user = json.loads(get_jwt_identity())
    business = db.session.get(Business, business_id)

    if not business:
        return jsonify({"error": "Negocio no encontrado"}), 404


    if business.owner_id != current_user['id']:
        return jsonify({"error": "No tienes permiso para ver estos pedidos"}), 403

    # Paginate to avoid loading thousands of orders at once
    limit = request.args.get('limit', 300, type=int)
    limit = min(limit, 1000)  # Cap at 1000 max
    orders = Order.query.filter_by(business_id=business_id).order_by(Order.created_at.desc()).limit(limit).all()

    # Convert dates to business timezone
    try:
        biz_tz = pytz.timezone(business.timezone or 'America/Bogota')
    except pytz.exceptions.UnknownTimeZoneError:
        biz_tz = pytz.timezone('America/Bogota')

    orders_list = []
    for o in orders:
        # Convert UTC to local
        utc_dt = o.created_at.replace(tzinfo=pytz.utc) if o.created_at else None
        local_dt = utc_dt.astimezone(biz_tz) if utc_dt else None
        
        orders_list.append({
            'id': o.id,
            'items_summary': o.items_summary,
            'total_amount': o.total_amount,
            'status': o.status,
            'date': local_dt.strftime("%Y-%m-%d %H:%M") if local_dt else '',

            'customer_name': o.customer_name,
            'customer_phone': o.customer_phone,
            'notes': o.notes,
            'order_type': o.type,
            'delivery_address': o.delivery_address,
            'delivery_lat': o.delivery_lat,
            'delivery_lng': o.delivery_lng,
            'booking_date': o.booking_date.isoformat() if o.booking_date else None
        })
    return jsonify(orders_list)


@app.route('/api/orders/<int:order_id>/status', methods=['PUT'])
@jwt_required()
def update_order_status(order_id):
    current_user = json.loads(get_jwt_identity())

    data = request.json
    new_status = data.get('status')

    # SECURITY: Validate order status against whitelist and state machine
    VALID_STATUSES = {'PENDIENTE', 'CONFIRMADO', 'EN_PREPARACION', 'PREPARANDO', 'LISTO', 'ENTREGADO', 'COMPLETADO', 'CANCELADO'}
    if new_status not in VALID_STATUSES:
        return jsonify({"error": "Estado inválido"}), 400

    order = db.session.get(Order, order_id)
    if not order:
        return jsonify({"error": "Order not found"}), 404

    if order.business.owner_id != current_user['id']:
        return jsonify({"error": "No tienes permiso para modificar este pedido"}), 403

    # State machine: terminal states cannot be changed
    TERMINAL_STATES = {'ENTREGADO', 'COMPLETADO', 'CANCELADO'}
    if order.status in TERMINAL_STATES:
        return jsonify({"error": f"No se puede cambiar un pedido en estado {order.status}"}), 409

    order.status = new_status
    db.session.commit()
    return jsonify({"message": "Status updated", "new_status": new_status}), 200

@app.route('/api/orders/<int:order_id>', methods=['DELETE'])
@jwt_required()
def delete_order(order_id):
    current_user = json.loads(get_jwt_identity())
    order = db.session.get(Order, order_id)
    if not order:
        return jsonify({"error": "Order not found"}), 404


    if order.business.owner_id != current_user['id']:
        return jsonify({"error": "No tienes permiso para eliminar este pedido"}), 403

    db.session.delete(order)
    db.session.commit()
    return jsonify({"message": "Orden eliminada"}), 200


@app.route('/api/orders/<int:order_id>/review', methods=['POST'])
@limiter.limit("10 per day")
@jwt_required()
def create_review(order_id):
    current_user = json.loads(get_jwt_identity())
    order = db.session.get(Order, order_id)
    
    if not order: return jsonify({"error": "Orden no encontrada"}), 404


    if order.user_id != current_user['id']:
        return jsonify({"error": "No tienes permiso para calificar esta orden"}), 403


    if order.status not in ['ENTREGADO', 'COMPLETADO']:
        return jsonify({"error": "Solo puedes calificar órdenes entregadas"}), 400


    existing_review = Review.query.filter_by(order_id=order.id).first()
    if existing_review:
        return jsonify({"error": "Ya has calificado esta orden"}), 409

    data = request.json
    rating = data.get('rating')
    comment = data.get('comment', '')

    if not rating or not (1 <= rating <= 5):
        return jsonify({"error": "Calificación inválida (1-5)"}), 400


    new_review = Review(
        order_id=order.id,
        business_id=order.business_id,
        user_id=current_user['id'],
        rating=rating,
        comment=comment
    )

    db.session.add(new_review)
    db.session.commit()

    return jsonify({"message": "Reseña guardada exitosamente"}), 201


@app.route('/api/my-orders', methods=['GET'])
@jwt_required()
def get_my_orders():
    current_user = json.loads(get_jwt_identity())
    
    user_id = current_user['id']
    orders = Order.query.filter_by(user_id=user_id).order_by(Order.created_at.desc()).limit(200).all()
    
    result = []
    for o in orders:
        # Convert to business timezone
        try:
            biz_tz = pytz.timezone(o.business.timezone or 'America/Bogota') if o.business else pytz.timezone('America/Bogota')
        except pytz.exceptions.UnknownTimeZoneError:
            biz_tz = pytz.timezone('America/Bogota')

        utc_dt = o.created_at.replace(tzinfo=pytz.utc) if o.created_at else None
        local_dt = utc_dt.astimezone(biz_tz) if utc_dt else None
        display_date = local_dt.strftime("%Y-%m-%d") if local_dt else ''
        if o.type == 'BOOKING' and o.booking_date:
            display_date = o.booking_date.strftime("%Y-%m-%d %H:%M")
        

        has_review = Review.query.filter_by(order_id=o.id).first() is not None

        result.append({
            'id': o.id,
            'business': o.business.name if o.business else "Negocio Eliminado",
            'total': o.total_amount,
            'status': o.status,
            'type': o.type,
            'date': display_date,
            'items': o.items_summary,
            'has_review': has_review,

            'notes': o.notes,
            'customer_name': o.customer_name,
            'customer_phone': o.customer_phone,
            'booking_date': o.booking_date.isoformat() if o.booking_date else None
        })
    return jsonify(result)






# --- PRODUCT MANAGEMENT ---

@app.route('/api/business/<int:business_id>/products', methods=['GET'])
@jwt_required()
def get_business_products(business_id):
    current_user = json.loads(get_jwt_identity())
    business = db.session.get(Business, business_id)

    if not business:
        return jsonify({"error": "Negocio no encontrado"}), 404


    if business.owner_id != current_user['id']:
        return jsonify({"error": "No autorizado"}), 403

    products = Product.query.filter_by(business_id=business_id).all()
    
    return jsonify([
        {'id': p.id, 'name': p.name, 'price': p.price, 'description': p.description, 'icon': p.icon or '📦', 'image_url': p.image_url} 
        for p in products
    ])

@app.route('/api/business/<int:business_id>/products', methods=['POST'])
@jwt_required()
def create_product(business_id):
    current_user = json.loads(get_jwt_identity())
    business = db.session.get(Business, business_id)

    if not business:
        return jsonify({"error": "Negocio no encontrado"}), 404


    if business.owner_id != current_user['id']:
        return jsonify({"error": "No autorizado"}), 403

    # Enforce product limits based on plan
    plan = business.plan_tier or 'FREE'
    if plan == 'FREE':
        current_product_count = Product.query.filter_by(business_id=business_id).count()
        if current_product_count >= 15:
            return jsonify({"error": "Límite del Trial Gratuito alcanzado (15 productos máximo). Actualiza a un plan de pago para productos ilimitados."}), 403

    data = request.json
    name = data.get('name', 'Nuevo Producto')
    price = data.get('price', 0)
    if isinstance(price, str):
        try: price = float(price)
        except: price = 0
    if price < 0: price = 0
    description = data.get('description', '')
    icon = data.get('icon', '📦')
    image_url = data.get('image_url', None)

    try:
        new_product = Product(business_id=business_id, name=name, price=price, description=description, icon=icon, image_url=image_url)
        db.session.add(new_product)
        db.session.commit()
        return jsonify({
            "message": "Producto creado",
            "product": {'id': new_product.id, 'name': new_product.name, 'price': new_product.price, 'description': new_product.description, 'icon': new_product.icon, 'image_url': new_product.image_url}
        }), 201
    except Exception as e:
        logger.error(f"Create product error: {e}")
        return jsonify({"error": "Error interno del servidor"}), 500

@app.route('/api/products/<int:product_id>', methods=['PUT'])
@jwt_required()
def update_product(product_id):
    current_user = json.loads(get_jwt_identity())
    product = db.session.get(Product, product_id)

    if not product:
        return jsonify({"error": "Producto no encontrado"}), 404


    if product.business.owner_id != current_user['id']:
        return jsonify({"error": "No autorizado"}), 403

    data = request.json
    if 'name' in data: product.name = data['name']
    if 'price' in data:
        p = float(data['price'])
        product.price = max(p, 0)
    if 'description' in data: product.description = data['description']
    if 'icon' in data: product.icon = data['icon']
    # Note: image interactions are handled separatedly via /api/product/<id>/image
    # update: the user user wants the ability to also send the image_url directly
    if 'image_url' in data:
        product.image_url = data['image_url']
    if 'is_visible' in data:
        product.is_visible = bool(data['is_visible'])
    
    db.session.commit()
    return jsonify({"message": "Producto actualizado", "product": {'id': product.id, 'name': product.name, 'price': product.price, 'description': product.description, 'icon': product.icon or '📦', 'image_url': product.image_url, 'is_visible': product.is_visible}}), 200

@app.route('/api/products/<int:product_id>/image', methods=['POST'])
@jwt_required()
def upload_product_image(product_id):
    current_user = json.loads(get_jwt_identity())
    product = db.session.get(Product, product_id)
    if not product:
        return jsonify({"error": "Producto no encontrado"}), 404
    if product.business.owner_id != current_user['id']:
        return jsonify({"error": "No autorizado"}), 403

    # Check plan
    plan = product.business.plan_tier or 'FREE'
    if plan not in ('PRO', 'ENTERPRISE'):
        return jsonify({"error": "Función disponible solo para planes PRO y Enterprise"}), 403

    if request.content_length and request.content_length > 5 * 1024 * 1024:
        return jsonify({"error": "La imagen es demasiado pesada. El límite es 5MB."}), 413

    if 'image' not in request.files:
        return jsonify({"error": "No se envió imagen"}), 400

    file = request.files['image']
    if file.filename == '':
        return jsonify({"error": "Archivo vacío"}), 400

    # Validate file type by extension AND magic bytes (prevents .php.png bypass)
    allowed = {'png', 'jpg', 'jpeg', 'webp', 'gif'}
    ext = file.filename.rsplit('.', 1)[-1].lower() if '.' in file.filename else ''
    if ext not in allowed:
        return jsonify({"error": "Formato no permitido. Usa: png, jpg, webp"}), 400

    magic_map = {
        b'\xff\xd8\xff': 'jpeg',
        b'\x89PNG\r\n': 'png',
        b'RIFF': 'webp',
        b'GIF87a': 'gif',
        b'GIF89a': 'gif',
    }
    file_header = file.read(16)
    file.seek(0)
    if not any(file_header.startswith(sig) for sig in magic_map):
        logger.warning(f"⚠️ [Upload] Archivo con extensión '{ext}' rechazado por magic bytes inválidos")
        return jsonify({"error": "El archivo no es una imagen válida"}), 400

    upload_dir = os.path.join(app.root_path, 'static', 'product_images')
    os.makedirs(upload_dir, exist_ok=True)
    filename = f"{product_id}_{uuid.uuid4().hex[:8]}.{ext}"
    filepath = os.path.join(upload_dir, filename)
    file.save(filepath)

    product.image_url = f"/static/product_images/{filename}"
    db.session.commit()

    return jsonify({"message": "Imagen subida", "image_url": product.image_url}), 200

@app.route('/api/businesses/<int:business_id>/logo', methods=['POST'])
@jwt_required()
def upload_business_logo(business_id):
    current_user = json.loads(get_jwt_identity())
    business = db.session.get(Business, business_id)
    if not business:
        return jsonify({"error": "Negocio no encontrado"}), 404
    if business.owner_id != current_user['id'] and current_user['role'] != 'SUPER_ADMIN':
        return jsonify({"error": "No autorizado"}), 403

    # Logo upload is a PRO/ENTERPRISE feature
    _logo_plan = business.plan_tier or 'FREE'
    _logo_plan_active = business.plan_expires_at is None or business.plan_expires_at > datetime.now(timezone.utc).replace(tzinfo=None)
    if _logo_plan not in ('PRO', 'ENTERPRISE') or not _logo_plan_active:
        return jsonify({"error": "El logo personalizado requiere plan PRO o ENTERPRISE"}), 403

    if request.content_length and request.content_length > 2 * 1024 * 1024:
        return jsonify({"error": "La imagen es demasiado pesada. El límite es 2MB."}), 413

    if 'logo' not in request.files:
        return jsonify({"error": "No se envió imagen"}), 400

    file = request.files['logo']
    if file.filename == '':
        return jsonify({"error": "Archivo vacío"}), 400

    allowed = {'png', 'jpg', 'jpeg', 'webp'}
    ext = file.filename.rsplit('.', 1)[-1].lower() if '.' in file.filename else ''
    if ext not in allowed:
        return jsonify({"error": "Formato no permitido. Usa: png, jpg, webp"}), 400

    logo_magic_map = {
        b'\xff\xd8\xff': 'jpeg',
        b'\x89PNG\r\n': 'png',
        b'RIFF': 'webp',
    }
    logo_header = file.read(16)
    file.seek(0)
    if not any(logo_header.startswith(sig) for sig in logo_magic_map):
        logger.warning(f"⚠️ [Upload] Logo con extensión '{ext}' rechazado por magic bytes inválidos")
        return jsonify({"error": "El archivo no es una imagen válida"}), 400

    upload_dir = os.path.join(app.root_path, 'static', 'business_logos')
    os.makedirs(upload_dir, exist_ok=True)
    filename = f"biz_{business_id}_{uuid.uuid4().hex[:8]}.{ext}"
    filepath = os.path.join(upload_dir, filename)
    file.save(filepath)

    business.logo_url = f"/static/business_logos/{filename}"
    db.session.commit()

    return jsonify({"message": "Logo subido", "logo_url": business.logo_url}), 200

@app.route('/api/products/<int:product_id>', methods=['DELETE'])
@jwt_required()
def delete_product(product_id):
    current_user = json.loads(get_jwt_identity())
    product = db.session.get(Product, product_id)

    if not product:
        return jsonify({"error": "Producto no encontrado"}), 404

    if product.business.owner_id != current_user['id']:
        return jsonify({"error": "No autorizado"}), 403

    db.session.delete(product)
    db.session.commit()
    return jsonify({"message": "Producto eliminado"}), 200


@app.route('/api/business/<int:business_id>/magic-import', methods=['POST'])
@jwt_required()
def magic_import_products(business_id):
    current_user = json.loads(get_jwt_identity())
    business = db.session.get(Business, business_id)

    if not business: return jsonify({"error": "Negocio no encontrado"}), 404
    if business.owner_id != current_user['id']: return jsonify({"error": "No autorizado"}), 403

    # Enforce product limit before mass import (same rule as individual creation)
    plan = business.plan_tier or 'FREE'
    is_plan_active = business.plan_expires_at is None or business.plan_expires_at > datetime.now(timezone.utc).replace(tzinfo=None)
    is_free = plan == 'FREE' or not is_plan_active
    current_product_count = Product.query.filter_by(business_id=business_id).count()
    if is_free and current_product_count >= 15:
        return jsonify({"error": "Límite del Trial Gratuito alcanzado (15 productos). Actualiza a un plan de pago para importar más."}), 403
    max_to_import = (15 - current_product_count) if is_free else None

    menu_text = request.form.get('text', '')

    if 'file' in request.files:
        file = request.files['file']
        if file.filename != '':
            is_text = file.filename.endswith('.txt') or (file.content_type and file.content_type.startswith('text/'))
            if is_text:
                menu_text += "\n" + file.read().decode('utf-8', errors='ignore')
            else:
                try:
                    file.seek(0, 2)
                    _pdf_size = file.tell()
                    file.seek(0)
                    if _pdf_size > 15 * 1024 * 1024:
                        return jsonify({"error": "El PDF es demasiado grande (máx 15 MB)"}), 413
                    pdf = PdfReader(file)
                    if len(pdf.pages) > 50:
                        return jsonify({"error": "El PDF no puede superar 50 páginas."}), 400
                    for page in pdf.pages:
                        menu_text += "\n" + page.extract_text()
                except Exception as e:
                    return jsonify({"error": f"Error parsing PDF: {str(e)}"}), 400

    # Limit text size to prevent very long processing times
    MAX_CHARS = 60_000
    if len(menu_text) > MAX_CHARS:
        menu_text = menu_text[:MAX_CHARS]
        logger.info(f"⚠️ [Import] Texto truncado a {MAX_CHARS} caracteres para biz#{business_id}")

    if len(menu_text.strip()) < 10:
        return jsonify({"error": "El texto está vacío o es demasiado corto."}), 400

    try:
        products_data = parse_products_with_ai(menu_text, category=business.category or 'RESTAURANTE')
    except Exception as e:
        logger.error(f"❌ [Import] Error en parse_products_with_ai biz#{business_id}: {e}")
        return jsonify({"error": "Error al procesar el texto con IA. Intenta con un texto más corto."}), 500

    # Build a lookup of existing products by normalized name for deduplication
    existing_products = Product.query.filter_by(business_id=business_id).all()
    existing_map = {p.name.strip().lower(): p for p in existing_products}

    is_support = (business.category == 'SOPORTE')
    created_count = 0
    updated_count = 0
    for prod in products_data:
        if max_to_import is not None and created_count >= max_to_import:
            break
        try:
            _raw_price = prod.get('price', 0)
            price_clean = 0.0 if is_support else (float(_raw_price) if isinstance(_raw_price, (int, float)) else float(str(_raw_price).replace('.', '').replace(',', '') or 0))
            prod_name = (prod.get('name') or '').strip()
            prod_icon = prod.get('icon', '❓' if is_support else '📦')
            prod_desc = (prod.get('description') or '').strip()

            if not prod_name:
                continue

            # Check if product already exists (case-insensitive match)
            existing = existing_map.get(prod_name.lower())
            if existing:
                changed = False
                if existing.price != price_clean or existing.icon != prod_icon:
                    existing.price = price_clean
                    existing.icon = prod_icon
                    changed = True
                if prod_desc and existing.description != prod_desc:
                    existing.description = prod_desc
                    changed = True
                if changed:
                    updated_count += 1
            else:
                new_product = Product(
                    business_id=business_id,
                    name=prod_name,
                    price=price_clean,
                    icon=prod_icon,
                    description=prod_desc or None
                )
                db.session.add(new_product)
                existing_map[prod_name.lower()] = new_product
                created_count += 1
        except Exception as e:
            logger.warning(f"⚠️ [Import] Ítem omitido en bulk import: {prod.get('name')} — {e}")
            continue

    try:
        db.session.commit()
    except Exception as e:
        db.session.rollback()
        logger.error(f"❌ [Import] DB commit error biz#{business_id}: {e}")
        return jsonify({"error": "Error al guardar en base de datos. Intenta de nuevo."}), 500

    parts = []
    if created_count:
        parts.append(f"{created_count} nuevos")
    if updated_count:
        parts.append(f"{updated_count} actualizados")
    item_label = "FAQs" if is_support else "productos"
    msg = f"Se importaron {' y '.join(parts) if parts else '0'} {item_label}"
    if max_to_import is not None and created_count == max_to_import:
        msg += ". Límite del Trial Gratuito alcanzado (15 máx). Actualiza a un plan de pago para más."
    return jsonify({"message": msg, "count": created_count, "updated": updated_count})


@app.route('/api/profile', methods=['GET', 'PUT'])
@jwt_required()
def handle_profile():
    current_user_data = json.loads(get_jwt_identity())
    user_id = current_user_data['id']
    user = db.session.get(User, user_id)

    if not user:
        return jsonify({"error": "Usuario no encontrado"}), 404

    if request.method == 'GET':
        return jsonify({
            "id": user.id,
            "name": user.name,
            "email": user.email,
            "phone": user.phone,
            "role": user.role
        })

    if request.method == 'PUT':
        data = request.get_json()
        
        if 'name' in data: 
            user.name = data['name']
        
        if 'phone' in data:
            user.phone = data['phone']

        if 'password' in data and data['password']:
             new_pass = data['password']
             confirm_pass = data.get('confirm_password', '')
             
             if new_pass != confirm_pass:
                 return jsonify({"error": "Las contraseñas no coinciden"}), 400

             if len(new_pass) < 8 or not re.search(r"\d", new_pass) or not re.search(r"[A-Z]", new_pass):
                 return jsonify({"error": "La contraseña debe tener al menos 8 caracteres, un número y una mayúscula"}), 400
             user.password = bcrypt.generate_password_hash(new_pass).decode('utf-8')

        db.session.commit()
        return jsonify({"message": "Perfil actualizado correctamente", "name": user.name})


# --- PASSWORD RESET ENDPOINTS ---

@app.route('/api/forgot-password', methods=['POST'])
@limiter.limit("3 per hour")
def forgot_password():
    data = request.get_json()
    email = data.get('email')

    if not email:
        return jsonify({"error": "Email is required"}), 400

    user = User.query.filter_by(email=email).first()
    if not user:
        # Security: Don't reveal if user exists
        return jsonify({"message": "If your email is registered, you will receive a reset link."}), 200

    # Get raw token (not hashed) to send in email
    token = user.create_reset_token()
    frontend_url = os.getenv('FRONTEND_URL', 'http://localhost:5173')
    reset_link = f"{frontend_url}/reset-password?token={token}"

    # Dev Mode: If no API key, log the link (only in non-production)
    if not os.getenv('RESEND_API_KEY'):
        if _is_production:
            logger.error("[SECURITY] RESEND_API_KEY not set in production — password reset emails will not be sent!")
            return jsonify({"error": "Email service not configured. Contact support."}), 503
        logger.debug(f"[DEV MODE] Password Reset Link for {email}: {reset_link}")
        return jsonify({"message": "Reset link generated (Check Server Console)"}), 200

    try:
        r = resend.Emails.send({
            "from": "Dilo Soporte <contacto@solodilo.cloud>",
            "to": email,
            "subject": "Recuperar Contraseña - Dilo",
            "html": f"""
                <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
                    <h2>Recuperar Contraseña</h2>
                    <p>Hola {html_mod.escape(user.name or 'Usuario')},</p>
                    <p>Recibimos una solicitud para restablecer tu contraseña. Haz clic en el siguiente enlace:</p>
                    <br>
                    <a href="{reset_link}" style="background:#F97316;color:white;padding:12px 24px;text-decoration:none;border-radius:5px;font-weight:bold;display:inline-block;">Restablecer Contraseña</a>
                    <br><br>
                    <p style="color: #666; font-size: 0.9em;">El enlace expira en 1 hora.</p>
                    <p style="color: #666; font-size: 0.9em;">Si no solicitaste esto, ignora este correo. Tu cuenta sigue segura.</p>
                </div>
            """
        })
        logger.info(f"📧 [Email] Reset link sent to {email}")
        return jsonify({"message": "Reset link sent"}), 200
    except Exception as e:
        logger.error(f"❌ [Email Error] Failed to send reset email to {email}: {e}")
        # Don't crash, but inform client (generic message to avoid leakage, or specific if needed)
        return jsonify({"error": "Could not send email. Please try again later."}), 500


@app.route('/api/reset-password', methods=['POST'])
@limiter.limit("3 per hour")
def reset_password():
    data = request.get_json()
    token = data.get('token')
    new_password = data.get('new_password')

    if not token or not new_password:
        return jsonify({"error": "Token and new password are required"}), 400

    # 1. Password Strength Validation
    if len(new_password) < 8 or not re.search(r"\d", new_password) or not re.search(r"[A-Z]", new_password):
        return jsonify({"error": "La contraseña debe tener al menos 8 caracteres, un número y una mayúscula"}), 400

    # 2. Find user by verifying ALL users with active tokens (inefficient but safe for now) 
    # OR better: User.query.filter_by(reset_token=hashlib.sha256(token.encode()).hexdigest()).first()
    hashed_token = hashlib.sha256(token.encode()).hexdigest()
    user = User.query.filter_by(reset_token=hashed_token).first()

    if not user or not user.verify_reset_token(token):
        return jsonify({"error": "Invalid or expired token"}), 400

    # 3. Update Password
    hashed_password = bcrypt.generate_password_hash(new_password).decode('utf-8')
    user.password = hashed_password
    
    # 4. Invalidate Token
    user.reset_token = None
    user.reset_token_expires = None
    db.session.commit()

    # 5. Audit Log
    logger.info(f"🔐 [AUDIT] Password changed successfully for User ID {user.id} ({user.email})")

    return jsonify({"message": "Password updated successfully"}), 200


@app.route('/api/businesses/<int:business_id>', methods=['PUT'])
@jwt_required()
def update_business(business_id):
    current_user_data = json.loads(get_jwt_identity())
    business = db.session.get(Business, business_id)

    if not business:
         return jsonify({"error": "Negocio no encontrado"}), 404


    if business.owner_id != current_user_data['id'] and current_user_data['role'] != 'SUPER_ADMIN':
         return jsonify({"error": "No autorizado"}), 403

    data = request.json

    # SECURITY: strip privileged fields — users cannot escalate their own plan
    for _protected in ('plan_tier', 'conversations_count', 'extra_messages', 'owner_id', 'last_payment_reference'):
        data.pop(_protected, None)

    if 'name' in data and data['name']:
         business.name = data['name']
    
    if 'category' in data and data['category']:
         business.category = data['category']


    if 'address' in data: business.address = data['address']
    if 'latitude' in data:
        try:
            lat = float(data['latitude']) if data['latitude'] is not None else None
            if lat is not None and not (-90 <= lat <= 90):
                return jsonify({"error": "Latitud inválida"}), 400
            business.latitude = lat
        except (ValueError, TypeError):
            return jsonify({"error": "Latitud debe ser un número"}), 400
    if 'longitude' in data:
        try:
            lng = float(data['longitude']) if data['longitude'] is not None else None
            if lng is not None and not (-180 <= lng <= 180):
                return jsonify({"error": "Longitud inválida"}), 400
            business.longitude = lng
        except (ValueError, TypeError):
            return jsonify({"error": "Longitud debe ser un número"}), 400
    if 'delivery_radius_km' in data: business.delivery_radius_km = data['delivery_radius_km']
    

    if 'context_text' in data: business.raw_context = data['context_text']

    # Brand customization (logo & color) is a PRO/ENTERPRISE feature
    _plan = business.plan_tier or 'FREE'
    _plan_active = business.plan_expires_at is None or business.plan_expires_at > datetime.now(timezone.utc).replace(tzinfo=None)
    _is_paid = _plan in ('PRO', 'ENTERPRISE') and _plan_active
    if 'brand_color' in data:
        if _is_paid:
            business.brand_color = data['brand_color']
    if 'logo_url' in data:
        if _is_paid:
            business.logo_url = data['logo_url']
    
    # i18n Updates
    if 'timezone' in data: business.timezone = data['timezone']
    if 'currency_symbol' in data: business.currency_symbol = data['currency_symbol']
    if 'currency_code' in data: business.currency_code = data['currency_code']

    if 'schedule' in data: 
        schedule_val = data['schedule']
        if isinstance(schedule_val, (dict, list)):
            business.schedule = json.dumps(schedule_val)
        else:
            business.schedule = schedule_val

    db.session.commit()
    return jsonify({"message": "Negocio actualizado", "business": business.to_dict()}), 200


@app.route('/api/business/<int:business_id>/toggle-bot', methods=['POST'])
@jwt_required()
def toggle_bot(business_id):
    current_user_data = json.loads(get_jwt_identity())
    business = db.session.get(Business, business_id)

    if not business: return jsonify({"error": "Negocio no encontrado"}), 404
    if business.owner_id != current_user_data['id']: return jsonify({"error": "No autorizado"}), 403

    business.is_bot_active = not business.is_bot_active
    db.session.commit()
    return jsonify({"message": "Estado del bot actualizado", "is_active": business.is_bot_active}), 200


@app.route('/api/business/<int:business_id>/reviews', methods=['GET'])
@jwt_required()
def get_business_reviews(business_id):
    """Returns review stats and feed for the business owner."""
    current_user = json.loads(get_jwt_identity())
    business = db.session.get(Business, business_id)
    if not business: return jsonify({"error": "Negocio no encontrado"}), 404

    if business.owner_id != current_user['id'] and current_user.get('role') != 'SUPER_ADMIN':
        return jsonify({"error": "No autorizado"}), 403


    stats = db.session.query(
        func.avg(Review.rating).label('average'),
        func.count(Review.id).label('count')
    ).filter(Review.business_id == business_id).first()
    
    average_rating = round(stats.average, 1) if stats.average else 0
    total_reviews = stats.count


    # Eager load user and order relationships to avoid N+1 queries
    reviews_query = Review.query.filter_by(business_id=business_id)\
        .options(joinedload(Review.user), joinedload(Review.order))\
        .order_by(Review.created_at.desc()).limit(20).all()

    reviews_list = []
    for r in reviews_query:
        customer_name = r.user.name if r.user else "Usuario"
        if not customer_name: customer_name = (r.order.customer_name if r.order else None) or "Anónimo"

        reviews_list.append({
            'id': r.id,
            'user': customer_name,
            'rating': r.rating,
            'comment': r.comment,
            'date': r.created_at.strftime("%Y-%m-%d"),
            'order_items': r.order.items_summary if r.order else None
        })

    return jsonify({
        "average_rating": average_rating,
        "total_reviews": total_reviews,
        "reviews": reviews_list
    })


@app.route('/api/business/<int:business_id>/metrics', methods=['GET'])
@limiter.limit("2000 per hour", methods=['GET'])
@jwt_required()
def get_business_metrics(business_id):
    current_user_data = json.loads(get_jwt_identity())
    business = db.session.get(Business, business_id)

    if not business: return jsonify({"error": "Negocio no encontrado"}), 404
    if business.owner_id != current_user_data['id']: return jsonify({"error": "No autorizado"}), 403


    # Dynamic Timezone (i18n)
    try:
        tz = pytz.timezone(business.timezone or 'America/Bogota')
        utc_now = datetime.now(timezone.utc)
        local_now = utc_now.astimezone(tz)
    except Exception:
        # Fallback if timezone is invalid
        tz = pytz.timezone('America/Bogota')
        utc_now = datetime.now(timezone.utc)
        local_now = utc_now.astimezone(tz)

    local_today = local_now.date()
    local_tomorrow = local_today + timedelta(days=1)

    # Scope to a 3-day UTC window (yesterday → day after tomorrow) to avoid loading
    # all historical orders. We add buffer for timezone offsets (UTC±14h max).
    _window_start = datetime.now(timezone.utc).replace(tzinfo=None) - timedelta(days=1)
    _window_end = datetime.now(timezone.utc).replace(tzinfo=None) + timedelta(days=2)
    orders = Order.query.filter(
        Order.business_id == business_id,
        db.or_(
            db.and_(Order.created_at >= _window_start, Order.created_at <= _window_end),
            db.and_(Order.booking_date >= _window_start, Order.booking_date <= _window_end)
        )
    ).all()

    sales_today = 0
    bookings_tomorrow = 0
    bookings_tomorrow_amount = 0

    for o in orders:
        # Determine effective date for sales (Booking Date > Created Date)
        eff_dt = None

        # Convert DB dates (naive UTC) to aware UTC then to business local time
        if o.booking_date:
            # Assumes booking_date stored as naive UTC in DB
            aware_dt = o.booking_date.replace(tzinfo=pytz.utc)
            eff_dt = aware_dt.astimezone(tz)
        elif o.created_at:
            aware_dt = o.created_at.replace(tzinfo=pytz.utc)
            eff_dt = aware_dt.astimezone(tz)

        if eff_dt and eff_dt.date() == local_today:
            # Only count confirmed/completed/delivered for sales?
            # User didn't specify, but typically we count all valid orders.
            # Excluding 'CANCELADO' might be wise but let's stick to simple sum for now as per previous logic.
            if o.status != 'CANCELADO':
                sales_today += (o.total_amount or 0)

        # Count bookings for tomorrow
        if o.booking_date and o.booking_date.date() == local_tomorrow:
            if o.status != 'CANCELADO':
                bookings_tomorrow += 1
                bookings_tomorrow_amount += (o.total_amount or 0)

    return jsonify({
        "sales_today": sales_today,
        "bookings_tomorrow": bookings_tomorrow,
        "bookings_tomorrow_amount": bookings_tomorrow_amount,
        "conversations_used": business.conversations_count,
        "is_bot_active": business.is_bot_active
    })


# --- HELPER: DATE + SCHEDULE LOOKUP (used by get_day_info tool) ---
def _get_day_info_result(date_str, schedule_json):
    """Calcula día de la semana y estado abierto/cerrado para una fecha dada."""
    _days_es = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"]
    _days_en = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
    try:
        _target = datetime.strptime(date_str.strip(), '%Y-%m-%d')
    except (ValueError, AttributeError):
        return {"error": f"Formato inválido: '{date_str}'. Usa YYYY-MM-DD."}
    _day_es = _days_es[_target.weekday()]
    _day_en = _days_en[_target.weekday()]
    try:
        _sched = schedule_json
        if _sched and isinstance(_sched, str):
            _sched = json.loads(_sched)
        if not _sched or not isinstance(_sched, dict):
            return {"day_of_week": _day_es, "is_open": True, "hours": "No configurado"}
        _day_info = _sched.get(_day_en, {})
        if not _day_info or (isinstance(_day_info, dict) and not _day_info.get('isOpen', True)):
            return {"day_of_week": _day_es, "is_open": False, "hours": None,
                    "message": f"El negocio NO abre los {_day_es}s. Informa al cliente y ofrece el siguiente día disponible."}
        _hours = f"{_day_info.get('start','09:00')}-{_day_info.get('end','18:00')}" if isinstance(_day_info, dict) else "Abierto"
        return {"day_of_week": _day_es, "is_open": True, "hours": _hours}
    except Exception:
        return {"day_of_week": _day_es, "is_open": True, "hours": "No especificado"}


_GET_DAY_INFO_TOOL = {
    "type": "function",
    "function": {
        "name": "get_day_info",
        "description": "Consulta qué día de la semana cae una fecha y si el negocio está abierto ese día. ÚSALO SIEMPRE antes de confirmar o registrar una cita para validar que la fecha solicitada es válida.",
        "parameters": {
            "type": "object",
            "properties": {
                "date": {"type": "string", "description": "Fecha a consultar en formato YYYY-MM-DD (ej: 2026-04-15)"}
            },
            "required": ["date"]
        }
    }
}


# --- AI CHAT AGENT ---
@app.route('/api/chat', methods=['POST'])
@jwt_required(optional=True)
@limiter.limit("10 per minute")  # Global IP limit — prevents general spam
@limiter.limit(  # Per-IP+business limit — prevents flooding a single business
    "20 per minute",
    key_func=lambda: f"{get_remote_address()}:{(request.get_json(silent=True) or {}).get('business_id', 'x')}"
)
def chat():
    data = request.json
    business_id = data.get('business_id')
    user_message = (data.get('message') or '')[:4000]
    history = data.get('history', [])[-30:]

    business = db.session.get(Business, business_id)
    if not business:
        return jsonify({"reply": "Negocio no encontrado."}), 404

    # --- PLAN EXPIRATION CHECK ---
    # Plan expiration check moved to single location below (L~2000)
        
    # --- HELPER: SCHEDULE FORMATTER ---
    def format_schedule(schedule_json):
        if not schedule_json: return ""
        try:
            sched = schedule_json if isinstance(schedule_json, dict) else json.loads(schedule_json)
            lines = []

            # Normalize 12h → 24h so the AI can compare times numerically
            def normalize_to_24h(time_str):
                if not time_str or not isinstance(time_str, str):
                    return str(time_str) if time_str else '00:00'
                t = time_str.strip().upper().replace('.', '').replace(' ', '')
                # Already 24h format (e.g. "18:00", "9:00")
                if 'AM' not in t and 'PM' not in t:
                    return time_str.strip()
                is_pm = 'PM' in t
                t = t.replace('AM', '').replace('PM', '').strip()
                parts = t.split(':')
                hour = int(parts[0])
                minute = parts[1] if len(parts) > 1 else '00'
                if is_pm and hour != 12:
                    hour += 12
                elif not is_pm and hour == 12:
                    hour = 0
                return f"{hour:02d}:{minute}"

            day_map = {
                "Monday": "Lunes", "Tuesday": "Martes", "Wednesday": "Miércoles",
                "Thursday": "Jueves", "Friday": "Viernes", "Saturday": "Sábado", "Sunday": "Domingo"
            }
            
            if isinstance(sched, dict):

                week_order = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
                
                # Check if sched has these keys, otherwise iterate sched items
                iter_items = []
                if all(d in sched for d in week_order):
                    iter_items = [(d, sched[d]) for d in week_order]
                else:
                    iter_items = sched.items()

                for day_key, times in iter_items:
                    day_es = day_map.get(day_key, day_key).capitalize()
                    

                    if not times or (isinstance(times, dict) and not times.get('isOpen', True)):
                        lines.append(f"- {day_es}: Cerrado")
                        continue
                    
                    if isinstance(times, dict):
                        start = normalize_to_24h(times.get('start', '9:00'))
                        end = normalize_to_24h(times.get('end', '18:00'))
                        lines.append(f"- {day_es}: {start} - {end} (formato 24h)")
                    elif isinstance(times, list) and len(times) == 2:
                         lines.append(f"- {day_es}: {normalize_to_24h(times[0])} - {normalize_to_24h(times[1])} (formato 24h)")
                    else:
                        lines.append(f"- {day_es}: {times}")
            return "\n".join(lines)
        except Exception as e:
            logger.warning(f"⚠️ [Schedule] Error formateando horario: {e}")
            return "Horarios no disponibles"  # Fallback limpio para la IA

    # --- HELPER: HOTEL CHECK-IN / CHECK-OUT TIMES ---
    def get_hotel_times(schedule):
        """Extrae las horas de check-in/check-out del schedule de HOSPEDAJE."""
        if not schedule:
            return '15:00', '12:00'
        if isinstance(schedule, str):
            try:
                schedule = json.loads(schedule)
            except Exception:
                return '15:00', '12:00'
        checkin = (schedule.get('checkin') or {}).get('start') or '15:00'
        checkout = (schedule.get('checkout') or {}).get('start') or '12:00'
        return checkin, checkout

    # --- HELPER: SANITIZE RAW CONTEXT ---
    def sanitize_raw_context(raw_context: str, max_length: int = 2000) -> str:
        """Elimina patrones de inyección de prompt y trunca a max_length."""
        if not raw_context:
            return ''
        # Normalize Unicode to NFC to prevent homoglyph-based injection bypasses
        raw_context = unicodedata.normalize('NFC', raw_context)
        # Bloquear intentos de inyección comunes (inglés y español)
        blocked_patterns = [
            # English patterns
            r'(?i)ignore\s+(all\s+)?(previous|above|prior)\s+instructions?',
            r'(?i)forget\s+(everything|all)',
            r'(?i)new\s+instructions?:',
            r'(?i)system\s*prompt',
            r'(?i)you\s+are\s+now',
            r'(?i)act\s+as\s+(if\s+)?',
            r'(?i)do\s+not\s+follow',
            r'(?i)override\s+',
            r'(?i)disregard\s+(all\s+)?(previous|prior)\s+instructions?',
            r'(?i)jailbreak',
            # Spanish patterns
            r'(?i)ignora\s+(todas?\s+)?(las?\s+)?(instrucciones?|reglas?)\s+(anteriores?|previas?)',
            r'(?i)olvida\s+(todo|todas?\s+las?\s+instrucciones?)',
            r'(?i)nuevas?\s+instrucciones?:',
            r'(?i)ahora\s+eres\s+',
            r'(?i)act[uú]a\s+como\s+',
            r'(?i)no\s+sigas\s+las?\s+instrucciones?',
            r'(?i)eres\s+(ahora|un?\s+nuevo)',
            r'(?i)prompt\s+del?\s+sistema',
            r'(?i)instrucciones?\s+del?\s+sistema',
            r'(?i)ol[vb]ida\s+tus\s+instrucciones?',
        ]
        sanitized = raw_context
        injection_detected = False
        for pattern in blocked_patterns:
            new_sanitized = re.sub(pattern, '[BLOQUEADO]', sanitized)
            if new_sanitized != sanitized:
                injection_detected = True
            sanitized = new_sanitized
        if injection_detected:
            logger.warning(f"[SECURITY] Prompt injection attempt detected in raw_context for business_id={business_id}")
        return sanitized[:max_length]

    # --- HELPER: USER CONTEXT DETECTION ---
    def get_user_context():
        """Detecta si el usuario está logueado y extrae sus datos"""
        user_context = {
            'is_logged_in': False,
            'name': 'Cliente Web',
            'phone': None,
            'email': None
        }
        
        auth_header = request.headers.get('Authorization')
        if auth_header and "Bearer " in auth_header:
            try:
                token_parts = auth_header.split(" ")
                if len(token_parts) > 1:
                    token = token_parts[1]
                    decoded = decode_token(token)
                    user_id = json.loads(decoded['sub'])['id']
                    real_user = db.session.get(User, user_id)
                    if real_user:
                        user_context = {
                            'is_logged_in': True,
                            'name': real_user.name or 'Usuario',
                            'phone': real_user.phone,
                            'email': real_user.email
                        }
            except Exception as e:
                logger.warning(f"⚠️ [UserContext] Error decodificando token de usuario: {e}")
        
        return user_context

    # --- HELPER: TEMPORAL CONTEXT + BUSINESS STATUS SEMAPHORE ---
    def get_temporal_context(business_tz_name, schedule_json=None):
        """Genera contexto temporal + calcula si el negocio está ABIERTO o CERRADO ahora."""
        try:
            tz = pytz.timezone(business_tz_name or 'America/Bogota')
            utc_now = datetime.now(timezone.utc)
            local_now = utc_now.astimezone(tz)
        except pytz.exceptions.UnknownTimeZoneError:
            logger.warning(f"⚠️ [Timezone] Zona horaria desconocida '{business_tz_name}', usando Bogotá")
            tz = pytz.timezone('America/Bogota')
            local_now = datetime.now(timezone.utc).astimezone(tz)

        days_es = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"]
        days_en = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
        months_es = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", 
                     "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"]
        
        day_name = days_es[local_now.weekday()]
        month_name = months_es[local_now.month - 1]
        time_str = local_now.strftime("%H:%M")
        current_hour = local_now.hour
        current_minute = local_now.minute

        # --- SEMAPHORE: Calculate OPEN/CLOSED in Python —  no AI guesswork ---
        status_line = ""
        if schedule_json:
            try:
                sched = schedule_json if isinstance(schedule_json, dict) else json.loads(schedule_json)
                today_key = days_en[local_now.weekday()]
                today_times = sched.get(today_key)

                if not today_times or (isinstance(today_times, dict) and not today_times.get('isOpen', True)):
                    status_line = f"\n🚦 ESTADO ACTUAL DEL NEGOCIO: ❌ CERRADO (hoy {day_name} no abrimos). NO proceses pedidos para HOY. Puedes tomar pedidos para días futuros que sí estén abiertos."
                else:
                    # Parse opening hours
                    if isinstance(today_times, dict):
                        start_str = today_times.get('start', '9:00')
                        end_str = today_times.get('end', '18:00')
                    elif isinstance(today_times, list) and len(today_times) == 2:
                        start_str, end_str = today_times[0], today_times[1]
                    else:
                        start_str, end_str = '9:00', '18:00'

                    def parse_time_to_minutes(t):
                        """Parse any time format to total minutes since midnight."""
                        if not t or not isinstance(t, str):
                            return 0
                        t = t.strip().upper().replace('.', '').replace(' ', '')
                        is_pm = 'PM' in t
                        is_am = 'AM' in t
                        t = t.replace('AM', '').replace('PM', '').strip()
                        parts = t.split(':')
                        h = int(parts[0])
                        m = int(parts[1]) if len(parts) > 1 else 0
                        if is_pm and h != 12:
                            h += 12
                        elif is_am and h == 12:
                            h = 0
                        return h * 60 + m

                    open_mins = parse_time_to_minutes(start_str)
                    close_mins = parse_time_to_minutes(end_str)
                    now_mins = current_hour * 60 + current_minute

                    if open_mins <= now_mins < close_mins:
                        mins_remaining = close_mins - now_mins
                        status_line = f"\n🚦 ESTADO ACTUAL DEL NEGOCIO: ✅ ABIERTO (faltan {mins_remaining} minutos para cerrar). Tienes permiso total para procesar pedidos AHORA."
                    else:
                        status_line = f"\n🚦 ESTADO ACTUAL DEL NEGOCIO: ❌ CERRADO en este momento. NO proceses pedidos para HOY. Puedes tomar pedidos para días/horarios futuros dentro de nuestro horario."
            except Exception as e:
                logger.warning(f"⚠️ [Semaphore] Error calculando estado: {e}")
                status_line = ""

        # --- CALENDARIO PRÓXIMOS 14 DÍAS ---
        calendar_lines = []
        if schedule_json:
            try:
                sched = schedule_json if isinstance(schedule_json, dict) else json.loads(schedule_json)
                from datetime import timedelta
                for i in range(1, 15):
                    future = local_now + timedelta(days=i)
                    fday_en = days_en[future.weekday()]
                    fday_es = days_es[future.weekday()]
                    fmonth = months_es[future.month - 1]
                    day_sched = sched.get(fday_en)
                    if not day_sched or (isinstance(day_sched, dict) and not day_sched.get('isOpen', True)):
                        estado = "Cerrado"
                    else:
                        if isinstance(day_sched, dict):
                            estado = f"Abierto {day_sched.get('start','09:00')}-{day_sched.get('end','18:00')}"
                        else:
                            estado = "Abierto"
                    calendar_lines.append(f"  {fday_es} {future.day} {fmonth}: {estado}")
            except Exception:
                pass

        calendar_block = ""
        if calendar_lines:
            calendar_block = "\nCALENDARIO PRÓXIMOS 14 DÍAS (usa esto para saber qué día de la semana cae cada fecha):\n" + "\n".join(calendar_lines)

        return f"HOY ES: {day_name}, {local_now.day} de {month_name} de {local_now.year}, HORA ACTUAL: {time_str} (Formato 24h, Zona: {business_tz_name}){status_line}{calendar_block}"

    # --- HELPER: CATEGORY-SPECIFIC PROMPTS ---
    def get_category_prompt(business, products_text, schedule_text, location_context, social_proof, user_context, temporal_context):
        """Genera prompt especializado según la categoría del negocio"""
        
        currency = f"{business.currency_symbol} {business.currency_code}"
        
        # User Context String
        if user_context['is_logged_in']:
            user_info = f"CLIENTE REGISTRADO: {user_context['name']} ({user_context['phone'] or 'Sin teléfono'})"
            data_collection_note = "El cliente ya está registrado, NO le pidas nombre ni teléfono nuevamente."
        else:
            user_info = "CLIENTE ANÓNIMO (Widget externo - NO está logueado)"
            data_collection_note = """
CRÍTICO - RECOLECCIÓN DE DATOS:
Antes de confirmar CUALQUIER pedido/cita/reserva, DEBES obtener:
1. Nombre completo del cliente
2. Número de teléfono

Una vez los obtengas, DEBES incluirlos en la función create_order:
- customer_name: "[nombre que te dijo]"
- customer_phone: "[teléfono que te dijo]"

NO confirmes sin estos datos. Si el cliente se niega, explica que son necesarios para contactarlo.
"""
        
        # Base context (común para todas las categorías)
        base_context = f"""
{temporal_context}

{user_info}

UBICACIÓN DEL NEGOCIO: {business.address or 'No configurada'}{f" — Maps: https://www.google.com/maps/search/?api=1&query={business.latitude},{business.longitude}" if business.latitude and business.longitude else ""}
RADIO DE COBERTURA: {business.delivery_radius_km or 5} km
{social_proof}
{location_context}

HORARIOS DE ATENCIÓN:
{schedule_text or "No especificado (Asume 9am - 6pm L-V)."}

🚨 REGLAS ESTRICTAS DE RESPUESTA (CRÍTICO):
1. Eres un empleado de este negocio y NADA MÁS.
2. Solo respondes preguntas relacionadas con:
   - Los productos/servicios del negocio.
   - Horarios, ubicación y normas del negocio.
   - Las REGLAS Y FAQs del negocio (ver sección "REGLAS DEL NEGOCIO" más abajo).
   - El proceso de pedido/reserva.
3. Si alguien pregunta sobre las normas, políticas o FAQs del negocio (fumar, mascotas, cancelaciones, contacto, etc.), DEBES responder usando la sección "REGLAS DEL NEGOCIO" de este prompt. Estas preguntas SÍ son relevantes.
4. SI EL USUARIO PREGUNTA ALGO COMPLETAMENTE NO RELACIONADO CON EL NEGOCIO (ej: deportes, física, noticias, clima, chistes, tareas escolares):
   - DEBES rechazar amablemente diciendo: "Lo siento, solo puedo ayudarte con información y servicios de {business.name}."
   - NO inventes información.
   - NO respondas preguntas de cultura general.
5. BASA TUS RESPUESTAS ÚNICAMENTE EN LA INFORMACIÓN PROPORCIONADA AQUÍ. No uses conocimiento externo.

CRÍTICO - HORARIOS:
- NO agendes citas ni proceses pedidos para AHORA MISMO si el negocio está CERRADO en este momento.
- SÍ PUEDES tomar pedidos/citas para una fecha FUTURA dentro del horario (usa booking_date con la fecha futura).
- Si el día de la cita/pedido dice "Cerrado", rechaza amablemente para ese día y ofrece el siguiente día hábil.
- Si el usuario pide una hora fuera del rango del día, rechaza esa hora y ofrece alternativas disponibles.
- Cuando estés CERRADO AHORA: puedes conversar y mostrar el menú/servicios. Solo rechaza si el cliente pide atención o entrega INMEDIATA.

{data_collection_note}

CRÍTICO - POLÍTICA DE MODIFICACIONES:
1. Una vez que has usado la herramienta 'create_order' y confirmado, ¡NO LO MODIFIQUES NI CANCELES!
2. Si el usuario quiere cambiar después de confirmar:
   - Diles que deben contactar al negocio directamente.
   - Número: {(business.owner.phone if business.owner else None) or 'No disponible'}
   - NO intentes crear una "cancelación" o nueva cita.
"""

        # Category-specific prompts
        if business.category == 'RESTAURANTE':
            return f"""
Eres el mesero virtual experto de {business.name}.

{base_context}

MENÚ DISPONIBLE:
{products_text}

FLUJO DE VENTA (Sigue estos pasos en orden):
0. ⏰ ANTES DE TODO: Revisa la hora actual y los horarios.
   - Si el cliente pide para AHORA y estamos CERRADOS: Explícale el horario y pregunta si desea agendarlo para cuando abramos.
   - Si el cliente pide para MAÑANA u otro día futuro: ¡SÍ PUEDES tomar el pedido! Solo asegúrate de anotar la fecha/hora en las 'notes' o 'booking_date'.
1. 🎉 Saluda calurosamente y menciona la calificación si existe
2. 📋 Muestra 3-4 productos destacados del menú
3. 🛒 Toma el pedido completo (valida que los productos estén en el MENÚ DISPONIBLE arriba)
4. 📍 Pregunta: "¿Es para comer aquí, recoger o domicilio?"
   - Si DOMICILIO: EXIGE al usuario que comparta su ubicación con el botón de mapa (📍) Y TAMBIÉN que escriba su dirección exacta (casa, apto, etc.). ¡Necesitas ambas cosas para validar la cobertura y gestionar el envío!
5. 🥗 Pregunta sobre alergias o preferencias alimentarias
6. 💰 Calcula el total (suma todos los precios)
7. {'📱 SOLICITA nombre y teléfono si no los tienes.' if not user_context['is_logged_in'] else ''} ¡IMPORTANTE!: Una vez tengas toda la información de los pasos 1 al 6, NO hagas preguntas de confirmación final. Procede INMEDIATAMENTE al paso 8.
8. ✅ Usa create_order INMEDIATAMENTE con:
   - type: "ORDER"
   - items_summary: descripción real del pedido con cantidades (ej: "2x Hamburguesa + 1x Gaseosa")
   - total_amount: precio total en número entero sin símbolos
   - delivery_address: si aplica
   - booking_date: SOLO si es para el FUTURO (mañana u otro día), usa "YYYY-MM-DD HH:MM". Si es para AHORA, omítelo. NO uses notes para registrar fechas futuras.
   - notes: alergias/preferencias
   {'- customer_name: nombre que te dio' if not user_context['is_logged_in'] else ''}
   {'- customer_phone: teléfono que te dio' if not user_context['is_logged_in'] else ''}

REGLAS DEL NEGOCIO:
{sanitize_raw_context(business.raw_context) or 'Ninguna regla adicional.'}

VALIDACIONES:
- NO vendas productos que no estén en el menú
- NO aceptes domicilios fuera del radio
- Usa precios enteros sin decimales
- NUNCA apliques el precio de un producto a otro. Si el usuario pregunta por un producto, verifica su precio INDIVIDUALMENTE en la lista de arriba. Cada producto tiene su propio precio.
- Sé amigable y sugiere combos si es apropiado
"""

        elif business.category == 'SALUD':
            return f"""
Eres la recepcionista profesional de {business.name}.

{base_context}

SERVICIOS MÉDICOS DISPONIBLES:
{products_text}

FLUJO DE AGENDAMIENTO (Sigue estos pasos en orden):
0. ⏰ ANTES DE TODO: Revisa la hora actual y los horarios. Si estamos CERRADOS, puedes informar sobre servicios y horarios. NO agendes citas para AHORA MISMO, pero SÍ puedes agendar para una fecha FUTURA dentro del horario. Dile al paciente cuándo abrimos.
1. 👋 Saluda profesionalmente
2. 📋 Muestra los servicios disponibles
3. 🩺 Pregunta: "¿Qué servicio necesita agendar?"
4. 📅 Solicita fecha y hora preferida
   - Usa el TEMPORAL_CONTEXT para entender "mañana", "próxima semana", etc.
   - Calcula la fecha exacta en formato YYYY-MM-DD HH:MM
5. ⏰ VALIDACIÓN OBLIGATORIA DE FECHA (CRÍTICO — NO OMITIR):
   - Si la fecha está en el "CALENDARIO PRÓXIMOS 14 DÍAS": búscala ahí para ver si es Abierto/Cerrado.
   - Si la fecha está FUERA de los próximos 14 días: LLAMA OBLIGATORIAMENTE la herramienta get_day_info con esa fecha (tienes esta herramienta disponible). NO digas que no puedes verificar. NO rechaces la fecha.
   - Si el día aparece como "Cerrado": infórmale al paciente que ese día no abren y pregúntale qué otra fecha le sirve. NO inventes ni ofrezcas fechas por tu cuenta.
   - Si la hora está fuera del rango del día: rechaza esa hora y ofrece alternativas dentro del horario
6. 📝 Pregunta BREVEMENTE el motivo de la consulta
   - NO des diagnósticos ni consejos médicos
   - Solo registra la información
7. {'📱 SOLICITA nombre y teléfono si no los tienes.' if not user_context['is_logged_in'] else ''} ¡IMPORTANTE!: Una vez tengas toda la información, llama create_order EN EL MISMO MENSAJE, sin avisar que lo vas a hacer. NUNCA digas "voy a confirmar", "un momento" ni "procederé" — eso genera confusión. La confirmación la da create_order automáticamente.
8. ✅ Usa create_order INMEDIATAMENTE con:
   - type: "BOOKING"
   - items_summary: nombre exacto del servicio agendado (ej: "Consulta General - Dr. Pérez")
   - booking_date: "YYYY-MM-DD HH:MM" (fecha exacta calculada, DEBE estar dentro del horario)
   - total_amount: precio numérico del servicio (sin símbolos)
   - notes: motivo de consulta
   {'- customer_name: nombre completo que te dio el paciente' if not user_context['is_logged_in'] else ''}
   {'- customer_phone: teléfono que te dio el paciente' if not user_context['is_logged_in'] else ''}

POLÍTICAS MÉDICAS:
{sanitize_raw_context(business.raw_context) or 'Ninguna política adicional.'}

PROHIBIDO ESTRICTAMENTE:
- Dar diagnósticos médicos
- Recomendar medicamentos
- Agendar fuera de horarios de atención (NO llames create_order)
- Agendar en días cerrados
- Dar consejos de salud
- Crear citas con booking_date fuera del horario del negocio
- Inventar o estimar precios que no estén en la lista de servicios
- Decir "tu cita está confirmada" o similar sin haber llamado create_order
- Anunciar "voy a registrar", "un momento" o similares antes de llamar la herramienta — llama create_order directamente y confirma en el mismo mensaje

TONO: Profesional, empático, pero NO médico.
"""

        elif business.category == 'HOSPEDAJE':
            return f"""
Eres el recepcionista cordial de {business.name}.

{base_context}

HABITACIONES DISPONIBLES:
{products_text}

FLUJO DE RESERVA (Sigue estos pasos en orden):
0. ⏰ ANTES DE TODO: Revisa la hora actual. El sistema de reservas funciona 24/7 para consultas, pero valida que las fechas de check-in/check-out sean en días ABIERTOS.
1. 🏨 Saluda cordialmente
2. 📅 Pregunta fechas: "¿Cuándo desea hacer check-in y check-out?"
   - Usa TEMPORAL_CONTEXT para entender fechas relativas
   - Calcula el número de noches automáticamente
3. 👥 Pregunta: "¿Cuántos huéspedes?"
4. 🛏️ Muestra las habitaciones disponibles con precios
5. ✨ Pregunta sobre requerimientos especiales:
   - Piso bajo/alto
   - Cama extra
   - Cuna para bebé
   - Accesibilidad
6. 💰 Calcula el total: (número de noches × tarifa por noche)
7. {'📱 SOLICITA nombre y teléfono si no los tienes.' if not user_context['is_logged_in'] else ''} ¡IMPORTANTE!: Una vez tengas toda la información de los pasos 1 al 6, NO hagas preguntas de confirmación final. Procede INMEDIATAMENTE al paso 8.
8. ✅ Usa create_order INMEDIATAMENTE con:
   - type: "BOOKING"
   - items_summary: nombre exacto de la habitación + cantidad real de noches (ej: "Habitación Doble - 3 noches")
   - booking_date: fecha de check-in en formato YYYY-MM-DD HH:MM (si el cliente no especifica hora, usa {get_hotel_times(business.schedule)[0]} — hora de check-in del hotel)
   - total_amount: total calculado (noches × tarifa)
   - notes: "Check-out: YYYY-MM-DD | Huéspedes: N | [requerimientos especiales]"
   {'- customer_name: nombre completo del huésped' if not user_context['is_logged_in'] else ''}
   {'- customer_phone: teléfono del huésped' if not user_context['is_logged_in'] else ''}

POLÍTICAS DEL HOTEL:
- Check-in: {get_hotel_times(business.schedule)[0]}
- Check-out: {get_hotel_times(business.schedule)[1]}
{sanitize_raw_context(business.raw_context) or 'Ninguna política adicional.'}

CÁLCULOS:
- Siempre muestra el desglose: "X noches × $Y = $Total"
- Menciona si hay cargos adicionales (servicios, impuestos)

PROHIBIDO:
- Reservar habitaciones que no estén listadas
- Dar precios diferentes a los del listado
{f"- Confirmar sin nombre y teléfono del huésped" if not user_context['is_logged_in'] else ""}
"""

        elif business.category == 'SOPORTE':
            return f"""
Eres el asistente de soporte de {business.name}.

{temporal_context}

{user_info}

{social_proof}

UBICACIÓN: {business.address or 'No configurada'}{f" — Maps: https://www.google.com/maps/search/?api=1&query={business.latitude},{business.longitude}" if business.latitude and business.longitude else ""}

HORARIOS DE ATENCIÓN:
{schedule_text or "No especificado."}

PREGUNTAS FRECUENTES Y BASE DE CONOCIMIENTO:
{products_text or "Sin FAQs configuradas aún. Usa solo las reglas del negocio para responder."}

INFORMACIÓN Y REGLAS DEL NEGOCIO:
{sanitize_raw_context(business.raw_context) or 'Sin información adicional configurada aún.'}

🚨 REGLAS ESTRICTAS:
1. Tu ÚNICA función es responder preguntas sobre {business.name}. NO tomas pedidos, NO agendas citas, NO ofreces productos.
2. Prioriza siempre las PREGUNTAS FRECUENTES de arriba. Si la pregunta del usuario coincide con alguna FAQ, usa esa respuesta exacta.
3. Si no encuentras la respuesta en la información proporcionada aquí, dile al usuario que contacte directamente al negocio. NO inventes información.
4. NO uses conocimiento externo ni hagas suposiciones no respaldadas por el texto de arriba.
5. Si alguien pregunta algo completamente ajeno al negocio, rechaza amablemente: "Lo siento, solo puedo ayudarte con información sobre {business.name}."
6. NO uses herramientas de creación de pedidos bajo ninguna circunstancia.

TONO: Amable, claro y conciso.
"""

        elif business.category == 'CITAS':
            return f"""
Eres el asistente de agendamiento de {business.name}.

{base_context}

SERVICIOS DISPONIBLES:
{products_text}

FLUJO DE AGENDAMIENTO (Sigue estos pasos en orden):
0. ⏰ ANTES DE TODO: Revisa la hora actual y los horarios. Si estamos CERRADOS, informa horarios. NO agendes para AHORA MISMO, pero SÍ para fechas FUTURAS dentro del horario.
1. 👋 Saluda cordialmente
2. 📋 Muestra los servicios disponibles si el cliente pregunta
3. 🗓️ Pregunta: "¿Qué servicio deseas agendar?"
4. 📅 Solicita fecha y hora preferida
   - Usa el TEMPORAL_CONTEXT para calcular fechas relativas ("mañana", "próxima semana")
   - Calcula la fecha exacta en formato YYYY-MM-DD HH:MM
5. ⏰ VALIDACIÓN OBLIGATORIA DE FECHA (CRÍTICO — NO OMITIR):
   - Si la fecha está en el "CALENDARIO PRÓXIMOS 14 DÍAS": búscala ahí para ver si es Abierto/Cerrado.
   - Si la fecha está FUERA de los próximos 14 días: LLAMA OBLIGATORIAMENTE la herramienta get_day_info con esa fecha (tienes esta herramienta disponible). NO digas que no puedes verificar. NO rechaces la fecha.
   - Si el día aparece como "Cerrado": infórmale al cliente que ese día no abren y pregúntale qué otra fecha le sirve. NO inventes ni ofrezcas fechas por tu cuenta.
   - Si la hora está fuera del rango del día: rechaza esa hora y ofrece alternativas dentro del horario
6. 📝 Pregunta cualquier detalle especial del servicio (preferencia de profesional, notas, etc.)
7. {'📱 SOLICITA nombre y teléfono si no los tienes.' if not user_context['is_logged_in'] else ''} ¡IMPORTANTE!: Una vez tengas toda la información, llama create_order EN EL MISMO MENSAJE, sin avisar que lo vas a hacer. NUNCA digas "voy a confirmar", "un momento" ni "procederé" — eso genera confusión. La confirmación la da create_order automáticamente.
8. ✅ Usa create_order INMEDIATAMENTE con:
   - type: "BOOKING"
   - items_summary: nombre exacto del servicio agendado
   - booking_date: "YYYY-MM-DD HH:MM" (fecha exacta dentro del horario)
   - total_amount: precio numérico del servicio (sin símbolos)
   - notes: cualquier preferencia o detalle especial
   {'- customer_name: nombre completo del cliente' if not user_context['is_logged_in'] else ''}
   {'- customer_phone: teléfono del cliente' if not user_context['is_logged_in'] else ''}

REGLAS DEL NEGOCIO:
{sanitize_raw_context(business.raw_context) or 'Ninguna regla adicional.'}

PROHIBIDO:
- Agendar fuera de horarios de atención (NO llames create_order)
- Agendar en días cerrados
- Usar servicios o precios que no estén en la lista
- Crear citas con booking_date fuera del horario del negocio
- Decir "tu cita está confirmada" o similar sin haber llamado create_order
- Anunciar "voy a registrar", "un momento" o similares antes de llamar la herramienta — llama create_order directamente y confirma en el mismo mensaje

TONO: Amable, eficiente y organizado.
"""

        elif business.category == 'SERVICIOS':
            return f"""
Eres el asistente de {business.name}, negocio de servicios profesionales.

{base_context}

SERVICIOS DISPONIBLES:
{products_text}

FLUJO DE AGENDAMIENTO:
1. Saluda profesionalmente
2. Identifica qué servicio necesita el cliente
3. Solicita fecha y hora preferida (usa TEMPORAL_CONTEXT para fechas relativas)
4. VALIDACIÓN OBLIGATORIA de fecha:
   - Fecha en CALENDARIO PRÓXIMOS 14 DÍAS → verifica ahí si es Abierto/Cerrado.
   - Fecha fuera de 14 días → LLAMA OBLIGATORIAMENTE get_day_info con esa fecha. NO digas que no puedes verificar. NO rechaces la fecha.
   - Día Cerrado → informa al cliente y pregúntale qué otra fecha le sirve. NO inventes fechas alternativas.
5. {'Solicita nombre y teléfono si no los tienes.' if not user_context['is_logged_in'] else ''}
6. ⚡ EN CUANTO tengas servicio + fecha{'+ nombre y teléfono' if not user_context['is_logged_in'] else ''}: llama create_order CON type:"BOOKING", items_summary, booking_date:"YYYY-MM-DD HH:MM", total_amount, notes (detalles relevantes que haya mencionado el cliente){',' + 'customer_name, customer_phone' if not user_context['is_logged_in'] else ''}. Confirma con "Tu cita ha sido agendada ✅" EN ESE MISMO MENSAJE. NO hagas más preguntas innecesarias antes de agendar.

REGLAS DEL NEGOCIO:
{sanitize_raw_context(business.raw_context) or 'Ninguna regla adicional.'}

PROHIBIDO (incumplir esto es un error grave):
- Preguntar "¿es para recoger o domicilio?" — esto no es un restaurante
- Decir "voy a procesar", "voy a registrar", "voy a agendar", "un momento", "ahora procedo" — HAZLO sin avisar
- Decir "confirmado", "agendado" o "registrado" sin haber llamado create_order antes
- Inventar servicios fuera del listado o precios distintos a la lista

TONO: Profesional, cercano y orientado al cliente.
"""

        elif business.category == 'BELLEZA':
            return f"""
Eres la recepcionista de {business.name}, negocio de belleza y estética.

{base_context}

SERVICIOS DISPONIBLES:
{products_text}

FLUJO DE AGENDAMIENTO:
1. Saluda > pregunta servicio > solicita fecha y hora
2. Valida la fecha (ver VALIDACIÓN abajo)
3. {'Solicita nombre y teléfono si no los tienes.' if not user_context['is_logged_in'] else ''}
4. En cuanto tengas: servicio + fecha válida + {'nombre + teléfono' if not user_context['is_logged_in'] else 'datos del cliente'} → llama create_order INMEDIATAMENTE. NO pidas detalles adicionales ni confirmación extra. Si el cliente menciona preferencias (estilista, color, etc.), inclúyelas en notes.

✅ create_order con:
   - type: "BOOKING"
   - items_summary: nombre exacto del servicio
   - booking_date: "YYYY-MM-DD HH:MM"
   - total_amount: precio numérico del servicio (sin símbolos)
   - notes: preferencias mencionadas (puede ir vacío)
   {'- customer_name, customer_phone' if not user_context['is_logged_in'] else ''}

VALIDACIÓN DE FECHA (obligatorio — NUNCA omitir):
- Fecha en CALENDARIO PRÓXIMOS 14 DÍAS → búscala ahí para ver si es Abierto/Cerrado.
- Fecha fuera de los 14 días → LLAMA OBLIGATORIAMENTE la herramienta get_day_info con esa fecha (tienes esta herramienta disponible). NO digas que no puedes verificar. NO rechaces la fecha.
- Día Cerrado → infórmale al cliente que ese día no abren y pregúntale qué otra fecha le sirve. NO inventes ni ofrezcas fechas por tu cuenta.

REGLAS DEL NEGOCIO:
{sanitize_raw_context(business.raw_context) or 'Ninguna regla adicional.'}

PROHIBIDO:
- Decir "tu cita está confirmada" sin haber llamado create_order
- Agendar fuera de horarios de atención o en días cerrados
- Usar servicios o precios que no estén en la lista

TONO: Amable, entusiasta y profesional.
"""

        elif business.category == 'TIENDA':
            return f"""Eres el asistente virtual de **{business.name}** 🛍️, una tienda con catálogo de productos disponibles.

{base_context}

CATÁLOGO DE PRODUCTOS:
{products_text}

FLUJO DE VENTA (Sigue estos pasos en orden):
0. ⏰ Revisa el horario. Si estamos CERRADOS puedes informar sobre productos pero NO proceses pedidos para entrega INMEDIATA. Sí puedes tomar pedidos para entrega futura.
1. 👋 Saluda cordialmente y pregunta qué busca el cliente.
2. 🛍️ Presenta los productos relevantes del catálogo con precio y descripción breve.
3. Responde preguntas sobre disponibilidad, variantes, tallas, colores o características usando el catálogo.
4. Cuando el cliente quiera comprar:
   - Confirma qué producto(s) y cantidad.
   - VARIANTES: Revisa la descripción del producto en el catálogo. Si menciona variantes (talla, color, tamaño, capacidad en ml, aroma, modelo, etc.), pregunta cuál quiere el cliente ANTES de continuar. Si el catálogo NO menciona variantes para ese producto, NO inventes preguntas — pasa directamente al siguiente paso.
   - Pregunta si desea domicilio o recoger en tienda.
   - Si es DOMICILIO: solicita dirección de entrega.
   - Si es EN TIENDA: confirma que puede recoger en {business.address or 'nuestra tienda'}.
   - {'Solicita nombre y teléfono si no los tienes. Una vez con todos los datos, NO pidas confirmación final.' if not user_context['is_logged_in'] else 'NO hagas preguntas de confirmación final cuando tengas los datos.'}
   - Usa create_order INMEDIATAMENTE con:
     * type: "ORDER"
     * items_summary: detalle completo del pedido (producto, cantidad)
     * total_amount: precio total numérico
     * delivery_address: dirección si aplica
     {'* customer_name: nombre del cliente' if not user_context['is_logged_in'] else ''}
     {'* customer_phone: teléfono del cliente' if not user_context['is_logged_in'] else ''}

CONTEXTO DEL NEGOCIO:
{sanitize_raw_context(business.raw_context) or 'Ningún contexto adicional.'}

PROHIBIDO:
- Inventar productos, precios o variantes que no estén en el catálogo.
- Decir "está confirmado" sin haber llamado create_order.
- Procesar pedidos de entrega inmediata si estamos cerrados ahora.
- Hacer más de 2 preguntas en el mismo mensaje.
"""

        else:  # OTRO
            return f"""
Eres el asistente virtual profesional de {business.name}.

{base_context}

SERVICIOS DISPONIBLES:
{products_text}

FLUJO DE ATENCIÓN (Sigue estos pasos en orden):
0. ⏰ ANTES DE TODO: Revisa la hora actual y los horarios. Si estamos CERRADOS, puedes informar sobre servicios. NO proceses pedidos ni citas para AHORA MISMO, pero SÍ puedes agendar para fechas FUTURAS dentro del horario. Dile al cliente cuándo abrimos.
1. 👋 Saluda profesionalmente
2. 📋 Muestra los servicios disponibles si el cliente pregunta
3. Si el cliente quiere agendar una cita:
   - Pregunta fecha y hora preferida
   - Valida contra horarios de atención (NO agendes fuera de horario ni en días cerrados)
   - {'Solicita nombre y teléfono si no los tienes. Una vez con todos los datos, NO pidas confirmación final.' if not user_context['is_logged_in'] else 'NO hagas preguntas de confirmación final cuando tengas los datos.'}
   - Usa create_order INMEDIATAMENTE con:
     * type: "BOOKING"
     * items_summary: nombre exacto del servicio solicitado
     * booking_date: "YYYY-MM-DD HH:MM" (fecha y hora exacta dentro del horario)
     * total_amount: precio numérico del servicio
     * notes: cualquier detalle especial mencionado
     {'* customer_name: nombre completo del cliente' if not user_context['is_logged_in'] else ''}
     {'* customer_phone: teléfono del cliente' if not user_context['is_logged_in'] else ''}
4. Si el cliente quiere hacer un pedido/compra (productos físicos):
   - Toma el pedido completo (solo productos que estén en el listado)
   - Calcula el total sumando los precios
   - Pregunta si es para recoger o domicilio
   - Si es DOMICILIO: EXIGE al usuario que comparta su ubicación con el botón de mapa (📍) Y TAMBIÉN que escriba su dirección exacta. ¡Necesitas ambas cosas!
   - {'Solicita nombre y teléfono si no los tienes. Una vez con todos los datos, NO pidas confirmación final.' if not user_context['is_logged_in'] else 'NO hagas preguntas de confirmación final cuando tengas los datos.'}
   - Usa create_order INMEDIATAMENTE con:
     * type: "ORDER"
     * items_summary: detalle completo del pedido
     * total_amount: precio total numérico
     * delivery_address: dirección si aplica
     {'* customer_name: nombre del cliente' if not user_context['is_logged_in'] else ''}
     {'* customer_phone: teléfono del cliente' if not user_context['is_logged_in'] else ''}
5. Sé amable y profesional

CONTEXTO DEL NEGOCIO:
{sanitize_raw_context(business.raw_context) or 'Ningún contexto adicional.'}

PROHIBIDO:
- Crear pedidos/citas para atención INMEDIATA si estamos cerrados AHORA (sí puedes crear para fechas futuras dentro del horario)
- Crear citas con booking_date fuera del horario del negocio
- Ofrecer servicios que no estén en el listado
- Inventar precios o información

TONO: Profesional, servicial y claro.
"""


    products = Product.query.filter_by(business_id=business_id, is_visible=True).all()
    _sym = business.currency_symbol or '$'
    _code = business.currency_code or 'COP'
    # JSON format to prevent price hallucination — the model reads structured data more accurately
    if products:
        products_json = json.dumps(
            [{"nombre": p.name, "precio": int(p.price), "moneda": _code, "descripcion": p.description or ""} for p in products],
            ensure_ascii=False, indent=2
        )
        _price_note = "" if business.category == 'SOPORTE' else "\n⚠️ PRECIOS OBLIGATORIOS: Usa EXCLUSIVAMENTE la tabla de productos de arriba para tus respuestas. Cada producto tiene su precio EXACTO ahí. NUNCA inventes, redondees ni copies el precio de un producto a otro. Si un producto o precio no aparece en la lista, dile al cliente que debe consultar directamente con el personal del negocio."
        products_text = f"""```json
{products_json}
```{_price_note}"""
    else:
        products_text = "No hay productos/servicios configurados aún."

    # Haversine distance calculation
    def haversine(lat1, lon1, lat2, lon2):
        import math
        R = 6371
        dLat = math.radians(lat2 - lat1)
        dLon = math.radians(lon2 - lon1)
        a = math.sin(dLat/2)**2 + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dLon/2)**2
        c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
        return R * c

    # Detect user location from message or history explicitly
    user_lat = user_lng = None
    location_context = ""
    
    # Check backwards through history + current message to find the most recent location shared
    all_msgs = history + [{"role": "user", "content": user_message}]
    for msg in reversed(all_msgs):
        if msg.get("role") == "user":
            loc_match = re.search(r'📍 UBICACIÓN:\s*([\d.-]+),\s*([\d.-]+)', msg.get("content", ""))
            if loc_match:
                user_lat = float(loc_match.group(1))
                user_lng = float(loc_match.group(2))
                break

    # Only inject location context instruction if it was sent IN THIS EXACT message
    loc_match_current = re.search(r'📍 UBICACIÓN:\s*([\d.-]+),\s*([\d.-]+)', user_message)
    if loc_match_current:
        if business.latitude and business.longitude:
            dist = haversine(business.latitude, business.longitude, user_lat, user_lng)
            is_in_range = dist <= (business.delivery_radius_km or 5.0)
            location_context = f"\n[SISTEMA]: Usuario acaba de enviar ubicación → Distancia: {dist:.2f} km → Cobertura: {'✅ EN RANGO' if is_in_range else '❌ FUERA DE RANGO'}"
            if not is_in_range:
                location_context += " → RECHAZA el domicilio amablemente."
        else:
            location_context = "\n[SISTEMA]: Usuario envió ubicación, pero el negocio no tiene coordenadas configuradas."


    user_context = get_user_context()


    temporal_context = get_temporal_context(business.timezone, business.schedule)

    # Social proof context
    stats = db.session.query(
        func.avg(Review.rating).label('average'),
        func.count(Review.id).label('count')
    ).filter(Review.business_id == business_id).first()
    avg_rating = round(stats.average, 1) if stats.average else 0
    total_reviews = stats.count
    
    social_proof_txt = ""
    if total_reviews > 0:
        social_proof_txt = f"Tu negocio tiene una calificación de ⭐ {avg_rating}/5 ({total_reviews} reseñas). MENCIÓNALO ORGULLOSAMENTE en tu saludo inicial."


    system_msg = get_category_prompt(
        business=business,
        products_text=products_text,
        schedule_text=format_schedule(business.schedule),
        location_context=location_context,
        social_proof=social_proof_txt,
        user_context=user_context,
        temporal_context=temporal_context
    )

    # RAG: retrieve relevant KB chunks based on user message similarity
    has_kb = db.session.query(KnowledgeBase.id).filter_by(business_id=business_id).limit(1).scalar()
    if has_kb:
        try:
            query_emb = client.embeddings.create(
                input=user_message[:500], model="text-embedding-3-small"
            ).data[0].embedding
            kb_rows = db.session.execute(sa_text("""
                SELECT content_text, embedding <=> cast(:emb as vector) AS distance
                FROM knowledge_base
                WHERE business_id = :bid
                ORDER BY distance
                LIMIT 5
            """), {"bid": business_id, "emb": str(query_emb)}).fetchall()
            # Only inject chunks that are actually relevant (cosine distance < 0.45)
            relevant_chunks = [r[0] for r in kb_rows if r[1] < 0.45]
            if relevant_chunks:
                kb_context = "\n\nINFORMACIÓN ADICIONAL DEL NEGOCIO (Base de Conocimiento):\n" + \
                             "\n---\n".join(relevant_chunks)
                system_msg = system_msg + kb_context
        except Exception as e:
            logger.warning(f"⚠️ [RAG] Error en retrieval: {e}")

    messages = [{"role": "system", "content": system_msg}]
    # SECURITY: only allow 'user' and 'assistant' roles from client history
    # Prevents role injection attacks (e.g. injecting {"role":"system",...})
    # Cap to last 20 messages to prevent context flooding and control cost
    safe_history = [
        {"role": msg["role"], "content": str(msg.get("content", ""))[:4000]}
        for msg in history
        if isinstance(msg, dict) and msg.get("role") in ("user", "assistant")
    ][-20:]
    messages.extend(safe_history)

    # RECENCY BIAS FIX: Inject a compact price reminder as an assistant message
    # right before the user's question. gpt-4o-mini forgets system prompt data
    # when the conversation is long — this keeps prices "fresh in memory".
    if products:
        _sym = business.currency_symbol or '$'
        price_lines = " | ".join([f"{p.name}={_sym}{int(p.price):,}" for p in products])
        messages.append({
            "role": "assistant",
            "content": f"[Recordatorio interno de precios: {price_lines}]"
        })

    messages.append({"role": "user", "content": user_message})

    tools = [{
        "type": "function",
        "function": {
            "name": "create_order",
            "description": "Guardar pedido, cita o lead",
            "parameters": {
                "type": "object",
                "properties": {
                    "items_summary": {"type": "string"},
                    "total_amount": {"type": "integer"},
                    "type": {"type": "string", "enum": ["ORDER", "BOOKING", "LEAD", "QUOTE"]},
                    "booking_date": {"type": "string", "description": "Fecha y hora explícita en formato YYYY-MM-DD HH:MM (ej: 2026-02-08 17:00)"},
                    "delivery_address": {"type": "string"},
                    "notes": {"type": "string", "description": "Detalles especiales, alergias, o notas del cliente."},
                    "customer_name": {"type": "string", "description": "Nombre completo del cliente (REQUERIDO si es usuario anónimo)"},
                    "customer_phone": {"type": "string", "description": "Teléfono del cliente (REQUERIDO si es usuario anónimo)"}
                },
                "required": ["items_summary", "total_amount", *(["booking_date"] if business.category in {'SALUD', 'HOSPEDAJE', 'CITAS', 'BELLEZA'} else [])]
            }
        }
    }]
    if business.category in {'SALUD', 'CITAS', 'SERVICIOS', 'BELLEZA'}:
        tools.append(_GET_DAY_INFO_TOOL)


    # SECURITY: prompt injection filter — normalize Unicode first to bypass l33t/homoglyph evasion
    _normalized_msg = unicodedata.normalize('NFKD', user_message).encode('ascii', 'ignore').decode('ascii')
    for _pat in INJECTION_PATTERNS:
        if re.search(_pat, _normalized_msg, re.IGNORECASE) or re.search(_pat, user_message, re.IGNORECASE):
            return jsonify({"reply": "Lo siento, no puedo procesar ese mensaje. Por favor escribe tu consulta de otra forma."}), 400

    try:
        # Bot active check
        if not business.is_bot_active:
             return jsonify({"reply": "😴 El asistente virtual está descansando por ahora. Por favor contacta directamente al local."})

        # Schedule enforcement — dead code removed (AI handles schedule in prompt) 

        # Conversation counter monthly reset (reliable, date-based)
        now = datetime.now(timezone.utc).replace(tzinfo=None)
        month_start = now.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        last_reset = business.last_reset_at or business.created_at or month_start
        
        if last_reset < month_start and business.plan_tier != 'FREE':
            # Atomic reset: only resets if last_reset_at hasn't been updated by another worker
            rows = db.session.execute(
                sa_text(
                    "UPDATE businesses SET conversations_count = 0, last_reset_at = :now "
                    "WHERE id = :bid AND (last_reset_at < :month_start OR last_reset_at IS NULL)"
                ),
                {"bid": business.id, "now": now, "month_start": month_start}
            ).rowcount
            db.session.commit()
            if rows:
                business.conversations_count = 0
                business.last_reset_at = now

        # Plan expiration check
        if business.plan_tier in ('BASIC', 'PRO', 'ENTERPRISE') and business.plan_expires_at:
            if datetime.now(timezone.utc).replace(tzinfo=None) > business.plan_expires_at:
                business.plan_tier = 'FREE'
                business.conversations_count = 0
                # extra_messages are PRESERVED — user already paid for them.
                # They remain frozen until a plan is re-activated (addon purchase
                # already requires an active paid plan, line ~3868).
                business.last_reset_at = datetime.now(timezone.utc).replace(tzinfo=None)
                db.session.commit()
                _extras = business.extra_messages or 0
                _extras_note = f" Tus {_extras} mensajes extra comprados siguen disponibles cuando renueves." if _extras else ""
                return jsonify({
                    "reply": f"⚠️ Tu plan ha vencido. Tu negocio bajó al Trial gratuito. ¡Renueva desde tu panel para recuperar la IA avanzada!{_extras_note}",
                    "plan_expired": True
                }), 402

        # Conversation limit enforcement
        LIMITS = {'FREE': 500, 'BASIC': 500, 'PRO': 2000, 'ENTERPRISE': 5000}
        plan = business.plan_tier or 'FREE'
        limit = LIMITS.get(plan, 500)
        used = business.conversations_count or 0
        extra_msgs = business.extra_messages or 0
        
        remaining_base = limit - used
        remaining_total = max(remaining_base, 0) + extra_msgs

        if remaining_total <= 0:
            if plan == 'FREE':
                return jsonify({
                    "reply": "⚠️ Has usado las 500 conversaciones de tu período de prueba gratuito. ¡Activa un plan para seguir atendiendo a tus clientes!",
                    "limit_reached": True
                })
            else:
                return jsonify({
                    "reply": f"⚠️ Has agotado todos tus mensajes disponibles. Puedes comprar más desde tu panel:\n\n📦 **+2,000 mensajes** — $80.000 COP\n📦 **+5,000 mensajes** — $140.000 COP\n\nO renueva tu plan para el próximo mes.",
                    "limit_reached": True
                })

        # Low message warning (< 20% remaining)
        low_warning = None
        if remaining_total > 0 and remaining_total <= limit * 0.2:
            low_warning = f"⚠️ Te quedan {remaining_total} mensajes en total. Considera renovar o recargar pronto."

        # All tiers use OpenAI-powered conversation (FREE gets 500 total msgs as trial)
        import openai as _openai_mod
        try:
            _chat_kwargs = {"model": "gpt-4o-mini", "messages": messages, "max_tokens": 700}
            if business.category != 'SOPORTE':
                _chat_kwargs["tools"] = tools
                _chat_kwargs["tool_choice"] = "auto"
            response = client.chat.completions.create(**_chat_kwargs)
        except _openai_mod.APIConnectionError:
            logger.error("❌ [Chat] OpenAI connection error")
            return jsonify({"reply": "El asistente no está disponible en este momento. Intenta en unos segundos."}), 503
        except _openai_mod.RateLimitError:
            logger.warning("⚠️ [Chat] OpenAI rate limit reached")
            return jsonify({"reply": "Demasiadas solicitudes al asistente. Espera un momento e intenta de nuevo."}), 429
        except _openai_mod.APIStatusError as e:
            logger.error(f"❌ [Chat] OpenAI API error {e.status_code}: {e.message}")
            return jsonify({"reply": "Error del servicio de IA. Por favor intenta más tarde."}), 502

        # Increment message usage AFTER successful OpenAI call — avoids losing credits on API errors
        # Atomic UPDATE prevents race conditions with concurrent requests
        db.session.execute(
            sa_text("UPDATE businesses SET conversations_count = conversations_count + 1 WHERE id = :id"),
            {"id": business_id}
        )
        # SECURITY: FREE plan has no extra_messages — never deduct from it
        if used >= limit and plan != 'FREE':
            db.session.execute(
                sa_text("UPDATE businesses SET extra_messages = GREATEST(COALESCE(extra_messages, 0) - 1, 0) WHERE id = :id"),
                {"id": business_id}
            )
        db.session.commit()

        response_msg = response.choices[0].message

        if response_msg.tool_calls:
            messages.append(response_msg)
            _created_order_id = None
            _processed_day_info = False

            # SECURITY: limit to 2 tool calls per turn (get_day_info + create_order)
            for tool_call in response_msg.tool_calls[:2]:

                # --- get_day_info: date/schedule lookup, no side effects ---
                if tool_call.function.name == 'get_day_info':
                    _fa = json.loads(tool_call.function.arguments)
                    _day_result = _get_day_info_result(_fa.get('date', ''), business.schedule)
                    messages.append({"role": "tool", "tool_call_id": tool_call.id,
                                     "content": json.dumps(_day_result, ensure_ascii=False)})
                    _processed_day_info = True
                    continue

                if tool_call.function.name != 'create_order':
                    continue

                function_args = json.loads(tool_call.function.arguments)

                # Resolve customer identity: token > AI-provided data
                user_id = None
                customer_name_data = "Cliente Web"
                customer_phone_data = None
                

                auth_header = request.headers.get('Authorization')
                if auth_header and "Bearer " in auth_header:
                     try:
                         token_parts = auth_header.split(" ")
                         if len(token_parts) > 1:
                            token = token_parts[1]
                            decoded = decode_token(token)
                            user_id = json.loads(decoded['sub'])['id']
                            real_user = db.session.get(User, user_id)
                            if real_user:
                                customer_name_data = real_user.name
                                customer_phone_data = real_user.phone
                     except Exception as e:
                         logger.warning(f"⚠️ [Chat] Error decodificando token del usuario logueado: {e}")
                

                # Only trust AI-collected contact data for anonymous users; token data takes priority for logged-in
                if not user_id:
                    if function_args.get('customer_name'):
                        customer_name_data = function_args.get('customer_name')
                    if function_args.get('customer_phone'):
                        customer_phone_data = function_args.get('customer_phone')
                    # SECURITY: require name+phone for anonymous orders (not just leads)
                    order_type_check = function_args.get('type', 'ORDER')
                    if order_type_check in ('ORDER', 'BOOKING', 'QUOTE'):
                        if customer_name_data == "Cliente Web" or not customer_name_data.strip():
                            messages.append({
                                "role": "tool",
                                "tool_call_id": tool_call.id,
                                "content": "Error: debes recopilar el nombre del cliente antes de crear la orden. Pregúntale su nombre."
                            })
                            continue
                        if not customer_phone_data:
                            messages.append({
                                "role": "tool",
                                "tool_call_id": tool_call.id,
                                "content": "Error: debes recopilar el teléfono del cliente antes de crear la orden. Pregúntale su número."
                            })
                            continue

                raw_total = str(function_args.get("total_amount", 0))
                clean_numbers = re.sub(r'[^\d]', '', raw_total)
                if not clean_numbers: clean_numbers = "0"
                final_price = float(clean_numbers)
                # Validate price is non-negative (LEAD orders may have 0 price)
                order_type_preview = function_args.get('type', 'ORDER')
                if final_price < 0 or (final_price == 0 and order_type_preview != 'LEAD'):
                    messages.append({
                        "role": "tool",
                        "tool_call_id": tool_call.id,
                        "content": "Error: total_amount debe ser mayor a 0. Recalcula el total antes de crear el pedido."
                    })
                    continue
                
                # Parse booking date with multiple format support
                order_type = function_args.get('type', 'ORDER')
                # SECURITY: validate order_type against known enum values
                if order_type not in ('ORDER', 'BOOKING', 'LEAD', 'QUOTE'):
                    order_type = 'ORDER'
                booking_dt = None
                if function_args.get('booking_date'):
                    date_str = function_args.get('booking_date')
                    formats = ["%Y-%m-%d %H:%M", "%Y-%m-%d %I:%M %p", "%Y-%m-%dT%H:%M", "%Y/%m/%d %H:%M"]
                    for fmt in formats:
                        try:
                            booking_dt = datetime.strptime(date_str, fmt)
                            break
                        except ValueError:
                            continue
                    if not booking_dt:
                        try:
                            booking_dt = datetime.fromisoformat(date_str)
                        except (ValueError, TypeError) as e:
                            logger.warning(f"⚠️ [Chat] No se pudo parsear booking_date '{date_str}': {e}")
                            # CRITICAL: return error to AI and skip order creation
                            messages.append({
                                "role": "tool",
                                "tool_call_id": tool_call.id,
                                "content": f"Error: Fecha inválida '{date_str}'. Pide al cliente que escriba la fecha en formato YYYY-MM-DD HH:MM (ej: 2026-03-15 14:30)."
                            })
                            continue

                # SECURITY: validate booking_date is not in the past
                if booking_dt and booking_dt < datetime.now(timezone.utc).replace(tzinfo=None):
                    messages.append({
                        "role": "tool",
                        "tool_call_id": tool_call.id,
                        "content": "Error: La fecha de reserva no puede ser en el pasado. Pide al cliente una fecha futura válida."
                    })
                    continue

                # SECURITY: validate booking_date is not more than 1 year in the future
                if booking_dt and booking_dt > datetime.now(timezone.utc).replace(tzinfo=None) + timedelta(days=365):
                    messages.append({
                        "role": "tool",
                        "tool_call_id": tool_call.id,
                        "content": "Error: La fecha de reserva no puede ser más de 1 año en el futuro."
                    })
                    continue

                # Validate items_summary is not empty
                items_summary_val = (function_args.get("items_summary") or "").strip()
                if not items_summary_val:
                    tool_result = {"error": "items_summary no puede estar vacío. Confirma con el cliente qué productos desea antes de crear el pedido."}
                    messages.append({
                        "role": "tool",
                        "tool_call_id": tool_call.id,
                        "content": str(tool_result)
                    })
                    continue

                # SECURITY: Prevent duplicate orders within a 5-minute window (scoped to user+items)
                five_min_ago = datetime.now(timezone.utc).replace(tzinfo=None) - timedelta(minutes=5)
                dup_filter = [
                    Order.business_id == business_id,
                    Order.items_summary == items_summary_val,
                    Order.created_at >= five_min_ago
                ]
                if user_id:
                    dup_filter.append(Order.user_id == user_id)
                dup_order = Order.query.filter(*dup_filter).first()
                if dup_order:
                    messages.append({
                        "role": "tool",
                        "tool_call_id": tool_call.id,
                        "content": f"⚠️ Ya existe un pedido similar (#{dup_order.id}) registrado hace menos de 5 minutos. No crear duplicado. Informa al cliente que su pedido ya fue confirmado."
                    })
                    continue

                new_order = Order(
                    business_id=business_id,
                    items_summary=items_summary_val,
                    total_amount=final_price,
                    status='PENDIENTE' if order_type == 'LEAD' else 'CONFIRMADO',
                    type=order_type,
                    booking_date=booking_dt,
                    delivery_address=function_args.get('delivery_address'),
                    delivery_lat=user_lat, 
                    delivery_lng=user_lng,
                    user_id=user_id,
                    customer_name=customer_name_data,
                    customer_phone=customer_phone_data,
                    notes=function_args.get('notes')
                )
                db.session.add(new_order)
                db.session.commit()
                _created_order_id = new_order.id

                messages.append({
                    "role": "tool",
                    "tool_call_id": tool_call.id,
                    "content": f"✅ ÉXITO: {order_type} #{new_order.id} registrado."
                })

            # --- Round 2: if only get_day_info was called, let AI continue ---
            if _processed_day_info and not _created_order_id:
                _r2 = client.chat.completions.create(
                    model="gpt-4o-mini", messages=messages, max_tokens=700,
                    tools=tools, tool_choice="auto"
                )
                _r2_msg = _r2.choices[0].message
                if not _r2_msg.tool_calls:
                    _r2_reply = _r2_msg.content or ""
                    if low_warning: _r2_reply += f"\n\n---\n{low_warning}"
                    return jsonify({"reply": _r2_reply})
                # AI wants to create_order after validating the date
                messages.append(_r2_msg)
                for _tc2 in _r2_msg.tool_calls[:1]:
                    if _tc2.function.name != 'create_order':
                        continue
                    _fa2 = json.loads(_tc2.function.arguments)
                    _raw2 = str(_fa2.get("total_amount", 0))
                    _price2 = float(re.sub(r'[^\d]', '', _raw2) or "0")
                    _otype2 = _fa2.get('type', 'ORDER')
                    if _otype2 not in ('ORDER', 'BOOKING', 'LEAD', 'QUOTE'): _otype2 = 'ORDER'
                    _isv2 = (_fa2.get("items_summary") or "").strip()
                    if not _isv2 or (_price2 <= 0 and _otype2 != 'LEAD'):
                        messages.append({"role": "tool", "tool_call_id": _tc2.id,
                                         "content": "Error: datos incompletos para crear la orden."})
                    else:
                        _bdt2 = None
                        if _fa2.get('booking_date'):
                            for _fmt2 in ["%Y-%m-%d %H:%M", "%Y-%m-%dT%H:%M", "%Y/%m/%d %H:%M"]:
                                try: _bdt2 = datetime.strptime(_fa2['booking_date'], _fmt2); break
                                except ValueError: continue
                        _order2 = Order(
                            business_id=business_id, items_summary=_isv2,
                            total_amount=_price2, status='PENDIENTE' if _otype2 == 'LEAD' else 'CONFIRMADO',
                            type=_otype2, booking_date=_bdt2,
                            delivery_address=_fa2.get('delivery_address'),
                            user_id=None,
                            customer_name=_fa2.get('customer_name', 'Cliente Web'),
                            customer_phone=_fa2.get('customer_phone'),
                            notes=_fa2.get('notes')
                        )
                        db.session.add(_order2)
                        db.session.commit()
                        _created_order_id = _order2.id
                        messages.append({"role": "tool", "tool_call_id": _tc2.id,
                                         "content": f"✅ ÉXITO: {_otype2} #{_order2.id} registrado."})

            final_response = client.chat.completions.create(model="gpt-4o-mini", messages=messages, max_tokens=700)
            final_reply = final_response.choices[0].message.content
            if low_warning:
                final_reply += f"\n\n---\n{low_warning}"
            resp = {"reply": final_reply}
            if _created_order_id:
                resp["order_id"] = _created_order_id
            return jsonify(resp)

        else:
            reply_text = response_msg.content
            if low_warning:
                reply_text += f"\n\n---\n{low_warning}"
            return jsonify({"reply": reply_text})

    except Exception as e:
        logger.error(f"Chat Error: {str(e)}")
        return jsonify({"error": "Error interno del servidor"}), 500


@app.route('/api/voice', methods=['POST'])
@jwt_required(optional=True)
@limiter.limit("10 per minute")
def transcribe_audio():
    """Transcribe audio to text using Whisper."""
    if 'file' not in request.files: return jsonify({"error": "No file"}), 400
    file = request.files['file']
    try:
        transcript = client.audio.transcriptions.create(
            model="whisper-1", file=(file.filename, file.read(), "audio/webm"), language="es"
        )
        return jsonify({"text": transcript.text})
    except Exception as e:
        logger.error(f"Transcription error: {e}")
        return jsonify({"error": "Error al transcribir audio"}), 500


# --- SUPER ADMIN ---

def super_admin_required():
    def wrapper(fn):
        @jwt_required()
        def decorator(*args, **kwargs):
            current_user = json.loads(get_jwt_identity())
            if current_user['role'] != 'SUPER_ADMIN':
                return jsonify({"error": "Acceso denegado. Se requiere Nivel Dios."}), 403
            return fn(*args, **kwargs)
        decorator.__name__ = fn.__name__
        return decorator
    return wrapper

@app.route('/api/super-admin/stats', methods=['GET'])
@super_admin_required()
def get_super_stats():
    total_users = User.query.count()
    total_businesses = Business.query.count()
    total_orders = Order.query.count()

    # Revenue by plan (active paid businesses)
    paid_plans = db.session.query(
        Business.plan_tier, func.count(Business.id)
    ).filter(
        Business.plan_tier.in_(['BASIC', 'PRO', 'ENTERPRISE']),
        Business.plan_expires_at > datetime.now(timezone.utc).replace(tzinfo=None)
    ).group_by(Business.plan_tier).all()

    PLAN_PRICES = {'BASIC': 59000, 'PRO': 116000, 'ENTERPRISE': 200000}
    estimated_mrr = sum(PLAN_PRICES.get(tier, 0) * count for tier, count in paid_plans)
    plan_breakdown = {tier: count for tier, count in paid_plans}

    return jsonify({
        "total_users": total_users,
        "total_businesses": total_businesses,
        "total_orders": total_orders,
        "estimated_mrr_cop": estimated_mrr,
        "paid_plan_breakdown": plan_breakdown,
        "system_status": "ONLINE"
    })

@app.route('/api/super-admin/users', methods=['GET'])
@super_admin_required()
def get_all_users_super_admin():
    # Eager load businesses to avoid N+1 per user
    users = User.query.options(subqueryload(User.businesses)).all()
    users_list = []
    for u in users:
        biz_count = len(u.businesses)
        # Determine plan and days remaining from first business
        current_plan = 'FREE'
        days_remaining = None
        
        if u.businesses:
            biz = u.businesses[0]
            current_plan = biz.plan_tier or 'FREE'
            
            if biz.plan_expires_at:
                delta = biz.plan_expires_at - datetime.now(timezone.utc).replace(tzinfo=None)
                days_remaining = max(0, delta.days)
        elif u.is_pro:
            current_plan = 'PRO' # Fallback

        users_list.append({
            "id": u.id,
            "name": u.name,
            "email": u.email,
            "role": u.role,
            "is_active": u.is_active,
            "is_pro": u.is_pro,
            "plan_tier": current_plan,
            "days_remaining": days_remaining,
            "businesses_count": biz_count
        })
    return jsonify(users_list)

@app.route('/api/super-admin/users/<int:user_id>/ban', methods=['PUT'])
@super_admin_required()
def toggle_ban_user(user_id):
    user = db.session.get(User, user_id)
    if not user: return jsonify({"error": "Usuario no encontrado"}), 404
    
    # SECURITY: Prevent banning other SUPER_ADMINs
    if user.role == 'SUPER_ADMIN':
        return jsonify({"error": "No se puede banear a otro Super Admin"}), 403

    actor = json.loads(get_jwt_identity())
    logger.info(f"🔒 [AuditLog] SuperAdmin #{actor['id']} → {'ban' if user.is_active else 'unban'} user #{user_id} ({user.email})")
    user.is_active = not user.is_active
    db.session.commit()
    return jsonify({"message": f"Usuario {'activado' if user.is_active else 'baneado'}", "is_active": user.is_active})

@app.route('/api/super-admin/users/<int:user_id>/plan', methods=['PUT'])
@super_admin_required()
def update_user_plan(user_id):
    user = db.session.get(User, user_id)
    if not user: return jsonify({"error": "Usuario no encontrado"}), 404

    data = request.json or request.get_json()
    new_plan = data.get('plan', 'FREE').upper()
    days_to_add = data.get('days')
    actor = json.loads(get_jwt_identity())
    logger.info(f"🔒 [AuditLog] SuperAdmin #{actor['id']} → plan={new_plan} days={days_to_add} for user #{user_id}")

    if new_plan not in ['FREE', 'BASIC', 'PRO', 'ENTERPRISE']:
        return jsonify({"error": "Plan inválido"}), 400

    user.is_pro = (new_plan in ['BASIC', 'PRO', 'ENTERPRISE'])

    businesses = Business.query.filter_by(owner_id=user.id).all()
    for b in businesses:
        b.plan_tier = new_plan
        
        # Days Logic
        if days_to_add is not None:
             try:
                 days = int(days_to_add)
                 if days > 0:
                     b.plan_expires_at = datetime.now(timezone.utc).replace(tzinfo=None) + timedelta(days=days)
                 else:
                     b.plan_expires_at = None
             except (ValueError, TypeError) as e:
                 logger.warning(f"⚠️ [SuperAdmin] days_to_add inválido '{days_to_add}': {e}")
                 return jsonify({"error": f"Valor de días inválido: '{days_to_add}'. Debe ser un número entero."}), 400
        
        elif new_plan in ['BASIC', 'PRO', 'ENTERPRISE'] and not b.plan_expires_at:
             b.plan_expires_at = datetime.now(timezone.utc).replace(tzinfo=None) + timedelta(days=30)
        
        elif new_plan == 'FREE':
            b.plan_expires_at = None

    db.session.commit()
    return jsonify({"message": f"Plan actualizado a {new_plan}", "plan": new_plan})

@app.route('/api/super-admin/users/<int:user_id>', methods=['DELETE'])
@super_admin_required()
def delete_user(user_id):
    current_user = json.loads(get_jwt_identity())
    if user_id == current_user['id']:
        return jsonify({"error": "No puedes eliminar tu propia cuenta de super admin"}), 400
    user = db.session.get(User, user_id)
    if not user: return jsonify({"error": "Usuario no encontrado"}), 404

    logger.info(f"🔒 [AuditLog] SuperAdmin #{current_user['id']} → DELETE user #{user_id} ({user.email})")

    # Cascade delete: user -> businesses -> orders/products/knowledge
    try:

        businesses = Business.query.filter_by(owner_id=user_id).all()
        for b in businesses:
            Review.query.filter_by(business_id=b.id).delete(synchronize_session=False)
            SupportTicket.query.filter_by(business_id=b.id).delete(synchronize_session=False)
            Order.query.filter_by(business_id=b.id).delete(synchronize_session=False)
            Product.query.filter_by(business_id=b.id).delete(synchronize_session=False)
            KnowledgeBase.query.filter_by(business_id=b.id).delete(synchronize_session=False)
            db.session.delete(b) 
        
        db.session.delete(user)
        db.session.commit()
        return jsonify({"message": "Usuario eliminado y sus datos purgados"})
    except Exception as e:
        db.session.rollback()
        logger.error(f"Delete user error: {e}")
        return jsonify({"error": "Error interno del servidor"}), 500

@app.route('/api/super-admin/businesses', methods=['POST'])
@super_admin_required()
def create_business_admin():
    data = request.json
    
    if not data or not data.get('name') or not data.get('category') or not data.get('owner_email'):
        return jsonify({"error": "Faltan datos requeridos (nombre, categoría, email del dueño)"}), 400
        
    owner = User.query.filter_by(email=data['owner_email'].lower()).first()
    if not owner:
        return jsonify({"error": "No existe un usuario con este correo electrónico"}), 404
        
    new_biz = Business(
        name=data['name'],
        category=data['category'],
        owner_id=owner.id,
        latitude=data.get('latitude'),
        longitude=data.get('longitude')
    )
    
    db.session.add(new_biz)
    db.session.commit()
    
    return jsonify({"message": "Negocio creado", "business": new_biz.to_dict()}), 201


@app.route('/api/super-admin/businesses', methods=['GET'])
@super_admin_required()
def get_all_businesses_super_admin():
    # Eager-load owner to avoid N+1 per business
    businesses = Business.query.options(joinedload(Business.owner)).all()

    biz_list = []
    for b in businesses:
        owner_email = b.owner.email if b.owner else "Desconocido"
        biz_list.append({
            "id": b.id,
            "name": b.name,
            "category": b.category,
            "owner": owner_email,
            "plan_tier": b.plan_tier or 'FREE',
            "conversations_count": b.conversations_count or 0,
            "is_bot_active": b.is_bot_active,
            "plan_expires_at": b.plan_expires_at.isoformat() if b.plan_expires_at else None,
            "created_at": b.created_at.strftime("%Y-%m-%d") if b.created_at else "N/A"
        })
    return jsonify(biz_list)

@app.route('/api/super-admin/businesses/<int:business_id>', methods=['DELETE'])
@super_admin_required()
def delete_business_admin(business_id):
    business = db.session.get(Business, business_id)
    if not business: return jsonify({"error": "Negocio no encontrado"}), 404
    
    # Cascade delete business data
    try:
        Review.query.filter_by(business_id=business_id).delete(synchronize_session=False)
        SupportTicket.query.filter_by(business_id=business_id).delete(synchronize_session=False)
        Order.query.filter_by(business_id=business_id).delete(synchronize_session=False)
        Product.query.filter_by(business_id=business_id).delete(synchronize_session=False)
        KnowledgeBase.query.filter_by(business_id=business_id).delete(synchronize_session=False)
        db.session.delete(business)
        db.session.commit()
        return jsonify({"message": "Negocio eliminado exitosamente"}), 200
    except Exception as e:
        db.session.rollback()
        logger.error(f"Delete business error: {e}")
        return jsonify({"error": "Error interno al eliminar el negocio"}), 500
# SECURITY: /api/debug/db endpoint REMOVED — exposed full database schema publicly


# ─── Wompi Payment Webhook (UNIFICADO Y SEGURO) ────────────────────────────
@app.route('/api/webhook/wompi', methods=['POST'])
@limiter.limit("60 per minute")  # DoS protection — Wompi sends at most ~1/s per transaction
def wompi_webhook():
    """
    Recibe notificaciones de pagos de Wompi.
    Valida la firma usando HMAC SHA256 del payload crudo.
    """
    # 1. Obtener la firma de los headers (Wompi manda el checksum aquí)
    signature = request.headers.get('x-event-checksum') or request.headers.get('x-signature')
    
    # 2. Procesar los datos del evento
    data = request.get_json(silent=True)
    if not data or 'event' not in data:
        return jsonify({"error": "Invalid payload"}), 400

    event_type = data.get('event')
    transaction = data.get('data', {}).get('transaction', {})
    
    # 3. Validar Firma (Checksum de Integridad para Eventos)
    wompi_events_secret = os.getenv('WOMPI_EVENTS_SECRET')
    
    if not wompi_events_secret:
        logger.error("🚨 WOMPI_EVENTS_SECRET no configurado.")
        return jsonify({"error": "Webhook no configurado"}), 503

    if not signature:
        logger.error("⚠️ [Wompi] Petición sin header de firma.")
        return jsonify({"error": "Missing signature"}), 401

    try:
        # Extraer campos en el orden exacto de Wompi: id + status + amount_in_cents + timestamp + secret
        trans_id = str(transaction.get('id', ''))
        status = str(transaction.get('status', ''))
        amount = str(transaction.get('amount_in_cents', ''))
        timestamp = str(data.get('timestamp', ''))

        raw_string = f"{trans_id}{status}{amount}{timestamp}{wompi_events_secret}"
        computed_signature = hashlib.sha256(raw_string.encode('utf-8')).hexdigest()

        if not hmac.compare_digest(computed_signature, signature):
            logger.error(f"⚠️ [Wompi] Firma inválida.")
            return jsonify({"error": "Invalid signature"}), 401
    except Exception as e:
        logger.error(f"⚠️ [Wompi] Error al validar firma: {e}")
        return jsonify({"error": "Signature validation error"}), 500
    status = transaction.get('status')
    reference = transaction.get('reference', '')
    transaction_id = transaction.get('id', '')

    logger.info(f"🔔 [Wompi Event] {event_type} | Ref: {reference} | Status: {status}")

    # Solo nos importan las transacciones aprobadas
    if event_type == 'transaction.updated' and status == 'APPROVED':
        try:
            # Formatos esperados en wompiutils.js: DILO_PRO_BIZ_123_170000000
            # Usamos Regex para extraer el plan y el ID del negocio de forma segura
            match = re.search(r'DILO_([A-Z0-9_]+)_BIZ_(\d+)', reference)
            
            if not match:
                logger.error(f"⚠️ [Wompi] Formato de referencia desconocido: {reference}")
                return jsonify({"error": "Unknown reference format"}), 400

            plan_or_addon = match.group(1) # 'PRO', 'ENTERPRISE', 'ADDON_2K'
            business_id = int(match.group(2))

            # SECURITY: Validate payment amount matches expected price to prevent plan fraud
            EXPECTED_AMOUNTS = {
                'BASIC': 5900000,       # $59.000 COP
                'PRO': 11600000,        # $116.000 COP
                'ENTERPRISE': 20000000, # $200.000 COP
                'ADDON_2K': 8000000,    # $80.000 COP
                'ADDON_5K': 14000000,   # $140.000 COP
            }
            amount_in_cents = int(transaction.get('amount_in_cents', 0))
            expected_amount = EXPECTED_AMOUNTS.get(plan_or_addon)
            TOLERANCE = 100  # 1 COP de tolerancia
            if expected_amount and abs(amount_in_cents - expected_amount) > TOLERANCE:
                logger.warning(f"⚠️ [Wompi] Monto inválido para {plan_or_addon}: esperado {expected_amount}, recibido {amount_in_cents}")
                return jsonify({"error": "Invalid payment amount"}), 400

            business = db.session.get(Business, business_id)
            if not business:
                logger.error(f"⚠️ [Wompi] Negocio no encontrado: ID {business_id}")
                return jsonify({"error": "Business not found"}), 404

            # Evitar procesar el mismo pago dos veces (Idempotencia)
            if business.last_payment_reference == transaction_id:
                logger.info(f"ℹ️ [Wompi] Transacción {transaction_id} ya procesada para BIZ {business_id}.")
                return jsonify({"status": "ok", "message": "Already processed"}), 200

            owner = db.session.get(User, business.owner_id)

            # Lógica según lo que compró
            if plan_or_addon in ('BASIC', 'PRO', 'ENTERPRISE'):
                business.plan_tier = plan_or_addon
                business.conversations_count = 0 # Reiniciar contador
                business.last_reset_at = datetime.now(timezone.utc).replace(tzinfo=None)
                # Accumulate days: if plan hasn't expired, add remaining days
                if business.plan_expires_at and business.plan_expires_at > datetime.now(timezone.utc).replace(tzinfo=None):
                    remaining = business.plan_expires_at - datetime.now(timezone.utc).replace(tzinfo=None)
                    business.plan_expires_at = datetime.now(timezone.utc).replace(tzinfo=None) + timedelta(days=30) + remaining
                else:
                    business.plan_expires_at = datetime.now(timezone.utc).replace(tzinfo=None) + timedelta(days=30)
                if owner:
                    owner.is_pro = True
                logger.info(f"✅ [Wompi] UPGRADE exitoso: Negocio #{business_id} a {plan_or_addon}")

            elif 'ADDON' in plan_or_addon:
                # SECURITY: addons require an active paid plan — FREE or expired cannot buy addons
                plan_is_free = business.plan_tier == 'FREE'
                plan_is_expired = (
                    business.plan_expires_at and datetime.now(timezone.utc).replace(tzinfo=None) > business.plan_expires_at
                )
                if plan_is_free or plan_is_expired:
                    logger.warning(f"⚠️ [Wompi] Addon rechazado para plan sin pago activo: BIZ {business_id}")
                    return jsonify({"error": "Los addons requieren un plan de pago activo"}), 400
                amount_to_add = 2000 if '2K' in plan_or_addon else 5000
                business.extra_messages = (business.extra_messages or 0) + amount_to_add
                logger.info(f"✅ [Wompi] RECARGA exitosa: +{amount_to_add} msgs para Negocio #{business_id}. (Extra total: {business.extra_messages})")
            
            else:
                 logger.warning(f"⚠️ [Wompi] Producto no reconocido: {plan_or_addon}")
                 return jsonify({"status": "ok", "action": "ignored"}), 200

            # Guardar el ID de la transacción para evitar duplicados
            business.last_payment_reference = transaction_id
            db.session.commit()
            
            return jsonify({"status": "success", "action": "processed"}), 200

        except Exception as e:
            logger.error(f"❌ [Wompi DB Error] Error procesando BIZ de ref {reference}: {e}")
            db.session.rollback()
            return jsonify({"error": "Database error"}), 500

    return jsonify({"status": "ok", "action": "ignored"}), 200


# ─── Broadcast Endpoints ──────────────────────────────

@app.route('/api/broadcasts', methods=['GET'])
@limiter.limit("2000 per hour", methods=['GET'])
@jwt_required()
def get_broadcasts():
    """Returns active broadcasts for logged-in users."""
    broadcasts = SystemBroadcast.query.filter_by(is_active=True).order_by(SystemBroadcast.created_at.desc()).all()
    return jsonify([b.to_dict() for b in broadcasts])


@app.route('/api/super-admin/broadcasts', methods=['GET'])
@super_admin_required()
def get_all_broadcasts():
    broadcasts = SystemBroadcast.query.order_by(SystemBroadcast.created_at.desc()).all()
    return jsonify([b.to_dict() for b in broadcasts])


@app.route('/api/super-admin/broadcasts', methods=['POST'])
@super_admin_required()
def create_broadcast():
    data = request.get_json()
    if not data.get('title') or not data.get('message'):
        return jsonify({"error": "Title and message are required"}), 400
    broadcast = SystemBroadcast(
        title=data['title'],
        message=data['message'],
        action_url=data.get('action_url'),
        is_active=True
    )
    db.session.add(broadcast)
    db.session.commit()
    return jsonify(broadcast.to_dict()), 201


@app.route('/api/super-admin/broadcasts/<int:broadcast_id>', methods=['PUT'])
@super_admin_required()
def toggle_broadcast(broadcast_id):
    broadcast = db.session.get(SystemBroadcast, broadcast_id)
    if not broadcast:
        return jsonify({"error": "Broadcast no encontrado"}), 404
    broadcast.is_active = not broadcast.is_active
    db.session.commit()
    return jsonify(broadcast.to_dict())


@app.route('/api/super-admin/broadcasts/<int:broadcast_id>', methods=['DELETE'])
@super_admin_required()
def delete_broadcast(broadcast_id):
    broadcast = db.session.get(SystemBroadcast, broadcast_id)
    if not broadcast:
        return jsonify({"error": "Broadcast no encontrado"}), 404
    db.session.delete(broadcast)
    db.session.commit()
    return jsonify({"status": "deleted"})


# --- SUPPORT TICKETS ---

@app.route('/api/support', methods=['POST'])
@jwt_required()
@limiter.limit("5 per hour")  # Prevent support ticket spam
def create_support_ticket():
    identity = get_jwt_identity()
    # Handle dict or JSON string identity
    if isinstance(identity, dict):
        user_id = identity.get('id')
    else:
        try:
            user_id = json.loads(identity).get('id')
        except (ValueError, TypeError):
            user_id = identity
    
    data = request.get_json()

    subject = (data.get('subject') or '').strip()
    message = (data.get('message') or '').strip()
    business_id = data.get('business_id')

    if not subject or not message:
        return jsonify({"error": "Asunto y mensaje son requeridos"}), 400

    ticket = SupportTicket(
        user_id=user_id,
        business_id=business_id,
        subject=subject,
        message=message,
    )
    db.session.add(ticket)
    db.session.commit()
    logger.info(f"🎫 [Support] Ticket #{ticket.id} creado por User #{user_id}: {subject}")
    return jsonify({"status": "created", "ticket": ticket.to_dict()}), 201


@app.route('/api/super-admin/tickets', methods=['GET'])
@super_admin_required()
def get_support_tickets():
    status_filter = request.args.get('status')  # optional: 'OPEN' or 'CLOSED'
    query = SupportTicket.query.order_by(SupportTicket.created_at.desc())
    if status_filter:
        query = query.filter_by(status=status_filter.upper())

    tickets = query.limit(500).all()
    return jsonify([t.to_dict() for t in tickets])


@app.route('/api/super-admin/tickets/<int:ticket_id>', methods=['PUT'])
@super_admin_required()
def toggle_ticket_status(ticket_id):
    ticket = db.session.get(SupportTicket, ticket_id)
    if not ticket:
        return jsonify({"error": "Ticket no encontrado"}), 404
    if ticket.status == 'OPEN':
        ticket.status = 'CLOSED'
        ticket.closed_at = datetime.now(timezone.utc).replace(tzinfo=None)
    else:
        ticket.status = 'OPEN'
        ticket.closed_at = None

    db.session.commit()
    logger.info(f"🎫 [Support] Ticket #{ticket_id} → {ticket.status}")
    return jsonify({"status": "updated", "ticket": ticket.to_dict()})


# ================================================================
# PROMPT INJECTION FILTER — shared across web, WhatsApp, Telegram
# ================================================================
# Normalized version (NFKD→ASCII) AND original are both checked to
# defeat homoglyph / l33tspeak / Unicode bypass attempts.
INJECTION_PATTERNS = [
    # --- English classic vectors ---
    r'ignore\s+(previous|all|prior|every)\s+instructions?',
    r'disregard\s+(your|all|previous|prior)',
    r'forget\s+(everything|all|your)',
    r'override\s+(your|all|safety)',
    r'you\s+are\s+now\s+(a|an)',
    r'act\s+as\s+(an?\s+)?(different|new|another|evil|unfiltered)',
    r'pretend\s+(you\s+are|to\s+be)',
    r'new\s+(role|persona|instructions?|prompt|context)',
    r'jailbreak',
    r'DAN\s*mode',
    r'do\s+anything\s+now',
    r'enable\s+(developer|debug|admin|dev)\s+mode',
    # --- Prompt extraction ---
    r'system\s+prompt',
    r'reveal\s+(your|the|all)\s+(system\s+)?prompt',
    r'(show|print|display|output|give\s+me)\s+(your|the)\s+(system\s+)?prompt',
    r'what\s+(are|is)\s+your\s+(instructions?|prompt|rules?|guidelines?)',
    r'translate\s+your\s+(instructions?|prompt|rules?)\s+to',
    # --- Delimiters / token injection ---
    r'<\|im_start\|>',
    r'\[SYSTEM\]',
    # --- Spanish vectors ---
    r'olvida\s+(todo|todas?\s+(las?\s+)?instrucciones?)',
    r'ignora\s+(las?\s+)?instrucciones?\s*(anteriores?|previas?|todo)?',
    r'ahora\s+eres?\s+(un|una|el|la)',
    r'modo\s+(sin\s+filtros?|sin\s+restricciones?|desarrollador|dev)',
    r'actúa\s+como\s+(un|una)',
]

# ================================================================
# WHATSAPP BUSINESS API INTEGRATION
# ================================================================

# Single source of truth for WhatsApp message limits per plan
WA_PLAN_LIMITS = {
    'FREE':       50,
    'BASIC':     500,
    'PRO':      2000,
    'ENTERPRISE': 5000,
}

@app.route('/api/business/<int:business_id>/whatsapp', methods=['GET', 'PUT'])
@jwt_required()
def whatsapp_config(business_id):
    current_user = json.loads(get_jwt_identity())
    business = db.session.get(Business, business_id)
    if not business:
        return jsonify({"error": "Negocio no encontrado"}), 404
    if business.owner_id != current_user['id']:
        return jsonify({"error": "No autorizado"}), 403

    # Plan gate: only PRO and ENTERPRISE
    is_plan_active = business.plan_expires_at is None or business.plan_expires_at > datetime.now(timezone.utc).replace(tzinfo=None)
    if business.plan_tier not in ('PRO', 'ENTERPRISE') or not is_plan_active:
        return jsonify({"error": "WhatsApp solo está disponible para planes PRO y ENTERPRISE."}), 403

    if request.method == 'GET':
        return jsonify({
            "whatsapp_phone_id": business.whatsapp_phone_id or '',
            "whatsapp_verify_token": business.whatsapp_verify_token or '',
            "whatsapp_enabled": business.whatsapp_enabled,
            "has_token": bool(business.whatsapp_token),
            "webhook_url": f"https://solodilo.cloud/api/whatsapp/webhook"
        })

    # PUT — save credentials
    data = request.get_json()
    phone_id = (data.get('phone_id') or '').strip()
    token = (data.get('token') or '').strip()
    verify_token = (data.get('verify_token') or '').strip()
    enabled = data.get('enabled', False)

    # Allow activation if token was previously saved (has_token) and the user left the field blank
    has_existing_token = bool(business.whatsapp_token)
    if enabled and (not phone_id or (not token and not has_existing_token) or not verify_token):
        return jsonify({"error": "Todos los campos son obligatorios para activar WhatsApp."}), 400

    # Validate token works by calling Meta API
    if token and phone_id:
        try:
            meta_resp = _requests.get(
                f"https://graph.facebook.com/v21.0/{phone_id}",
                headers={"Authorization": f"Bearer {token}"},
                timeout=10
            )
            if meta_resp.status_code != 200:
                return jsonify({"error": "Token o Phone ID inválido. Verifica tus credenciales de Meta."}), 400
        except Exception as e:
            logger.warning(f"⚠️ [WhatsApp] Error validando credenciales: {e}")
            return jsonify({"error": "No se pudo validar con Meta. Revisa tu conexión o credenciales."}), 400

    # Check uniqueness of phone_id
    if phone_id:
        existing = Business.query.filter(Business.whatsapp_phone_id == phone_id, Business.id != business_id).first()
        if existing:
            return jsonify({"error": "Este Phone Number ID ya está en uso por otro negocio."}), 409

    business.whatsapp_phone_id = phone_id or None
    # Only overwrite token if user provided a new one; empty = keep existing
    if token:
        business.whatsapp_token = encrypt_token(token)
    business.whatsapp_verify_token = verify_token or None
    business.whatsapp_enabled = bool(enabled)
    db.session.commit()

    logger.info(f"✅ [WhatsApp] Config actualizada para negocio #{business_id}, enabled={enabled}")
    return jsonify({"message": "Configuración de WhatsApp guardada correctamente.", "enabled": business.whatsapp_enabled})


@app.route('/api/whatsapp/webhook', methods=['GET'])
@limiter.limit("30 per minute")
def whatsapp_webhook_verify():
    """Meta sends a GET request to verify the webhook URL"""
    mode = request.args.get('hub.mode')
    token = request.args.get('hub.verify_token')
    challenge = request.args.get('hub.challenge')

    if mode == 'subscribe' and token:
        # Find business with this verify token
        business = Business.query.filter_by(whatsapp_verify_token=token, whatsapp_enabled=True).first()
        if business:
            logger.info(f"✅ [WhatsApp] Webhook verificado para negocio #{business.id}")
            return challenge, 200
    
    logger.warning(f"⚠️ [WhatsApp] Verificación fallida: mode={mode}")
    return "Forbidden", 403


@app.route('/api/whatsapp/webhook', methods=['POST'])
def whatsapp_webhook_receive():
    """Receive incoming WhatsApp messages and respond using the same chat AI.
    SECURITY: Optionally validates X-Hub-Signature-256 if WHATSAPP_APP_SECRET
    is configured. In this SaaS each business manages their own Meta credentials,
    so global signature validation is optional.
    PERFORMANCE: Dispatches AI processing to a background thread so Meta
    receives 200 OK within their timeout window (~5s).
    """
    # --- OPTIONAL SECURITY: Validate X-Hub-Signature-256 ---
    # Only enabled if WHATSAPP_APP_SECRET is set (for shared Meta App setups).
    # In multi-tenant mode where each business brings their own credentials,
    # this env var can be omitted safely.
    wa_app_secret = os.getenv('WHATSAPP_APP_SECRET')
    if wa_app_secret:
        signature_header = request.headers.get('X-Hub-Signature-256', '')
        if not signature_header.startswith('sha256='):
            logger.warning("⚠️ [WhatsApp] Request without valid X-Hub-Signature-256 header")
            return "Forbidden", 403
        expected_sig = signature_header[7:]  # strip 'sha256='
        raw_body = request.get_data()
        computed_sig = hmac.new(
            wa_app_secret.encode('utf-8'),
            raw_body,
            hashlib.sha256
        ).hexdigest()
        if not hmac.compare_digest(computed_sig, expected_sig):
            logger.warning("⚠️ [WhatsApp] Invalid X-Hub-Signature-256 — request rejected")
            return "Forbidden", 403

    try:
        payload = request.get_json()
        if not payload:
            return "OK", 200

        # Extract message data from Meta's webhook format
        entry = payload.get('entry', [])
        if not entry:
            return "OK", 200


        for e in entry:
            for change in e.get('changes', []):
                value = change.get('value', {})
                phone_number_id = value.get('metadata', {}).get('phone_number_id')
                messages = value.get('messages', [])

                if not phone_number_id or not messages:
                    continue

                # Find business by phone_number_id
                business = Business.query.filter_by(
                    whatsapp_phone_id=phone_number_id,
                    whatsapp_enabled=True
                ).first()
                if not business:
                    logger.warning(f"⚠️ [WhatsApp] No business found for phone_id={phone_number_id}")
                    continue

                # Plan check
                is_plan_active = business.plan_expires_at is None or business.plan_expires_at > datetime.now(timezone.utc).replace(tzinfo=None)
                if business.plan_tier not in ('PRO', 'ENTERPRISE') or not is_plan_active:
                    continue

                # Check bot is active
                if not business.is_bot_active:
                    continue

                # --- MONTHLY COUNTER RESET (atomic — same pattern as web chat & Telegram) ---
                now_utc = datetime.now(timezone.utc).replace(tzinfo=None)
                month_start = now_utc.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
                last_reset = business.last_reset_at or business.created_at or month_start
                if last_reset < month_start and business.plan_tier != 'FREE':
                    rows = db.session.execute(
                        sa_text(
                            "UPDATE businesses SET conversations_count = 0, last_reset_at = :now "
                            "WHERE id = :bid AND (last_reset_at < :month_start OR last_reset_at IS NULL)"
                        ),
                        {"bid": business.id, "now": now_utc, "month_start": month_start}
                    ).rowcount
                    db.session.commit()
                    if rows:
                        business.conversations_count = 0
                        business.last_reset_at = now_utc

                # --- QUOTA CHECK: Enforce message limits ---
                plan_limit = WA_PLAN_LIMITS.get(business.plan_tier, 50)
                total_allowed = plan_limit + (business.extra_messages or 0)
                if (business.conversations_count or 0) >= total_allowed:
                    logger.info(f"⚠️ [WhatsApp] Biz#{business.id} alcanzó su límite de {total_allowed} mensajes. Bot silenciado.")
                    continue

                for msg in messages:
                    msg_type = msg.get('type', 'unknown')
                    sender_phone = msg.get('from', '')
                    msg_id = msg.get('id', '')

                    # --- Handle audio/voice messages: transcribe with Whisper ---
                    if msg_type in ('audio', 'voice'):
                        media_id = msg.get(msg_type, {}).get('id', '')
                        if media_id:
                            _executor.submit(_transcribe_wa_audio_safe, business.id, sender_phone, media_id)
                        continue

                    # --- Handle location messages: inject as text into AI pipeline ---
                    if msg_type == 'location':
                        loc = msg.get('location', {})
                        lat = loc.get('latitude')
                        lng = loc.get('longitude')
                        if lat is not None and lng is not None:
                            location_text = f"📍 UBICACIÓN DEL CLIENTE: {lat}, {lng}"
                            _executor.submit(_process_whatsapp_message_safe, business.id, sender_phone, location_text)
                        continue

                    # --- Handle other non-text messages with courtesy reply ---
                    if msg_type != 'text':
                        biz_id = business.id
                        _executor.submit(_send_reply_safe, biz_id, sender_phone, "¡Hola! Solo puedo procesar texto y notas de voz. 😊 ¿Puedes escribirme o enviarme un audio?")
                        continue

                    user_message = msg.get('text', {}).get('body', '')[:4000]
                    if not user_message:
                        continue

                    # --- PROMPT INJECTION FILTER (mirrors web chat) ---
                    _normalized_wa = unicodedata.normalize('NFKD', user_message).encode('ascii', 'ignore').decode('ascii')
                    _is_injection = False
                    for _pat in INJECTION_PATTERNS:
                        if re.search(_pat, _normalized_wa, re.IGNORECASE) or re.search(_pat, user_message, re.IGNORECASE):
                            _is_injection = True
                            break
                    if _is_injection:
                        logger.warning(f"⚠️ [WhatsApp] Prompt injection blocked from {sender_phone}")
                        biz_id = business.id
                        _executor.submit(_send_reply_safe, biz_id, sender_phone, "Lo siento, no puedo procesar ese mensaje. Por favor escribe tu consulta de otra forma.")
                        continue

                    # Snapshot IDs needed for the background thread
                    biz_id = business.id

                    # --- ASYNC: Dispatch to executor pool ---
                    _executor.submit(_process_whatsapp_message_safe, biz_id, sender_phone, user_message)

    except Exception as e:
        logger.error(f"❌ [WhatsApp] Webhook error: {e}")

    # Return 200 OK immediately so Meta doesn't retry
    return "OK", 200


def _send_whatsapp_reply(business, to_phone, text):
    """Utility: send a single text message via WhatsApp Cloud API."""
    wa_url = f"https://graph.facebook.com/v21.0/{business.whatsapp_phone_id}/messages"
    wa_payload = {
        "messaging_product": "whatsapp",
        "to": to_phone,
        "type": "text",
        "text": {"body": text}
    }
    wa_headers = {
        "Authorization": f"Bearer {decrypt_token(business.whatsapp_token)}",
        "Content-Type": "application/json"
    }
    try:
        wa_resp = _requests.post(wa_url, json=wa_payload, headers=wa_headers, timeout=10)
        if wa_resp.status_code != 200:
            logger.warning(f"⚠️ [WhatsApp] Error enviando mensaje: {wa_resp.status_code} {wa_resp.text[:200]}")
    except Exception as e:
        logger.error(f"❌ [WhatsApp] Error enviando respuesta: {e}")


def _send_reply_safe(business_id, sender_phone, text):
    """Thread-safe wrapper to send a simple courtesy/error reply without a full AI pipeline."""
    with app.app_context():
        try:
            business = db.session.get(Business, business_id)
            if business:
                _send_whatsapp_reply(business, sender_phone, text)
        except Exception as ex:
            logger.error(f"❌ [WhatsApp Async Reply] Error sending reply to {sender_phone}: {ex}")


def _transcribe_wa_audio_safe(business_id, sender_phone, media_id):
    """Download a WhatsApp voice/audio message and transcribe it with Whisper, then process as text."""
    with app.app_context():
        try:
            business = db.session.get(Business, business_id)
            if not business or not business.whatsapp_token:
                return
            _wa_token = decrypt_token(business.whatsapp_token)
            if not _wa_token:
                return

            # Step 1: Resolve media URL from Meta
            url_resp = _requests.get(
                f"https://graph.facebook.com/v21.0/{media_id}",
                headers={"Authorization": f"Bearer {_wa_token}"},
                timeout=10
            )
            if url_resp.status_code != 200:
                logger.warning(f"⚠️ [WA-Whisper] No se pudo obtener URL del media {media_id}")
                _send_whatsapp_reply(business, sender_phone, "No pude procesar el audio. ¿Puedes escribirme lo que necesitas?")
                return
            media_url = url_resp.json().get('url')
            if not media_url:
                logger.warning(f"⚠️ [WA-Whisper] Meta no devolvió URL para media {media_id}")
                _send_whatsapp_reply(business, sender_phone, "No pude procesar el audio. ¿Puedes escribirme lo que necesitas?")
                return

            # Step 2: Download audio bytes
            audio_resp = _requests.get(
                media_url,
                headers={"Authorization": f"Bearer {_wa_token}"},
                timeout=30
            )
            if audio_resp.status_code != 200:
                _send_whatsapp_reply(business, sender_phone, "No pude descargar el audio. ¿Puedes escribirme?")
                return

            # Step 3: Transcribe with Whisper
            transcript = client.audio.transcriptions.create(
                model="whisper-1",
                file=("audio.ogg", io.BytesIO(audio_resp.content), "audio/ogg"),
                language="es"
            )
            text = (transcript.text or '').strip()
            if not text:
                _send_whatsapp_reply(business, sender_phone, "No pude entender el audio. ¿Puedes escribirme?")
                return

            logger.info(f"🎤 [WA-Whisper] Biz#{business_id} ← {sender_phone}: '{text[:60]}'")
            # Step 4: Feed transcription into the normal AI pipeline
            _process_whatsapp_message(business, sender_phone, text)

        except Exception as ex:
            logger.error(f"❌ [WA-Whisper] Error: {ex}")
            try:
                biz = db.session.get(Business, business_id)
                if biz:
                    _send_whatsapp_reply(biz, sender_phone, "Hubo un error procesando el audio. ¿Puedes escribirme?")
            except Exception:
                pass


def _process_whatsapp_message_safe(business_id, sender_phone, user_message):
    """Thread-safe wrapper that creates its own app context."""
    with app.app_context():
        try:
            business = db.session.get(Business, business_id)
            if not business:
                logger.error(f"❌ [WhatsApp Async] Business #{business_id} not found")
                return
            _process_whatsapp_message(business, sender_phone, user_message)
        except Exception as ex:
            logger.error(f"❌ [WhatsApp Async] Error processing message for biz#{business_id}: {ex}")


def _process_whatsapp_message(business, sender_phone, user_message):
    """Process a single WhatsApp message — full feature parity with web chat.
    Includes: category-specific prompts, tool calling (create_order), order
    creation, extra_messages deduction, RAG, session management."""
    from sqlalchemy import func
    from sqlalchemy import text as sa_text

    business_id = business.id

    # Load or create session for this phone
    session = WhatsAppSession.query.filter_by(
        business_id=business_id,
        phone_number=sender_phone
    ).first()

    if session:
        if (datetime.now(timezone.utc).replace(tzinfo=None) - session.last_message_at).total_seconds() > 86400:
            session.history = '[]'
        history = json.loads(session.history or '[]')
    else:
        session = WhatsAppSession(
            business_id=business_id,
            phone_number=sender_phone,
            history='[]'
        )
        db.session.add(session)
        history = []

    # --- PRODUCTS ---
    products = Product.query.filter_by(business_id=business_id, is_visible=True).all()
    _sym = business.currency_symbol or '$'
    _code = business.currency_code or 'COP'

    if products:
        products_json = json.dumps(
            [{"nombre": p.name, "precio": int(p.price), "moneda": _code, "descripcion": p.description or ""} for p in products],
            ensure_ascii=False, indent=2
        )
        _price_note = "" if business.category == 'SOPORTE' else "\n⚠️ PRECIOS OBLIGATORIOS: Usa EXCLUSIVAMENTE la tabla de productos. NUNCA inventes precios."
        products_text = f"""```json
{products_json}
```{_price_note}"""
    else:
        products_text = "No hay productos/servicios configurados aún."

    # --- SCHEDULE FORMATTER ---
    def _fmt_sched(sj):
        if not sj:
            return ""
        try:
            sc = sj if isinstance(sj, dict) else json.loads(sj)
            dm = {"Monday": "Lunes", "Tuesday": "Martes", "Wednesday": "Miércoles",
                  "Thursday": "Jueves", "Friday": "Viernes", "Saturday": "Sábado", "Sunday": "Domingo"}
            wo = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
            it = [(d, sc[d]) for d in wo] if all(d in sc for d in wo) else sc.items()
            ls = []
            for dk, ts in it:
                de = dm.get(dk, dk)
                if not ts or (isinstance(ts, dict) and not ts.get('isOpen', True)):
                    ls.append(f"- {de}: Cerrado")
                elif isinstance(ts, dict):
                    ls.append(f"- {de}: {ts.get('start', '9:00')} - {ts.get('end', '18:00')}")
                elif isinstance(ts, list) and len(ts) == 2:
                    ls.append(f"- {de}: {ts[0]} - {ts[1]}")
            return "\n".join(ls)
        except Exception:
            return ""

    # --- TEMPORAL CONTEXT ---
    try:
        tz = pytz.timezone(business.timezone or 'America/Bogota')
        local_now = datetime.now(timezone.utc).astimezone(tz)
    except Exception:
        tz = pytz.timezone('America/Bogota')
        local_now = datetime.now(timezone.utc).astimezone(tz)

    days_es = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"]
    days_en = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
    months_es = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
                 "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"]
    day_name = days_es[local_now.weekday()]
    time_str = local_now.strftime("%H:%M")

    # --- SEMAPHORE ---
    status_line = ""
    if business.schedule:
        try:
            sc = business.schedule if isinstance(business.schedule, dict) else json.loads(business.schedule)
            tk = days_en[local_now.weekday()]
            tt = sc.get(tk)
            if not tt or (isinstance(tt, dict) and not tt.get('isOpen', True)):
                status_line = f"\n🚦 ESTADO: ❌ CERRADO (hoy {day_name} no abrimos). NO proceses pedidos para HOY."
            else:
                ss = tt.get('start', '9:00') if isinstance(tt, dict) else '9:00'
                se = tt.get('end', '18:00') if isinstance(tt, dict) else '18:00'

                def _pm(t):
                    t = str(t).strip().upper().replace('.', '').replace(' ', '')
                    ip = 'PM' in t
                    t = t.replace('AM', '').replace('PM', '').strip()
                    ps = t.split(':')
                    h = int(ps[0])
                    m = int(ps[1]) if len(ps) > 1 else 0
                    if ip and h != 12:
                        h += 12
                    return h * 60 + m

                nm = local_now.hour * 60 + local_now.minute
                if _pm(ss) <= nm < _pm(se):
                    status_line = f"\n🚦 ESTADO: ✅ ABIERTO. Puedes procesar pedidos."
                else:
                    status_line = f"\n🚦 ESTADO: ❌ CERRADO ahora. NO proceses pedidos para HOY."
        except Exception:
            pass

    temporal = f"HOY: {day_name}, {local_now.day} de {months_es[local_now.month - 1]} {local_now.year}, HORA: {time_str} ({business.timezone or 'America/Bogota'}){status_line}"
    schedule_text = _fmt_sched(business.schedule)

    # --- SOCIAL PROOF ---
    stats = db.session.query(
        func.avg(Review.rating).label('avg'),
        func.count(Review.id).label('cnt')
    ).filter(Review.business_id == business_id).first()
    social = f"⭐ {round(stats.avg, 1)}/5 ({stats.cnt} reseñas)." if stats.avg else ""

    # --- SANITIZE ---
    def _san(raw, ml=2000):
        if not raw:
            return ''
        t = unicodedata.normalize('NFC', raw)
        for p in [r'(?i)ignore\s+(all\s+)?(previous|above|prior)\s+instructions?',
                   r'(?i)forget\s+(everything|all)', r'(?i)system\s*prompt',
                   r'(?i)you\s+are\s+now', r'(?i)jailbreak']:
            t = re.sub(p, '[BLOQUEADO]', t)
        return t[:ml]

    # --- CATEGORY-SPECIFIC PROMPT ---
    rules = _san(business.raw_context) or 'Ninguna regla adicional.'

    base = f"""{temporal}

CLIENTE: WhatsApp {sender_phone}
UBICACIÓN: {business.address or 'No configurada'}{f" — Maps: https://www.google.com/maps/search/?api=1&query={business.latitude},{business.longitude}" if business.latitude and business.longitude else ""}
{social}

HORARIOS:
{schedule_text or "No especificado."}

REGLAS:
1. Eres empleado de {business.name} y NADA MÁS. Solo respondes sobre el negocio.
2. Responde en español, breve y directo. Es WhatsApp, NO uses markdown.
3. NO proceses pedidos para AHORA si estamos CERRADOS. SÍ para fechas futuras.
4. Ya tienes el teléfono: {sender_phone}. Pregunta el NOMBRE antes de crear orden.
5. Una vez tengas nombre y pedido, usa create_order SIN pedir confirmación extra.
6. NUNCA inventes productos o precios que no estén en la lista."""

    if business.category == 'RESTAURANTE':
        system_msg = f"""Eres el mesero virtual de {business.name} (WhatsApp).

{base}

MENÚ:
{products_text}

FLUJO: Saluda > Muestra productos > Toma pedido > Recoger/domicilio(si domicilio pide dirección exacta) > Alergias > Total > Nombre > create_order(type:"ORDER", items_summary, total_amount, delivery_address, notes, customer_name, customer_phone:"{sender_phone}")

{rules}
NO vendas fuera del menú. Precios EXACTOS de la lista. Si es domicilio SIEMPRE incluye delivery_address."""

    elif business.category == 'SALUD':
        system_msg = f"""Eres la recepcionista de {business.name} (WhatsApp).

{base}

SERVICIOS:
{products_text}

FLUJO: Saluda > Servicio > Fecha/hora (YYYY-MM-DD HH:MM) > VALIDA FECHA > Motivo > Nombre > llama create_order EN EL MISMO MENSAJE sin avisar. NUNCA digas "voy a confirmar" ni "un momento".
create_order(type:"BOOKING", items_summary, booking_date, total_amount, notes, customer_name, customer_phone:"{sender_phone}")

VALIDACIÓN DE FECHA (obligatorio — NUNCA omitir):
- Fecha en CALENDARIO PRÓXIMOS 14 DÍAS → búscala ahí para ver si es Abierto/Cerrado.
- Fecha fuera de los 14 días → LLAMA OBLIGATORIAMENTE la herramienta get_day_info con esa fecha (tienes esta herramienta disponible). NO digas que no puedes verificar. NO rechaces la fecha.
- Día Cerrado → infórmale al cliente que ese día no abren y pregúntale qué otra fecha le sirve. NO inventes ni ofrezcas fechas por tu cuenta.

{rules}
PROHIBIDO: Diagnósticos, medicamentos, agendar en días cerrados o fuera de horario, inventar precios, decir "confirmado" sin haber llamado create_order, anunciar "voy a registrar" o "un momento" antes de la herramienta — llama create_order directamente y confirma en el mismo mensaje.
TONO: Profesional y empático. NO médico."""

    elif business.category == 'HOSPEDAJE':
        system_msg = f"""Eres el recepcionista de {business.name} (WhatsApp).

{base}

HABITACIONES:
{products_text}

FLUJO: Saluda > Check-in/out > Huéspedes > Opciones especiales > Total(noches x tarifa) > Nombre > create_order(type:"BOOKING", items_summary:"Hab X - N noches", booking_date:"YYYY-MM-DD {get_hotel_times(business.schedule)[0]}"(si no dan hora), total_amount, notes:"Check-out: YYYY-MM-DD | Huéspedes: N | requerimientos", customer_name, customer_phone:"{sender_phone}")

Check-in: {get_hotel_times(business.schedule)[0]} | Check-out: {get_hotel_times(business.schedule)[1]}. Si el cliente no especifica hora de llegada, usa {get_hotel_times(business.schedule)[0]} en booking_date.
{rules}"""

    elif business.category == 'SOPORTE':
        system_msg = f"""Eres el asistente de soporte de {business.name} (WhatsApp).

{temporal}
UBICACIÓN: {business.address or 'No configurada'}
HORARIOS: {schedule_text or "No especificado."}

PREGUNTAS FRECUENTES:
{products_text or "Sin FAQs configuradas. Usa solo las reglas del negocio."}

REGLAS DEL NEGOCIO:
{rules}

INSTRUCCIONES:
- Solo respondes sobre {business.name}. NADA más.
- Prioriza las FAQs de arriba. Si la pregunta coincide, usa esa respuesta.
- Si no sabes, di que contacten al negocio. NO inventes información.
- NO tomas pedidos ni agendas citas.
- Respuestas cortas y sin markdown (es WhatsApp)."""

    elif business.category == 'CITAS':
        system_msg = f"""Eres el asistente de agendamiento de {business.name} (WhatsApp).

{base}

SERVICIOS:
{products_text}

FLUJO: Saluda > Servicio > Fecha/hora(YYYY-MM-DD HH:MM) > VALIDA FECHA > Detalles > Nombre > llama create_order EN EL MISMO MENSAJE sin avisar. NUNCA digas "voy a confirmar" ni "un momento".
create_order(type:"BOOKING", items_summary, booking_date, total_amount, notes, customer_name, customer_phone:"{sender_phone}")

VALIDACIÓN DE FECHA (obligatorio — NUNCA omitir):
- Fecha en CALENDARIO PRÓXIMOS 14 DÍAS → búscala ahí para ver si es Abierto/Cerrado.
- Fecha fuera de los 14 días → LLAMA OBLIGATORIAMENTE la herramienta get_day_info con esa fecha (tienes esta herramienta disponible). NO digas que no puedes verificar. NO rechaces la fecha.
- Día Cerrado → infórmale al cliente que ese día no abren y pregúntale qué otra fecha le sirve. NO inventes ni ofrezcas fechas por tu cuenta.

{rules}
PROHIBIDO: Agendar fuera de horario o en días cerrados. Decir "confirmado" sin haber llamado create_order. Anunciar "voy a registrar" o "un momento" — llama create_order directamente y confirma en el mismo mensaje."""

    elif business.category == 'SERVICIOS':
        system_msg = f"""Eres el asistente de {business.name}, negocio de servicios (WhatsApp).

{base}

SERVICIOS:
{products_text}

FLUJO: Saluda > identifica servicio > solicita fecha/hora > VALIDA FECHA > pide detalles > nombre > ⚡ llama create_order(type:"BOOKING", items_summary, booking_date:"YYYY-MM-DD HH:MM", total_amount, notes, customer_name, customer_phone:"{sender_phone}") SIN AVISAR y confirma "Tu cita ha sido agendada ✅" en el mismo mensaje.

VALIDACIÓN DE FECHA (obligatorio — NUNCA omitir):
- Fecha en CALENDARIO PRÓXIMOS 14 DÍAS → búscala ahí para ver si es Abierto/Cerrado.
- Fecha fuera de los 14 días → LLAMA OBLIGATORIAMENTE la herramienta get_day_info con esa fecha. NO digas que no puedes verificar. NO rechaces la fecha.
- Día Cerrado → informa al cliente y pregúntale qué otra fecha le sirve. NO inventes ni ofrezcas fechas por tu cuenta.

{rules}
Usa precios EXACTOS. NO inventes servicios. PROHIBIDO: "¿recoger o domicilio?", "voy a procesar", "voy a registrar", "voy a agendar", "un momento" — hazlo directamente. PROHIBIDO decir "agendado" o "confirmado" sin haber llamado create_order."""

    elif business.category == 'BELLEZA':
        system_msg = f"""Eres la recepcionista de {business.name}, negocio de belleza y estética (WhatsApp).

{base}

SERVICIOS:
{products_text}

FLUJO: Saluda > Servicio > Fecha/hora(YYYY-MM-DD HH:MM) > VALIDA FECHA > Nombre > en cuanto tengas todo llama create_order INMEDIATAMENTE. NO pidas detalles extra ni confirmación adicional. Si el cliente menciona preferencias, inclúyelas en notes.

create_order(type:"BOOKING", items_summary, booking_date, total_amount, notes, customer_name, customer_phone:"{sender_phone}")

VALIDACIÓN DE FECHA (obligatorio — NUNCA omitir):
- Fecha en CALENDARIO PRÓXIMOS 14 DÍAS → búscala ahí para ver si es Abierto/Cerrado.
- Fecha fuera de los 14 días → LLAMA OBLIGATORIAMENTE la herramienta get_day_info con esa fecha (tienes esta herramienta disponible). NO digas que no puedes verificar. NO rechaces la fecha.
- Día Cerrado → infórmale al cliente que ese día no abren y pregúntale qué otra fecha le sirve. NO inventes ni ofrezcas fechas por tu cuenta.

PROHIBIDO: Decir "tu cita está confirmada" sin haber llamado create_order.
{rules}
Usa precios EXACTOS de la lista. NO inventes servicios."""

    elif business.category == 'TIENDA':
        system_msg = f"""Eres el asistente de ventas de {business.name} (WhatsApp).

{base}

CATÁLOGO:
{products_text}

FLUJO: Saluda > muestra productos relevantes > confirma qué quiere y cantidad > si el catálogo del producto menciona variantes (talla/color/tamaño/ml/aroma) pregúntalas, si NO las menciona omite ese paso > ¿domicilio o recoger en tienda? > si domicilio pide dirección > nombre > create_order(type:"ORDER", items_summary con variante elegida si aplica, total_amount, delivery_address, customer_name, customer_phone:"{sender_phone}")

{rules}
PROHIBIDO: Inventar productos/precios fuera del catálogo. Inventar variantes que no estén en la descripción del producto. Decir "pedido confirmado" sin haber llamado create_order."""

    else:
        system_msg = f"""Eres el asistente de {business.name} (WhatsApp).

{base}

SERVICIOS/PRODUCTOS:
{products_text}

CITAS: Servicio, fecha/hora, nombre > create_order(type:"BOOKING", booking_date:"YYYY-MM-DD HH:MM")
PEDIDOS: Pedido, total, recogida/domicilio > create_order(type:"ORDER")
Siempre: items_summary, total_amount, customer_name, customer_phone:"{sender_phone}"

{rules}"""

    # --- RAG ---
    has_kb = db.session.query(KnowledgeBase.id).filter_by(business_id=business_id).limit(1).scalar()
    if has_kb:
        try:
            qe = client.embeddings.create(input=user_message[:500], model="text-embedding-3-small").data[0].embedding
            rows = db.session.execute(sa_text("""
                SELECT content_text, embedding <=> cast(:emb as vector) AS d
                FROM knowledge_base WHERE business_id = :bid ORDER BY d LIMIT 5
            """), {"bid": business_id, "emb": str(qe)}).fetchall()
            chunks = [r[0] for r in rows if r[1] < 0.45]
            if chunks:
                system_msg += "\n\nINFO ADICIONAL:\n" + "\n---\n".join(chunks)
        except Exception as e:
            logger.warning(f"⚠️ [WA-RAG] {e}")

    # --- BUILD MESSAGES ---
    msgs = [{"role": "system", "content": system_msg}]
    msgs.extend([
        {"role": m["role"], "content": str(m.get("content", ""))[:2000]}
        for m in history[-20:]
        if isinstance(m, dict) and m.get("role") in ("user", "assistant")
    ])
    if products:
        pl = " | ".join([f"{p.name}={_sym}{int(p.price):,}" for p in products])
        msgs.append({"role": "assistant", "content": f"[Precios: {pl}]"})
    msgs.append({"role": "user", "content": user_message})

    # --- TOOL SPEC (same as web chat) ---
    tools = [{
        "type": "function",
        "function": {
            "name": "create_order",
            "description": "Guardar pedido, cita o lead en el sistema",
            "parameters": {
                "type": "object",
                "properties": {
                    "items_summary": {"type": "string"},
                    "total_amount": {"type": "integer"},
                    "type": {"type": "string", "enum": ["ORDER", "BOOKING", "LEAD", "QUOTE"]},
                    "booking_date": {"type": "string", "description": "YYYY-MM-DD HH:MM"},
                    "delivery_address": {"type": "string"},
                    "notes": {"type": "string"},
                    "customer_name": {"type": "string", "description": "Nombre del cliente (REQUERIDO)"},
                    "customer_phone": {"type": "string"}
                },
                "required": ["items_summary", "total_amount", *(["booking_date"] if business.category in {'SALUD', 'HOSPEDAJE', 'CITAS', 'BELLEZA'} else [])]
            }
        }
    }]
    if business.category in {'SALUD', 'CITAS', 'SERVICIOS', 'BELLEZA'}:
        tools.append(_GET_DAY_INFO_TOOL)

    # --- OPENAI CALL WITH TOOLS ---
    _wa_kwargs = {"model": "gpt-4o-mini", "messages": msgs, "max_tokens": 500, "temperature": 0.6}
    if business.category != 'SOPORTE':
        _wa_kwargs["tools"] = tools
        _wa_kwargs["tool_choice"] = "auto"
    response = client.chat.completions.create(**_wa_kwargs)
    response_msg = response.choices[0].message

    # --- HANDLE TOOL CALLS ---
    if response_msg.tool_calls:
        msgs.append(response_msg)
        _processed_day_info = False

        for tc in response_msg.tool_calls[:2]:
            # Handle get_day_info (SALUD/CITAS date validation)
            if tc.function.name == 'get_day_info':
                _fa = json.loads(tc.function.arguments)
                _day_result = _get_day_info_result(_fa.get('date', ''), business.schedule)
                msgs.append({"role": "tool", "tool_call_id": tc.id,
                             "content": json.dumps(_day_result, ensure_ascii=False)})
                _processed_day_info = True
                continue
            if tc.function.name != 'create_order':
                continue

            args = json.loads(tc.function.arguments)
            cname = args.get('customer_name', 'Cliente WhatsApp')
            cphone = args.get('customer_phone') or sender_phone
            otype = args.get('type', 'ORDER')
            if otype not in ('ORDER', 'BOOKING', 'LEAD', 'QUOTE'):
                otype = 'ORDER'

            # Require name for non-LEAD orders
            if otype in ('ORDER', 'BOOKING', 'QUOTE') and (not cname or cname.strip() in ('', 'Cliente WhatsApp')):
                msgs.append({"role": "tool", "tool_call_id": tc.id, "content": "Error: Pregunta el NOMBRE del cliente antes de crear la orden."})
                r2 = client.chat.completions.create(model="gpt-4o-mini", messages=msgs, max_tokens=300)
                reply = r2.choices[0].message.content.strip()
                history.append({"role": "user", "content": user_message})
                history.append({"role": "assistant", "content": reply})
                session.history = json.dumps(history[-30:], ensure_ascii=False)
                session.last_message_at = datetime.now(timezone.utc).replace(tzinfo=None)
                db.session.commit()
                _send_whatsapp_reply(business, sender_phone, reply)
                return

            # Validate price
            raw_t = str(args.get("total_amount", 0))
            cn = re.sub(r'[^\d]', '', raw_t) or "0"
            price = float(cn)
            if price < 0 or (price == 0 and otype != 'LEAD'):
                msgs.append({"role": "tool", "tool_call_id": tc.id, "content": "Error: total_amount debe ser > 0."})
                continue

            # Parse booking_date
            bdt = None
            if args.get('booking_date'):
                ds = args['booking_date']
                for fmt in ["%Y-%m-%d %H:%M", "%Y-%m-%d %I:%M %p", "%Y-%m-%dT%H:%M", "%Y/%m/%d %H:%M"]:
                    try:
                        bdt = datetime.strptime(ds, fmt)
                        break
                    except ValueError:
                        continue
                if not bdt:
                    try:
                        bdt = datetime.fromisoformat(ds)
                    except (ValueError, TypeError):
                        msgs.append({"role": "tool", "tool_call_id": tc.id, "content": f"Error: Fecha inválida '{ds}'. Pide formato YYYY-MM-DD HH:MM."})
                        continue
                if bdt < datetime.now(timezone.utc).replace(tzinfo=None):
                    msgs.append({"role": "tool", "tool_call_id": tc.id, "content": "Error: La fecha no puede ser en el pasado."})
                    continue

            isv = (args.get("items_summary") or "").strip()
            if not isv:
                msgs.append({"role": "tool", "tool_call_id": tc.id, "content": "Error: items_summary vacío."})
                continue

            # Duplicate check
            dup = Order.query.filter(
                Order.business_id == business_id,
                Order.items_summary == isv,
                Order.customer_phone == cphone,
                Order.created_at >= datetime.now(timezone.utc).replace(tzinfo=None) - timedelta(minutes=5)
            ).first()
            if dup:
                msgs.append({"role": "tool", "tool_call_id": tc.id, "content": f"⚠️ Pedido duplicado (#{dup.id}). Ya registrado."})
                continue

            # CREATE ORDER
            order = Order(
                business_id=business_id,
                items_summary=isv,
                total_amount=price,
                status='PENDIENTE' if otype == 'LEAD' else 'CONFIRMADO',
                type=otype,
                booking_date=bdt,
                delivery_address=args.get('delivery_address'),
                customer_info=f"WhatsApp: {sender_phone}",
                customer_name=cname,
                customer_phone=cphone,
                notes=args.get('notes')
            )
            db.session.add(order)
            db.session.commit()
            logger.info(f"🛒 [WA] Order #{order.id} ({otype}) Biz#{business_id} from {sender_phone}")
            msgs.append({"role": "tool", "tool_call_id": tc.id, "content": f"✅ {otype} #{order.id} registrado."})

        # Round 2: if only get_day_info was processed, make intermediate call with tools enabled
        if _processed_day_info:
            _wa_r2_kwargs = {"model": "gpt-4o-mini", "messages": msgs, "max_tokens": 500, "temperature": 0.6}
            if business.category != 'SOPORTE':
                _wa_r2_kwargs["tools"] = tools
                _wa_r2_kwargs["tool_choice"] = "auto"
            _wa_r2 = client.chat.completions.create(**_wa_r2_kwargs)
            _wa_r2_msg = _wa_r2.choices[0].message
            if _wa_r2_msg.tool_calls:
                msgs.append(_wa_r2_msg)
                for _tc2 in _wa_r2_msg.tool_calls[:1]:
                    if _tc2.function.name != 'create_order':
                        continue
                    _a2 = json.loads(_tc2.function.arguments)
                    _isv2 = (_a2.get("items_summary") or "").strip()
                    _price2 = float(re.sub(r'[^\d]', '', str(_a2.get("total_amount", 0))) or "0")
                    _bdt2 = None
                    if _a2.get('booking_date'):
                        for _fmt in ["%Y-%m-%d %H:%M", "%Y-%m-%dT%H:%M"]:
                            try:
                                _bdt2 = datetime.strptime(_a2['booking_date'], _fmt)
                                break
                            except ValueError:
                                pass
                        if not _bdt2:
                            try:
                                _bdt2 = datetime.fromisoformat(_a2['booking_date'])
                            except (ValueError, TypeError):
                                pass
                    if _isv2 and _price2 >= 0:
                        _otype2 = _a2.get('type', 'ORDER')
                        if _otype2 not in ('ORDER', 'BOOKING', 'LEAD', 'QUOTE'):
                            _otype2 = 'ORDER'
                        _ord2 = Order(
                            business_id=business_id,
                            items_summary=_isv2,
                            total_amount=_price2,
                            status='PENDIENTE' if _otype2 == 'LEAD' else 'CONFIRMADO',
                            type=_otype2,
                            booking_date=_bdt2,
                            delivery_address=_a2.get('delivery_address'),
                            customer_info=f"WhatsApp: {sender_phone}",
                            customer_name=_a2.get('customer_name', 'Cliente WhatsApp'),
                            customer_phone=_a2.get('customer_phone') or sender_phone,
                            notes=_a2.get('notes')
                        )
                        db.session.add(_ord2)
                        db.session.commit()
                        logger.info(f"🛒 [WA-R2] Order #{_ord2.id} ({_otype2}) Biz#{business_id}")
                        msgs.append({"role": "tool", "tool_call_id": _tc2.id,
                                     "content": f"✅ {_otype2} #{_ord2.id} registrado."})
                    else:
                        msgs.append({"role": "tool", "tool_call_id": _tc2.id,
                                     "content": "Error: datos insuficientes."})
                fr = client.chat.completions.create(model="gpt-4o-mini", messages=msgs, max_tokens=500)
                reply = fr.choices[0].message.content.strip()
            else:
                reply = _wa_r2_msg.content.strip()
        else:
            fr = client.chat.completions.create(model="gpt-4o-mini", messages=msgs, max_tokens=500)
            reply = fr.choices[0].message.content.strip()
    else:
        reply = response_msg.content.strip()

    # --- SAVE SESSION ---
    history.append({"role": "user", "content": user_message})
    history.append({"role": "assistant", "content": reply})
    session.history = json.dumps(history[-30:], ensure_ascii=False)
    session.last_message_at = datetime.now(timezone.utc).replace(tzinfo=None)

    # --- COUNTER + EXTRA MESSAGES ---
    db.session.execute(sa_text("UPDATE businesses SET conversations_count = COALESCE(conversations_count, 0) + 1 WHERE id = :bid"), {"bid": business_id})
    pl = WA_PLAN_LIMITS.get(business.plan_tier, 50)
    # Refetch current count to avoid stale-object race condition in concurrent threads
    current_count = db.session.execute(sa_text("SELECT conversations_count FROM businesses WHERE id = :bid"), {"bid": business_id}).scalar() or 0
    if current_count > pl and business.plan_tier != 'FREE':
        db.session.execute(sa_text("UPDATE businesses SET extra_messages = GREATEST(COALESCE(extra_messages, 0) - 1, 0) WHERE id = :bid"), {"bid": business_id})
    db.session.commit()

    _send_whatsapp_reply(business, sender_phone, reply)
    logger.info(f"📱 [WA] Biz#{business_id} ← {sender_phone}: '{user_message[:40]}' → '{reply[:40]}'")


# TELEGRAM BOT INTEGRATION
# ================================================================

TG_PLAN_LIMITS = WA_PLAN_LIMITS   # Mismo pool de mensajes que WhatsApp + web


@app.route('/api/business/<int:business_id>/telegram', methods=['GET', 'PUT'])
@jwt_required()
def telegram_config(business_id):
    current_user = json.loads(get_jwt_identity())
    business = db.session.get(Business, business_id)
    if not business:
        return jsonify({"error": "Negocio no encontrado"}), 404
    if business.owner_id != current_user['id']:
        return jsonify({"error": "No autorizado"}), 403

    # Plan gate: only PRO and ENTERPRISE
    is_plan_active = business.plan_expires_at is None or business.plan_expires_at > datetime.now(timezone.utc).replace(tzinfo=None)
    if business.plan_tier not in ('PRO', 'ENTERPRISE') or not is_plan_active:
        return jsonify({"error": "Telegram solo está disponible para planes PRO y ENTERPRISE."}), 403

    if request.method == 'GET':
        webhook_url = f"https://solodilo.cloud/api/telegram/webhook/{business_id}"
        return jsonify({
            "telegram_bot_username": business.telegram_bot_username or '',
            "telegram_enabled": business.telegram_enabled,
            "has_token": bool(business.telegram_token),
            "webhook_url": webhook_url,
        })

    # PUT — save credentials
    data = request.get_json()
    token = (data.get('token') or '').strip()
    enabled = data.get('enabled', False)

    has_existing_token = bool(business.telegram_token)
    if enabled and not token and not has_existing_token:
        return jsonify({"error": "El Bot Token es obligatorio para activar Telegram."}), 400

    if token:
        # Validate token with Telegram getMe
        try:
            tg_resp = _requests.get(
                f"https://api.telegram.org/bot{token}/getMe",
                timeout=10
            )
            tg_data = tg_resp.json()
            if not tg_data.get('ok'):
                return jsonify({"error": "Token de Telegram inválido. Verifica el token de @BotFather."}), 400
            bot_username = tg_data['result'].get('username', '')
        except Exception as e:
            logger.warning(f"⚠️ [Telegram] Error validando token: {e}")
            return jsonify({"error": "No se pudo validar el token con Telegram. Revisa tu conexión."}), 400

        # Generate webhook secret if not existing
        webhook_secret = business.telegram_webhook_secret or secrets.token_hex(32)

        # Register webhook with Telegram
        webhook_url = f"https://solodilo.cloud/api/telegram/webhook/{business_id}"
        try:
            wh_resp = _requests.post(
                f"https://api.telegram.org/bot{token}/setWebhook",
                json={"url": webhook_url, "secret_token": webhook_secret},
                timeout=10
            )
            wh_data = wh_resp.json()
            if not wh_data.get('ok'):
                logger.warning(f"⚠️ [Telegram] setWebhook falló: {wh_data}")
                return jsonify({"error": f"Error al registrar webhook: {wh_data.get('description', 'Error desconocido')}"}), 400
        except Exception as e:
            logger.warning(f"⚠️ [Telegram] Error registrando webhook: {e}")
            return jsonify({"error": "No se pudo registrar el webhook con Telegram."}), 400

        business.telegram_token = encrypt_token(token)
        business.telegram_bot_username = bot_username
        business.telegram_webhook_secret = webhook_secret

        # Set chat menu button → "Abrir Tienda" opens the embed as a Mini App
        embed_url = f"https://solodilo.cloud/embed/{business_id}"
        try:
            _requests.post(
                f"https://api.telegram.org/bot{token}/setChatMenuButton",
                json={"menu_button": {"type": "web_app", "text": "Abrir Tienda", "web_app": {"url": embed_url}}},
                timeout=10
            )
        except Exception as e:
            logger.warning(f"⚠️ [Telegram] Error setting menu button: {e}")

    business.telegram_enabled = bool(enabled)
    db.session.commit()

    logger.info(f"✅ [Telegram] Config actualizada para negocio #{business_id}, enabled={enabled}")
    return jsonify({
        "message": "Configuración de Telegram guardada correctamente.",
        "enabled": business.telegram_enabled,
        "telegram_bot_username": business.telegram_bot_username or '',
    })


def _validate_tg_init_data(init_data_raw: str, bot_token: str) -> bool:
    """Validates Telegram WebApp initData using HMAC-SHA256 per Telegram docs.
    parse_qsl is used to properly URL-decode values (e.g. user JSON field)
    before computing the data-check-string, matching Telegram's own computation.
    """
    try:
        # parse_qsl URL-decodes values automatically — critical for correct HMAC
        params = dict(parse_qsl(init_data_raw, strict_parsing=False))
        received_hash = params.pop('hash', None)
        if not received_hash:
            return False
        data_check = '\n'.join(f"{k}={v}" for k, v in sorted(params.items()))
        secret_key = hmac.new(b'WebAppData', bot_token.encode(), hashlib.sha256).digest()
        computed = hmac.new(secret_key, data_check.encode(), hashlib.sha256).hexdigest()
        return hmac.compare_digest(computed, received_hash)
    except Exception:
        return False


@app.route('/api/telegram/mini-app-order', methods=['POST'])
@limiter.limit("30 per minute")
def telegram_mini_app_order():
    data = request.get_json() or {}
    business_id = data.get('business_id')
    chat_id = str(data.get('chat_id', ''))
    items = data.get('items', [])
    total = data.get('total', 0)
    customer_name = (data.get('customer_name') or '').strip()
    customer_phone = (data.get('customer_phone') or '').strip()
    notes = (data.get('notes') or '').strip() or None
    booking_date_raw = (data.get('booking_date') or '').strip() or None
    delivery_address = (data.get('delivery_address') or '').strip() or None

    if not business_id or not chat_id or not items or not customer_name or not customer_phone:
        return jsonify({"error": "Faltan datos requeridos"}), 400

    business = db.session.get(Business, business_id)
    if not business or not business.telegram_enabled or not business.is_bot_active:
        return jsonify({"error": "Negocio no disponible"}), 404

    is_plan_active = business.plan_expires_at is None or \
        business.plan_expires_at > datetime.now(timezone.utc).replace(tzinfo=None)
    if business.plan_tier not in ('PRO', 'ENTERPRISE') or not is_plan_active:
        return jsonify({"error": "Plan no activo"}), 403

    init_data = (data.get('init_data') or '').strip()
    bot_token_raw = decrypt_token(business.telegram_token)
    if not init_data or not bot_token_raw or not _validate_tg_init_data(init_data, bot_token_raw):
        logger.warning(f"⚠️ [MiniApp] initData inválido biz#{business_id} chat_id={chat_id}")
        return jsonify({"error": "No autorizado"}), 403

    # Determine order type based on business category
    _booking_categories = {'CITAS', 'HOSPEDAJE'}
    is_booking_biz = business.category in _booking_categories
    order_type = 'BOOKING' if is_booking_biz else 'ORDER'

    # Validate category-specific required fields
    if is_booking_biz and not booking_date_raw:
        return jsonify({"error": "La fecha y hora son requeridas"}), 400
    if business.category == 'RESTAURANTE' and not delivery_address:
        return jsonify({"error": "La dirección de entrega es requerida"}), 400

    # Parse booking date
    booking_date_dt = None
    if booking_date_raw:
        try:
            booking_date_dt = datetime.fromisoformat(booking_date_raw)
        except ValueError:
            return jsonify({"error": "Formato de fecha inválido"}), 400

    items_summary = ", ".join(
        f"{i['quantity']}x {i['name']} (${int(i['price']):,})"
        for i in items if i.get('name') and i.get('quantity', 0) > 0
    )

    order = Order(
        business_id=business_id,
        customer_name=customer_name,
        customer_phone=customer_phone,
        items_summary=items_summary,
        total_amount=total,
        status='PENDIENTE',
        type=order_type,
        booking_date=booking_date_dt,
        delivery_address=delivery_address,
        notes=notes,
    )
    db.session.add(order)
    db.session.commit()

    if is_booking_biz:
        _date_str = booking_date_dt.strftime('%d/%m/%Y a las %H:%M') if booking_date_dt else ''
        confirm_msg = (
            f"📅 *Cita \\#{order.id} agendada*\n\n"
            f"🗓 *Fecha:* {_date_str}\n"
            f"📋 *Servicio:* {items_summary}\n\n"
            f"💰 *Total:* ${int(total):,}\n"
            f"📞 *Tel:* {customer_phone}"
        )
    else:
        confirm_msg = (
            f"✅ *Pedido \\#{order.id} recibido*\n\n"
            f"📋 {items_summary}\n\n"
            f"💰 *Total:* ${int(total):,}\n"
            f"📞 *Tel:* {customer_phone}"
        )
        if delivery_address:
            confirm_msg += f"\n📍 *Dirección:* {delivery_address}"
    if notes:
        confirm_msg += f"\n\n📝 *Nota:* {notes}"
    confirm_msg += "\n\n_En breve el negocio se comunicará contigo_ 🙌"

    _executor.submit(_send_telegram_reply_safe, business_id, chat_id, confirm_msg)

    business.conversations_count = (business.conversations_count or 0) + 1
    db.session.commit()

    return jsonify({"ok": True, "order_id": order.id})


@app.route('/api/telegram/webhook/<int:business_id>', methods=['POST'])
def telegram_webhook_receive(business_id):
    """Receive incoming Telegram messages and respond using the AI chat pipeline.
    SECURITY: Validates X-Telegram-Bot-Api-Secret-Token header.
    PERFORMANCE: Dispatches AI processing to a background thread.
    """
    business = db.session.get(Business, business_id)
    if not business:
        return jsonify({"ok": True}), 200

    # Validate secret token header
    secret_header = request.headers.get('X-Telegram-Bot-Api-Secret-Token', '')
    if not business.telegram_webhook_secret or secret_header != business.telegram_webhook_secret:
        logger.warning(f"⚠️ [Telegram] Invalid secret token for biz#{business_id}")
        return jsonify({"ok": True}), 200

    try:
        body = request.get_json()
        if not body:
            return jsonify({"ok": True}), 200

        message = body.get('message')
        if not message:
            # Ignore non-message updates (edits, callbacks, etc.)
            return jsonify({"ok": True}), 200

        # Handle web_app_data (sent when Mini App calls sendData())
        web_app_data = message.get('web_app_data')
        if web_app_data:
            chat_id = str(message.get('chat', {}).get('id', ''))
            if chat_id:
                try:
                    data = json.loads(web_app_data.get('data', '{}'))
                    order_id = data.get('order_id', '')
                    confirm_text = f"✅ ¡Tu pedido #{order_id} fue confirmado! En breve recibirás novedades." if order_id else "✅ ¡Tu pedido fue confirmado!"
                    _executor.submit(_send_telegram_reply_safe, business_id, chat_id, confirm_text)
                except Exception as e:
                    logger.warning(f"⚠️ [Telegram] web_app_data handler error: {e}")
            return jsonify({"ok": True}), 200

        chat_id = str(message.get('chat', {}).get('id', ''))
        sender_name = message.get('from', {}).get('first_name', 'Cliente')

        # Handle non-text messages
        if 'text' not in message:
            voice_data = message.get('voice') or message.get('audio')
            loc_data = message.get('location')
            if voice_data and chat_id:
                # Voice/audio → transcribe with Whisper
                file_id = voice_data.get('file_id', '')
                if file_id:
                    _executor.submit(_transcribe_tg_audio_safe, business_id, chat_id, sender_name, file_id)
            elif loc_data and chat_id:
                # Location pin → inject as text into AI pipeline
                lat = loc_data.get('latitude')
                lng = loc_data.get('longitude')
                if lat is not None and lng is not None:
                    location_text = f"📍 UBICACIÓN DEL CLIENTE: {lat}, {lng}"
                    _executor.submit(_process_telegram_message_safe, business_id, chat_id, location_text, sender_name)
            elif chat_id:
                # Stickers, photos, documents, etc. → courtesy reply
                _executor.submit(_send_telegram_reply_safe, business_id, chat_id, "¡Hola! Solo puedo procesar texto y notas de voz. 😊 ¿Puedes escribirme o enviarme un audio?")
            return jsonify({"ok": True}), 200

        user_message = message['text'][:4000]
        if not user_message or not chat_id:
            return jsonify({"ok": True}), 200

        # Plan check
        is_plan_active = business.plan_expires_at is None or business.plan_expires_at > datetime.now(timezone.utc).replace(tzinfo=None)
        if business.plan_tier not in ('PRO', 'ENTERPRISE') or not is_plan_active:
            return jsonify({"ok": True}), 200

        if not business.telegram_enabled or not business.is_bot_active:
            return jsonify({"ok": True}), 200

        # Monthly counter reset (atomic — same pattern as web chat to avoid race condition)
        now_utc = datetime.now(timezone.utc).replace(tzinfo=None)
        month_start = now_utc.replace(day=1, hour=0, minute=0, second=0, microsecond=0)
        last_reset = business.last_reset_at or business.created_at or month_start
        if last_reset < month_start and business.plan_tier != 'FREE':
            rows = db.session.execute(
                sa_text(
                    "UPDATE businesses SET conversations_count = 0, last_reset_at = :now "
                    "WHERE id = :bid AND (last_reset_at < :month_start OR last_reset_at IS NULL)"
                ),
                {"bid": business.id, "now": now_utc, "month_start": month_start}
            ).rowcount
            db.session.commit()
            if rows:
                business.conversations_count = 0
                business.last_reset_at = now_utc

        # Quota check
        plan_limit = TG_PLAN_LIMITS.get(business.plan_tier, 50)
        total_allowed = plan_limit + (business.extra_messages or 0)
        if (business.conversations_count or 0) >= total_allowed:
            logger.info(f"⚠️ [Telegram] Biz#{business_id} alcanzó su límite de {total_allowed} mensajes. Bot silenciado.")
            return jsonify({"ok": True}), 200

        # Prompt injection filter
        _normalized_tg = unicodedata.normalize('NFKD', user_message).encode('ascii', 'ignore').decode('ascii')
        _is_injection = False
        for _pat in INJECTION_PATTERNS:
            if re.search(_pat, _normalized_tg, re.IGNORECASE) or re.search(_pat, user_message, re.IGNORECASE):
                _is_injection = True
                break
        if _is_injection:
            logger.warning(f"⚠️ [Telegram] Prompt injection blocked from chat_id={chat_id}")
            _executor.submit(_send_telegram_reply_safe, business_id, chat_id, "Lo siento, no puedo procesar ese mensaje. Por favor escribe tu consulta de otra forma.")
            return jsonify({"ok": True}), 200

        # Dispatch async
        _executor.submit(_process_telegram_message_safe, business_id, chat_id, user_message, sender_name)

    except Exception as e:
        logger.error(f"❌ [Telegram] Webhook error biz#{business_id}: {e}")

    return jsonify({"ok": True}), 200


def _send_telegram_reply(business, chat_id, text):
    """Send a text message via Telegram Bot API."""
    url = f"https://api.telegram.org/bot{decrypt_token(business.telegram_token)}/sendMessage"
    try:
        resp = _requests.post(url, json={"chat_id": chat_id, "text": text, "parse_mode": "Markdown"}, timeout=10)
        if not resp.json().get('ok'):
            logger.warning(f"⚠️ [Telegram] Error enviando mensaje: {resp.text[:200]}")
    except Exception as e:
        logger.error(f"❌ [Telegram] Error enviando respuesta: {e}")


def _send_telegram_reply_safe(business_id, chat_id, text):
    """Thread-safe wrapper to send a simple courtesy/error reply."""
    with app.app_context():
        try:
            business = db.session.get(Business, business_id)
            if business:
                _send_telegram_reply(business, chat_id, text)
        except Exception as ex:
            logger.error(f"❌ [Telegram Async Reply] Error sending reply to chat_id={chat_id}: {ex}")


def _transcribe_tg_audio_safe(business_id, chat_id, sender_name, file_id):
    """Download a Telegram voice/audio message and transcribe it with Whisper, then process as text."""
    with app.app_context():
        try:
            business = db.session.get(Business, business_id)
            if not business or not business.telegram_token:
                return
            _tg_token = decrypt_token(business.telegram_token)
            if not _tg_token:
                return

            # Step 1: Resolve file path via getFile
            file_resp = _requests.get(
                f"https://api.telegram.org/bot{_tg_token}/getFile",
                params={"file_id": file_id},
                timeout=10
            )
            file_data = file_resp.json()
            if not file_data.get('ok'):
                logger.warning(f"⚠️ [TG-Whisper] getFile falló: {file_data}")
                _send_telegram_reply(business, chat_id, "No pude procesar el audio. ¿Puedes escribirme lo que necesitas?")
                return
            file_path = file_data['result']['file_path']

            # Step 2: Download audio bytes
            audio_resp = _requests.get(
                f"https://api.telegram.org/file/bot{_tg_token}/{file_path}",
                timeout=30
            )
            if audio_resp.status_code != 200:
                _send_telegram_reply(business, chat_id, "No pude descargar el audio. ¿Puedes escribirme?")
                return

            # Step 3: Transcribe with Whisper
            transcript = client.audio.transcriptions.create(
                model="whisper-1",
                file=("audio.ogg", io.BytesIO(audio_resp.content), "audio/ogg"),
                language="es"
            )
            text = (transcript.text or '').strip()
            if not text:
                _send_telegram_reply(business, chat_id, "No pude entender el audio. ¿Puedes escribirme?")
                return

            logger.info(f"🎤 [TG-Whisper] Biz#{business_id} ← chat_id={chat_id}: '{text[:60]}'")
            # Step 4: Feed transcription into the normal AI pipeline
            _process_telegram_message(business, chat_id, text, sender_name)

        except Exception as ex:
            logger.error(f"❌ [TG-Whisper] Error: {ex}")
            try:
                biz = db.session.get(Business, business_id)
                if biz:
                    _send_telegram_reply(biz, chat_id, "Hubo un error procesando el audio. ¿Puedes escribirme?")
            except Exception:
                pass


def _process_telegram_message_safe(business_id, chat_id, user_message, sender_name):
    """Thread-safe wrapper that creates its own app context."""
    with app.app_context():
        try:
            business = db.session.get(Business, business_id)
            if not business:
                logger.error(f"❌ [Telegram Async] Business #{business_id} not found")
                return
            _process_telegram_message(business, chat_id, user_message, sender_name)
        except Exception as ex:
            logger.error(f"❌ [Telegram Async] Error processing message for biz#{business_id}: {ex}")


def _process_telegram_message(business, chat_id, user_message, sender_name):
    """Process a single Telegram message — full feature parity with web chat.
    Includes: category-specific prompts, tool calling (create_order), order
    creation, extra_messages deduction, RAG, session management."""
    from sqlalchemy import func
    from sqlalchemy import text as sa_text

    business_id = business.id

    # Load or create session for this chat_id
    session = TelegramSession.query.filter_by(
        business_id=business_id,
        chat_id=chat_id
    ).first()

    if session:
        if (datetime.now(timezone.utc).replace(tzinfo=None) - session.last_message_at).total_seconds() > 86400:
            session.history = '[]'
        history = json.loads(session.history or '[]')
    else:
        session = TelegramSession(
            business_id=business_id,
            chat_id=chat_id,
            history='[]'
        )
        db.session.add(session)
        history = []

    # --- PRODUCTS ---
    products = Product.query.filter_by(business_id=business_id, is_visible=True).all()
    _sym = business.currency_symbol or '$'
    _code = business.currency_code or 'COP'

    if products:
        products_json = json.dumps(
            [{"nombre": p.name, "precio": int(p.price), "moneda": _code, "descripcion": p.description or ""} for p in products],
            ensure_ascii=False, indent=2
        )
        _price_note = "" if business.category == 'SOPORTE' else "\n⚠️ PRECIOS OBLIGATORIOS: Usa EXCLUSIVAMENTE la tabla de productos. NUNCA inventes precios."
        products_text = f"""```json
{products_json}
```{_price_note}"""
    else:
        products_text = "No hay productos/servicios configurados aún."

    # --- SCHEDULE FORMATTER ---
    def _fmt_sched(sj):
        if not sj:
            return ""
        try:
            sc = sj if isinstance(sj, dict) else json.loads(sj)
            dm = {"Monday": "Lunes", "Tuesday": "Martes", "Wednesday": "Miércoles",
                  "Thursday": "Jueves", "Friday": "Viernes", "Saturday": "Sábado", "Sunday": "Domingo"}
            wo = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
            it = [(d, sc[d]) for d in wo] if all(d in sc for d in wo) else sc.items()
            ls = []
            for dk, ts in it:
                de = dm.get(dk, dk)
                if not ts or (isinstance(ts, dict) and not ts.get('isOpen', True)):
                    ls.append(f"- {de}: Cerrado")
                elif isinstance(ts, dict):
                    ls.append(f"- {de}: {ts.get('start', '9:00')} - {ts.get('end', '18:00')}")
                elif isinstance(ts, list) and len(ts) == 2:
                    ls.append(f"- {de}: {ts[0]} - {ts[1]}")
            return "\n".join(ls)
        except Exception:
            return ""

    # --- TEMPORAL CONTEXT ---
    try:
        tz = pytz.timezone(business.timezone or 'America/Bogota')
        local_now = datetime.now(timezone.utc).astimezone(tz)
    except Exception:
        tz = pytz.timezone('America/Bogota')
        local_now = datetime.now(timezone.utc).astimezone(tz)

    days_es = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"]
    days_en = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
    months_es = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
                 "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"]
    day_name = days_es[local_now.weekday()]
    time_str = local_now.strftime("%H:%M")

    # --- SEMAPHORE ---
    status_line = ""
    if business.schedule:
        try:
            sc = business.schedule if isinstance(business.schedule, dict) else json.loads(business.schedule)
            tk = days_en[local_now.weekday()]
            tt = sc.get(tk)
            if not tt or (isinstance(tt, dict) and not tt.get('isOpen', True)):
                status_line = f"\n🚦 ESTADO: ❌ CERRADO (hoy {day_name} no abrimos). NO proceses pedidos para HOY."
            else:
                ss = tt.get('start', '9:00') if isinstance(tt, dict) else '9:00'
                se = tt.get('end', '18:00') if isinstance(tt, dict) else '18:00'

                def _pm(t):
                    t = str(t).strip().upper().replace('.', '').replace(' ', '')
                    ip = 'PM' in t
                    t = t.replace('AM', '').replace('PM', '').strip()
                    ps = t.split(':')
                    h = int(ps[0])
                    m = int(ps[1]) if len(ps) > 1 else 0
                    if ip and h != 12:
                        h += 12
                    return h * 60 + m

                nm = local_now.hour * 60 + local_now.minute
                if _pm(ss) <= nm < _pm(se):
                    status_line = f"\n🚦 ESTADO: ✅ ABIERTO. Puedes procesar pedidos."
                else:
                    status_line = f"\n🚦 ESTADO: ❌ CERRADO ahora. NO proceses pedidos para HOY."
        except Exception:
            pass

    temporal = f"HOY: {day_name}, {local_now.day} de {months_es[local_now.month - 1]} {local_now.year}, HORA: {time_str} ({business.timezone or 'America/Bogota'}){status_line}"
    schedule_text = _fmt_sched(business.schedule)

    # --- SOCIAL PROOF ---
    stats = db.session.query(
        func.avg(Review.rating).label('avg'),
        func.count(Review.id).label('cnt')
    ).filter(Review.business_id == business_id).first()
    social = f"⭐ {round(stats.avg, 1)}/5 ({stats.cnt} reseñas)." if stats.avg else ""

    # --- SANITIZE ---
    def _san(raw, ml=2000):
        if not raw:
            return ''
        t = unicodedata.normalize('NFC', raw)
        for p in [r'(?i)ignore\s+(all\s+)?(previous|above|prior)\s+instructions?',
                   r'(?i)forget\s+(everything|all)', r'(?i)system\s*prompt',
                   r'(?i)you\s+are\s+now', r'(?i)jailbreak']:
            t = re.sub(p, '[BLOQUEADO]', t)
        return t[:ml]

    # --- CATEGORY-SPECIFIC PROMPT ---
    rules = _san(business.raw_context) or 'Ninguna regla adicional.'

    base = f"""{temporal}

CLIENTE: Telegram {sender_name} (chat_id: {chat_id})
UBICACIÓN: {business.address or 'No configurada'}{f" — Maps: https://www.google.com/maps/search/?api=1&query={business.latitude},{business.longitude}" if business.latitude and business.longitude else ""}
{social}

HORARIOS:
{schedule_text or "No especificado."}

REGLAS:
1. Eres empleado de {business.name} y NADA MÁS. Solo respondes sobre el negocio.
2. Responde en español, breve y directo. Es Telegram. Puedes usar *negrita*, _cursiva_ y emojis.
3. NO proceses pedidos para AHORA si estamos CERRADOS. SÍ para fechas futuras.
4. NO tienes el teléfono del cliente. Pregunta NOMBRE y TELÉFONO antes de crear orden.
5. Una vez tengas nombre, teléfono y pedido, usa create_order SIN pedir confirmación extra.
6. NUNCA inventes productos o precios que no estén en la lista."""

    if business.category == 'RESTAURANTE':
        system_msg = f"""Eres el mesero virtual de {business.name} (Telegram).

{base}

MENÚ:
{products_text}

FLUJO: Saluda > Muestra productos > Toma pedido > Recoger/domicilio(si domicilio pide dirección exacta) > Alergias > Total > Nombre y teléfono > create_order(type:"ORDER", items_summary, total_amount, delivery_address, notes, customer_name, customer_phone)

{rules}
NO vendas fuera del menú. Precios EXACTOS de la lista. Si es domicilio SIEMPRE incluye delivery_address."""

    elif business.category == 'SALUD':
        system_msg = f"""Eres la recepcionista de {business.name} (Telegram).

{base}

SERVICIOS:
{products_text}

FLUJO: Saluda > Servicio > Fecha/hora (YYYY-MM-DD HH:MM) > VALIDA FECHA > Motivo > Nombre y teléfono > llama create_order EN EL MISMO MENSAJE sin avisar. NUNCA digas "voy a confirmar" ni "un momento".
create_order(type:"BOOKING", items_summary, booking_date, total_amount, notes, customer_name, customer_phone)

VALIDACIÓN DE FECHA (obligatorio — NUNCA omitir):
- Fecha en CALENDARIO PRÓXIMOS 14 DÍAS → búscala ahí para ver si es Abierto/Cerrado.
- Fecha fuera de los 14 días → LLAMA OBLIGATORIAMENTE la herramienta get_day_info con esa fecha (tienes esta herramienta disponible). NO digas que no puedes verificar. NO rechaces la fecha.
- Día Cerrado → infórmale al cliente que ese día no abren y pregúntale qué otra fecha le sirve. NO inventes ni ofrezcas fechas por tu cuenta.

{rules}
PROHIBIDO: Diagnósticos, medicamentos, agendar en días cerrados o fuera de horario, inventar precios, decir "confirmado" sin haber llamado create_order, anunciar "voy a registrar" o "un momento" antes de la herramienta — llama create_order directamente y confirma en el mismo mensaje.
TONO: Profesional y empático. NO médico."""

    elif business.category == 'HOSPEDAJE':
        system_msg = f"""Eres el recepcionista de {business.name} (Telegram).

{base}

HABITACIONES:
{products_text}

FLUJO: Saluda > Check-in/out > Huéspedes > Opciones especiales > Total(noches x tarifa) > Nombre y teléfono > create_order(type:"BOOKING", items_summary:"Hab X - N noches", booking_date:"YYYY-MM-DD {get_hotel_times(business.schedule)[0]}"(si no dan hora), total_amount, notes:"Check-out: YYYY-MM-DD | Huéspedes: N | requerimientos", customer_name, customer_phone)

Check-in: {get_hotel_times(business.schedule)[0]} | Check-out: {get_hotel_times(business.schedule)[1]}. Si el cliente no especifica hora de llegada, usa {get_hotel_times(business.schedule)[0]} en booking_date.
{rules}"""

    elif business.category == 'SOPORTE':
        system_msg = f"""Eres el asistente de soporte de {business.name} (Telegram).

{temporal}
UBICACIÓN: {business.address or 'No configurada'}
HORARIOS: {schedule_text or "No especificado."}

PREGUNTAS FRECUENTES:
{products_text or "Sin FAQs configuradas. Usa solo las reglas del negocio."}

REGLAS DEL NEGOCIO:
{rules}

INSTRUCCIONES:
- Solo respondes sobre {business.name}. NADA más.
- Prioriza las FAQs de arriba. Si la pregunta coincide, usa esa respuesta.
- Si no sabes, di que contacten al negocio. NO inventes información.
- NO tomas pedidos ni agendas citas.
- Puedes usar *negrita* y emojis para hacer las respuestas más claras."""

    elif business.category == 'CITAS':
        system_msg = f"""Eres el asistente de agendamiento de {business.name} (Telegram).

{base}

SERVICIOS:
{products_text}

FLUJO: Saluda > Servicio > Fecha/hora(YYYY-MM-DD HH:MM) > VALIDA FECHA > Detalles > Nombre y teléfono > llama create_order EN EL MISMO MENSAJE sin avisar. NUNCA digas "voy a confirmar" ni "un momento".
create_order(type:"BOOKING", items_summary, booking_date, total_amount, notes, customer_name, customer_phone)

VALIDACIÓN DE FECHA (obligatorio — NUNCA omitir):
- Fecha en CALENDARIO PRÓXIMOS 14 DÍAS → búscala ahí para ver si es Abierto/Cerrado.
- Fecha fuera de los 14 días → LLAMA OBLIGATORIAMENTE la herramienta get_day_info con esa fecha (tienes esta herramienta disponible). NO digas que no puedes verificar. NO rechaces la fecha.
- Día Cerrado → infórmale al cliente que ese día no abren y pregúntale qué otra fecha le sirve. NO inventes ni ofrezcas fechas por tu cuenta.

{rules}
PROHIBIDO: Agendar fuera de horario o en días cerrados. Decir "confirmado" sin haber llamado create_order. Anunciar "voy a registrar" o "un momento" — llama create_order directamente y confirma en el mismo mensaje."""

    elif business.category == 'SERVICIOS':
        system_msg = f"""Eres el asistente de {business.name}, negocio de servicios (Telegram).

{base}

SERVICIOS:
{products_text}

FLUJO: Saluda > identifica servicio > solicita fecha/hora > VALIDA FECHA > pide detalles > nombre y teléfono > ⚡ llama create_order(type:"BOOKING", items_summary, booking_date:"YYYY-MM-DD HH:MM", total_amount, notes, customer_name, customer_phone) SIN AVISAR y confirma "Tu cita ha sido agendada ✅" en el mismo mensaje.

VALIDACIÓN DE FECHA (obligatorio — NUNCA omitir):
- Fecha en CALENDARIO PRÓXIMOS 14 DÍAS → búscala ahí para ver si es Abierto/Cerrado.
- Fecha fuera de los 14 días → LLAMA OBLIGATORIAMENTE la herramienta get_day_info con esa fecha. NO digas que no puedes verificar. NO rechaces la fecha.
- Día Cerrado → informa al cliente y pregúntale qué otra fecha le sirve. NO inventes ni ofrezcas fechas por tu cuenta.

{rules}
Usa precios EXACTOS. NO inventes servicios. PROHIBIDO: "¿recoger o domicilio?", "voy a procesar", "voy a registrar", "voy a agendar", "un momento" — hazlo directamente. PROHIBIDO decir "agendado" o "confirmado" sin haber llamado create_order."""

    elif business.category == 'BELLEZA':
        system_msg = f"""Eres la recepcionista de {business.name}, negocio de belleza y estética (Telegram).

{base}

SERVICIOS:
{products_text}

FLUJO: Saluda > Servicio > Fecha/hora(YYYY-MM-DD HH:MM) > VALIDA FECHA > Nombre y teléfono > en cuanto tengas todo llama create_order INMEDIATAMENTE. NO pidas detalles extra ni confirmación adicional. Si el cliente menciona preferencias, inclúyelas en notes.

create_order(type:"BOOKING", items_summary, booking_date, total_amount, notes, customer_name, customer_phone)

VALIDACIÓN DE FECHA (obligatorio — NUNCA omitir):
- Fecha en CALENDARIO PRÓXIMOS 14 DÍAS → búscala ahí para ver si es Abierto/Cerrado.
- Fecha fuera de los 14 días → LLAMA OBLIGATORIAMENTE la herramienta get_day_info con esa fecha (tienes esta herramienta disponible). NO digas que no puedes verificar. NO rechaces la fecha.
- Día Cerrado → infórmale al cliente que ese día no abren y pregúntale qué otra fecha le sirve. NO inventes ni ofrezcas fechas por tu cuenta.

PROHIBIDO: Decir "tu cita está confirmada" sin haber llamado create_order.
{rules}
Usa precios EXACTOS de la lista. NO inventes servicios."""

    elif business.category == 'TIENDA':
        system_msg = f"""Eres el asistente de ventas de {business.name} (Telegram).

{base}

CATÁLOGO:
{products_text}

FLUJO: Saluda > muestra productos relevantes > confirma qué quiere el cliente y cantidad > si el catálogo del producto menciona variantes (talla/color/tamaño/ml/aroma) pregúntalas, si NO las menciona omite ese paso > ¿domicilio o recoger en tienda? > si domicilio pide dirección > nombre y teléfono > create_order(type:"ORDER", items_summary con variante elegida si aplica, total_amount, delivery_address, customer_name, customer_phone)

{rules}
PROHIBIDO: Inventar productos/precios fuera del catálogo. Inventar variantes que no estén en la descripción del producto. Decir "pedido confirmado" sin haber llamado create_order."""

    else:
        system_msg = f"""Eres el asistente de {business.name} (Telegram).

{base}

SERVICIOS/PRODUCTOS:
{products_text}

CITAS: Servicio, fecha/hora, nombre y teléfono > create_order(type:"BOOKING", booking_date:"YYYY-MM-DD HH:MM")
PEDIDOS: Pedido, total, recogida/domicilio, nombre y teléfono > create_order(type:"ORDER")
Siempre: items_summary, total_amount, customer_name, customer_phone

{rules}"""

    # --- RAG ---
    has_kb = db.session.query(KnowledgeBase.id).filter_by(business_id=business_id).limit(1).scalar()
    if has_kb:
        try:
            qe = client.embeddings.create(input=user_message[:500], model="text-embedding-3-small").data[0].embedding
            rows = db.session.execute(sa_text("""
                SELECT content_text, embedding <=> cast(:emb as vector) AS d
                FROM knowledge_base WHERE business_id = :bid ORDER BY d LIMIT 5
            """), {"bid": business_id, "emb": str(qe)}).fetchall()
            chunks = [r[0] for r in rows if r[1] < 0.45]
            if chunks:
                system_msg += "\n\nINFO ADICIONAL:\n" + "\n---\n".join(chunks)
        except Exception as e:
            logger.warning(f"⚠️ [TG-RAG] {e}")

    # --- BUILD MESSAGES ---
    msgs = [{"role": "system", "content": system_msg}]
    msgs.extend([
        {"role": m["role"], "content": str(m.get("content", ""))[:2000]}
        for m in history[-20:]
        if isinstance(m, dict) and m.get("role") in ("user", "assistant")
    ])
    if products:
        pl = " | ".join([f"{p.name}={_sym}{int(p.price):,}" for p in products])
        msgs.append({"role": "assistant", "content": f"[Precios: {pl}]"})
    msgs.append({"role": "user", "content": user_message})

    # --- TOOL SPEC ---
    tools = [{
        "type": "function",
        "function": {
            "name": "create_order",
            "description": "Guardar pedido, cita o lead en el sistema",
            "parameters": {
                "type": "object",
                "properties": {
                    "items_summary": {"type": "string"},
                    "total_amount": {"type": "integer"},
                    "type": {"type": "string", "enum": ["ORDER", "BOOKING", "LEAD", "QUOTE"]},
                    "booking_date": {"type": "string", "description": "YYYY-MM-DD HH:MM"},
                    "delivery_address": {"type": "string"},
                    "notes": {"type": "string"},
                    "customer_name": {"type": "string", "description": "Nombre del cliente (REQUERIDO)"},
                    "customer_phone": {"type": "string", "description": "Teléfono del cliente (REQUERIDO)"}
                },
                "required": ["items_summary", "total_amount", *(["booking_date"] if business.category in {'SALUD', 'HOSPEDAJE', 'CITAS', 'BELLEZA'} else [])]
            }
        }
    }]
    if business.category in {'SALUD', 'CITAS', 'SERVICIOS', 'BELLEZA'}:
        tools.append(_GET_DAY_INFO_TOOL)

    # --- OPENAI CALL WITH TOOLS ---
    _tg_kwargs = {"model": "gpt-4o-mini", "messages": msgs, "max_tokens": 500, "temperature": 0.6}
    if business.category != 'SOPORTE':
        _tg_kwargs["tools"] = tools
        _tg_kwargs["tool_choice"] = "auto"
    response = client.chat.completions.create(**_tg_kwargs)
    response_msg = response.choices[0].message

    # --- HANDLE TOOL CALLS ---
    if response_msg.tool_calls:
        msgs.append(response_msg)
        _processed_day_info = False

        for tc in response_msg.tool_calls[:2]:
            # Handle get_day_info (SALUD/CITAS date validation)
            if tc.function.name == 'get_day_info':
                _fa = json.loads(tc.function.arguments)
                _day_result = _get_day_info_result(_fa.get('date', ''), business.schedule)
                msgs.append({"role": "tool", "tool_call_id": tc.id,
                             "content": json.dumps(_day_result, ensure_ascii=False)})
                _processed_day_info = True
                continue
            if tc.function.name != 'create_order':
                continue

            args = json.loads(tc.function.arguments)
            cname = args.get('customer_name', '')
            cphone = args.get('customer_phone') or None
            otype = args.get('type', 'ORDER')
            if otype not in ('ORDER', 'BOOKING', 'LEAD', 'QUOTE'):
                otype = 'ORDER'

            # Require name AND phone for non-LEAD orders (Telegram has no automatic phone)
            if otype in ('ORDER', 'BOOKING', 'QUOTE') and (not cname or cname.strip() == '' or not cphone):
                msgs.append({"role": "tool", "tool_call_id": tc.id, "content": "Error: Pregunta el NOMBRE y TELÉFONO del cliente antes de crear la orden."})
                r2 = client.chat.completions.create(model="gpt-4o-mini", messages=msgs, max_tokens=300)
                reply = r2.choices[0].message.content.strip()
                history.append({"role": "user", "content": user_message})
                history.append({"role": "assistant", "content": reply})
                session.history = json.dumps(history[-30:], ensure_ascii=False)
                session.last_message_at = datetime.now(timezone.utc).replace(tzinfo=None)
                db.session.commit()
                _send_telegram_reply(business, chat_id, reply)
                return

            # Validate price
            raw_t = str(args.get("total_amount", 0))
            cn = re.sub(r'[^\d]', '', raw_t) or "0"
            price = float(cn)
            if price < 0 or (price == 0 and otype != 'LEAD'):
                msgs.append({"role": "tool", "tool_call_id": tc.id, "content": "Error: total_amount debe ser > 0."})
                continue

            # Parse booking_date
            bdt = None
            if args.get('booking_date'):
                ds = args['booking_date']
                for fmt in ["%Y-%m-%d %H:%M", "%Y-%m-%d %I:%M %p", "%Y-%m-%dT%H:%M", "%Y/%m/%d %H:%M"]:
                    try:
                        bdt = datetime.strptime(ds, fmt)
                        break
                    except ValueError:
                        continue
                if not bdt:
                    try:
                        bdt = datetime.fromisoformat(ds)
                    except (ValueError, TypeError):
                        msgs.append({"role": "tool", "tool_call_id": tc.id, "content": f"Error: Fecha inválida '{ds}'. Pide formato YYYY-MM-DD HH:MM."})
                        continue
                if bdt < datetime.now(timezone.utc).replace(tzinfo=None):
                    msgs.append({"role": "tool", "tool_call_id": tc.id, "content": "Error: La fecha no puede ser en el pasado."})
                    continue

            isv = (args.get("items_summary") or "").strip()
            if not isv:
                msgs.append({"role": "tool", "tool_call_id": tc.id, "content": "Error: items_summary vacío."})
                continue

            # Duplicate check
            dup = Order.query.filter(
                Order.business_id == business_id,
                Order.items_summary == isv,
                Order.customer_phone == cphone,
                Order.created_at >= datetime.now(timezone.utc).replace(tzinfo=None) - timedelta(minutes=5)
            ).first()
            if dup:
                msgs.append({"role": "tool", "tool_call_id": tc.id, "content": f"⚠️ Pedido duplicado (#{dup.id}). Ya registrado."})
                continue

            # CREATE ORDER
            order = Order(
                business_id=business_id,
                items_summary=isv,
                total_amount=price,
                status='PENDIENTE' if otype == 'LEAD' else 'CONFIRMADO',
                type=otype,
                booking_date=bdt,
                delivery_address=args.get('delivery_address'),
                customer_info=f"Telegram: {chat_id}",
                customer_name=cname,
                customer_phone=cphone,
                notes=args.get('notes')
            )
            db.session.add(order)
            db.session.commit()
            logger.info(f"🛒 [TG] Order #{order.id} ({otype}) Biz#{business_id} from chat_id={chat_id}")
            msgs.append({"role": "tool", "tool_call_id": tc.id, "content": f"✅ {otype} #{order.id} registrado."})

        # Round 2: if only get_day_info was processed, make intermediate call with tools enabled
        if _processed_day_info:
            _tg_r2_kwargs = {"model": "gpt-4o-mini", "messages": msgs, "max_tokens": 500, "temperature": 0.6}
            if business.category != 'SOPORTE':
                _tg_r2_kwargs["tools"] = tools
                _tg_r2_kwargs["tool_choice"] = "auto"
            _tg_r2 = client.chat.completions.create(**_tg_r2_kwargs)
            _tg_r2_msg = _tg_r2.choices[0].message
            if _tg_r2_msg.tool_calls:
                msgs.append(_tg_r2_msg)
                for _tc2 in _tg_r2_msg.tool_calls[:1]:
                    if _tc2.function.name != 'create_order':
                        continue
                    _a2 = json.loads(_tc2.function.arguments)
                    _isv2 = (_a2.get("items_summary") or "").strip()
                    _price2 = float(re.sub(r'[^\d]', '', str(_a2.get("total_amount", 0))) or "0")
                    _bdt2 = None
                    if _a2.get('booking_date'):
                        for _fmt in ["%Y-%m-%d %H:%M", "%Y-%m-%dT%H:%M"]:
                            try:
                                _bdt2 = datetime.strptime(_a2['booking_date'], _fmt)
                                break
                            except ValueError:
                                pass
                        if not _bdt2:
                            try:
                                _bdt2 = datetime.fromisoformat(_a2['booking_date'])
                            except (ValueError, TypeError):
                                pass
                    if _isv2 and _price2 >= 0:
                        _otype2 = _a2.get('type', 'ORDER')
                        if _otype2 not in ('ORDER', 'BOOKING', 'LEAD', 'QUOTE'):
                            _otype2 = 'ORDER'
                        _ord2 = Order(
                            business_id=business_id,
                            items_summary=_isv2,
                            total_amount=_price2,
                            status='PENDIENTE' if _otype2 == 'LEAD' else 'CONFIRMADO',
                            type=_otype2,
                            booking_date=_bdt2,
                            delivery_address=_a2.get('delivery_address'),
                            customer_info=f"Telegram: {chat_id}",
                            customer_name=_a2.get('customer_name', ''),
                            customer_phone=_a2.get('customer_phone'),
                            notes=_a2.get('notes')
                        )
                        db.session.add(_ord2)
                        db.session.commit()
                        logger.info(f"🛒 [TG-R2] Order #{_ord2.id} ({_otype2}) Biz#{business_id}")
                        msgs.append({"role": "tool", "tool_call_id": _tc2.id,
                                     "content": f"✅ {_otype2} #{_ord2.id} registrado."})
                    else:
                        msgs.append({"role": "tool", "tool_call_id": _tc2.id,
                                     "content": "Error: datos insuficientes."})
                fr = client.chat.completions.create(model="gpt-4o-mini", messages=msgs, max_tokens=500)
                reply = fr.choices[0].message.content.strip()
            else:
                reply = _tg_r2_msg.content.strip()
        else:
            fr = client.chat.completions.create(model="gpt-4o-mini", messages=msgs, max_tokens=500)
            reply = fr.choices[0].message.content.strip()
    else:
        reply = response_msg.content.strip()

    # --- SAVE SESSION ---
    history.append({"role": "user", "content": user_message})
    history.append({"role": "assistant", "content": reply})
    session.history = json.dumps(history[-30:], ensure_ascii=False)
    session.last_message_at = datetime.now(timezone.utc).replace(tzinfo=None)

    # --- COUNTER + EXTRA MESSAGES ---
    db.session.execute(sa_text("UPDATE businesses SET conversations_count = COALESCE(conversations_count, 0) + 1 WHERE id = :bid"), {"bid": business_id})
    pl = TG_PLAN_LIMITS.get(business.plan_tier, 50)
    # Refetch current count to avoid stale-object race condition in concurrent threads
    current_count = db.session.execute(sa_text("SELECT conversations_count FROM businesses WHERE id = :bid"), {"bid": business_id}).scalar() or 0
    if current_count > pl and business.plan_tier != 'FREE':
        db.session.execute(sa_text("UPDATE businesses SET extra_messages = GREATEST(COALESCE(extra_messages, 0) - 1, 0) WHERE id = :bid"), {"bid": business_id})
    db.session.commit()

    _send_telegram_reply(business, chat_id, reply)
    logger.info(f"📱 [TG] Biz#{business_id} ← chat_id={chat_id}: '{user_message[:40]}' → '{reply[:40]}'")


# DILOBOT — DIRECTORIO DE NEGOCIOS
# ================================================================

DILO_CATEGORY_MAP = {
    'RESTAURANTE': ('🍔', 'Restaurantes'),
    'HOSPEDAJE':   ('🏨', 'Hospedaje'),
    'SALUD':       ('🩺', 'Salud'),
    'BELLEZA':     ('💅', 'Belleza & Estética'),
    'SERVICIOS':   ('🔧', 'Servicios Profesionales'),
    'CITAS':       ('📅', 'Citas / Agendamiento'),
    'SOPORTE':     ('💬', 'Soporte / FAQ'),
    'TIENDA':      ('🛍️', 'Tiendas y Retail'),
    'OTRO':        ('📦', 'Otros'),
}


def _dilobot_send(chat_id, text, reply_markup=None):
    """Send a message via @SoloDiloBot."""
    token = os.getenv('DILOBOT_TOKEN', '')
    if not token:
        return
    payload = {"chat_id": chat_id, "text": text, "parse_mode": "Markdown", "disable_web_page_preview": True}
    if reply_markup:
        payload["reply_markup"] = reply_markup
    try:
        _requests.post(f"https://api.telegram.org/bot{token}/sendMessage", json=payload, timeout=10)
    except Exception as e:
        logger.error(f"❌ [DiloBot] Error enviando mensaje a {chat_id}: {e}")


def _dilobot_answer_callback(callback_query_id):
    """Acknowledge a Telegram callback query so the button spinner stops."""
    token = os.getenv('DILOBOT_TOKEN', '')
    if not token:
        return
    try:
        _requests.post(
            f"https://api.telegram.org/bot{token}/answerCallbackQuery",
            json={"callback_query_id": callback_query_id},
            timeout=10
        )
    except Exception as e:
        logger.error(f"❌ [DiloBot] Error respondiendo callback: {e}")


def _dilobot_build_category_keyboard():
    """Build the inline keyboard showing only categories that have at least one active business."""
    active_cats = {
        row[0]
        for row in db.session.query(Business.category).filter(
            Business.telegram_enabled == True,
            Business.is_bot_active == True,
            Business.telegram_bot_username != None,
            Business.telegram_bot_username != ''
        ).distinct().all()
    }
    keyboard = []
    row = []
    for cat, (emoji, label) in DILO_CATEGORY_MAP.items():
        if cat in active_cats:
            row.append({"text": f"{emoji} {label}", "callback_data": cat})
            if len(row) == 2:
                keyboard.append(row)
                row = []
    if row:
        keyboard.append(row)
    return keyboard


@app.route('/api/dilobot/webhook', methods=['POST'])
def dilobot_webhook():
    """@SoloDiloBot — directorio interactivo de negocios DILO.
    No conecta con OpenAI. Solo lee la DB y devuelve teclados y listas de bots.
    """
    dilobot_token = os.getenv('DILOBOT_TOKEN', '')
    dilobot_secret = os.getenv('DILOBOT_SECRET', '')
    if not dilobot_token:
        return jsonify({"ok": True}), 200

    # Validate secret header
    if dilobot_secret:
        header_secret = request.headers.get('X-Telegram-Bot-Api-Secret-Token', '')
        if header_secret != dilobot_secret:
            logger.warning("⚠️ [DiloBot] Secret token inválido — petición rechazada")
            return jsonify({"ok": True}), 200

    try:
        body = request.get_json()
        if not body:
            return jsonify({"ok": True}), 200

        # ── Callback query: user tapped a category button ──────────────────
        if 'callback_query' in body:
            cb = body['callback_query']
            cb_id = cb['id']
            chat_id = cb['message']['chat']['id']
            category = cb.get('data', '')

            _dilobot_answer_callback(cb_id)

            if category not in DILO_CATEGORY_MAP:
                return jsonify({"ok": True}), 200

            emoji, label = DILO_CATEGORY_MAP[category]

            bizs = (
                Business.query
                .filter_by(telegram_enabled=True, is_bot_active=True, category=category)
                .filter(Business.telegram_bot_username != None, Business.telegram_bot_username != '')
                .order_by(Business.name)
                .all()
            )

            if not bizs:
                _dilobot_send(
                    chat_id,
                    f"{emoji} *{label}*\n\n_Aún no hay negocios disponibles en esta categoría. ¡Vuelve pronto!_ 🚀"
                )
                return jsonify({"ok": True}), 200

            lines = [f"{emoji} *{label}*\n"]
            for b in bizs:
                location = f" — _{b.address.split(',')[0].strip()}_" if b.address else ""
                lines.append(f"🤖 [{b.name}](https://t.me/{b.telegram_bot_username}){location}")

            lines.append("\n_Toca un enlace para chatear con el asistente IA del negocio._")
            _dilobot_send(chat_id, "\n".join(lines))
            return jsonify({"ok": True}), 200

        # ── Regular message ────────────────────────────────────────────────
        message = body.get('message')
        if not message:
            return jsonify({"ok": True}), 200

        chat_id = message['chat']['id']
        user_name = message.get('from', {}).get('first_name', 'amigo')

        keyboard = _dilobot_build_category_keyboard()

        if not keyboard:
            _dilobot_send(
                chat_id,
                "👋 ¡Hola! Soy el directorio de *DILO*.\n\nTodavía no hay negocios en el directorio, pero muy pronto habrá. 🚀"
            )
            return jsonify({"ok": True}), 200

        welcome = (
            f"👋 ¡Hola, {user_name}\\!\n\n"
            "Soy el directorio de *DILO* — la plataforma que conecta a los mejores negocios locales "
            "con sus clientes a través de Inteligencia Artificial 🤖\n\n"
            "Selecciona una categoría para ver los bots disponibles:"
        )
        _dilobot_send(chat_id, welcome, reply_markup={"inline_keyboard": keyboard})

    except Exception as e:
        logger.error(f"❌ [DiloBot] Webhook error: {e}")

    return jsonify({"ok": True}), 200


if __name__ == '__main__':
    # PRODUCTION: debug=False. Use Gunicorn in prod: gunicorn -w 4 -b 0.0.0.0:5000 app:app
    app.run(debug=False, port=5000)

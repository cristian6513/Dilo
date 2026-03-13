# DILO — AI-Powered Business Assistant Platform

> DILO is a SaaS platform that lets small businesses (restaurants, clinics, hotels, beauty salons, professional services) create an AI chatbot assistant in minutes. The AI handles orders, bookings, and customer questions using RAG (Retrieval-Augmented Generation) with business-specific knowledge. Supports web chat, WhatsApp, and Telegram channels.

## Project Overview

- **Target Market**: Small businesses in Latin America (Spanish-first UI)
- **Core Value**: Upload a PDF menu/catalog or type rules → get a smart AI assistant that takes orders, books appointments, and answers questions
- **Monetization**: Freemium → BASIC ($59.000 COP/mo, 500 msgs) → PRO ($116.000 COP/mo, 2000 msgs) → ENTERPRISE ($200.000 COP/mo, 5000 msgs) + addon recharges (2K=$80.000 COP, 5K=$140.000 COP)
- **Payment Gateway**: Wompi (Colombia) with webhook processing
- **AI Model**: OpenAI GPT-4o-mini with function calling (tool_calls)

---

## Architecture

```
┌─────────────────┐     ┌──────────────────┐     ┌────────────────────┐
│   Frontend       │────▶│   Backend (API)   │────▶│  PostgreSQL + pgvector │
│   React + Vite   │     │   Flask (Python)  │     │  (ankane/pgvector)     │
│   Port 5173      │     │   Port 5000       │     │  Port 5433             │
└─────────────────┘     └──────────────────┘     └────────────────────┘
                              │
                              ▼
                        ┌──────────────┐
                        │  OpenAI API   │
                        │  GPT-4o-mini  │
                        │  Embeddings   │
                        └──────────────┘
```

---

## Tech Stack

### Backend
- **Framework**: Flask 3.0 (single file: `backend/app.py`, ~5800 lines)
- **Database**: PostgreSQL with pgvector extension (vector similarity search for RAG)
- **ORM**: Flask-SQLAlchemy
- **Auth**: Flask-JWT-Extended (JWT tokens), Flask-Bcrypt (password hashing)
- **Rate Limiting**: Flask-Limiter
- **AI**: OpenAI Python SDK (chat completions + embeddings)
- **PDF Parsing**: pypdf
- **Payments**: Wompi webhooks (primary), Stripe (legacy/secondary)
- **CORS**: Flask-CORS

### Frontend
- **Framework**: React 19 + Vite
- **Styling**: Tailwind CSS
- **UI Components**: Custom shadcn/ui-style components (Button, Card, Input, Dialog)
- **HTTP Client**: Axios (global JWT interceptor in App.jsx)
- **Icons**: Lucide React
- **Notifications**: iziToast
- **Animations**: Framer Motion, GSAP (landing page)
- **Maps**: React-Leaflet
- **State**: React useState/useEffect (no Redux)

### Infrastructure
- **Database**: Docker Compose with `ankane/pgvector:latest`
- **DB Admin**: pgAdmin4 (port 5050)
- **Environment**: `.env` files in both `backend/` and `frontend/`

---

## Database Models

### User
- `id`, `email`, `password` (bcrypt hash), `name`, `phone`
- `role`: `'CLIENT'` | `'ADMIN'` | `'SUPER_ADMIN'`
- `is_active`, `is_pro`
- Has many `businesses` (as owner)

### Business
- `id`, `owner_id` (FK → User), `name`, `category`, `plan_tier`
- **Categories**: `RESTAURANTE`, `SALUD`, `BELLEZA`, `SERVICIOS`, `HOSPEDAJE`, `CITAS`, `SOPORTE`, `OTRO`
- **Plan tiers**: `FREE` (500 msgs trial, nunca recarga), `BASIC` (500 msgs/mes), `PRO` (2000 msgs/mes), `ENTERPRISE` (5000 msgs/mes)
- `raw_context`: free-text business rules/info the AI uses
- `conversations_count`: increments per AI message, checked against plan limit
- `extra_messages`: integer, stores purchased addon capacity (e.g. +2000, +5000)
- `plan_expires_at`: null for FREE, datetime for paid plans
- **Geolocation**: `address`, `latitude`, `longitude`, `delivery_radius_km`
- **Brand**: `brand_color`, `logo_url`
- **i18n**: `timezone` (default `America/Bogota`), `currency_symbol`, `currency_code`
- `schedule`: JSON string with day-by-day open/close hours. Exception: `HOSPEDAJE` uses `{ checkin: { start }, checkout: { start } }` instead of day keys
- `whatsapp_token`, `whatsapp_phone_id`: WhatsApp Cloud API credentials (PRO/ENTERPRISE)
- `telegram_token`, `telegram_webhook_secret`: Telegram Bot credentials (PRO/ENTERPRISE)
- `last_payment_reference`: idempotency key for Wompi
- Has many: `products`, `orders`, `reviews`

### Product
- `id`, `business_id`, `name`, `price`, `description`, `icon` (emoji), `image_url`

### Order
- `id`, `business_id`, `user_id` (nullable)
- `customer_name`, `customer_phone`, `notes`
- `items_summary`: text summary of ordered items (can be null)
- `total_amount`, `status`: `PENDIENTE` → `CONFIRMADO` → `PREPARANDO` → `ENTREGADO`
- **Hybrid type**: `ORDER` (delivery) | `BOOKING` (reservation) | `LEAD` (inquiry)
- `booking_date`: only for BOOKING type
- `delivery_address`, `delivery_lat`, `delivery_lng`: only for ORDER type
- `created_at`

### KnowledgeBase (RAG)
- `id`, `business_id`, `content_text`, `embedding` (vector 1536d), `source_type`
- Used for semantic search: user question → embedding → cosine similarity → top chunks → AI context

### Review
- `id`, `order_id` (unique), `business_id`, `user_id`
- `rating` (1-5), `comment`, `created_at`

### WhatsAppSession / TelegramSession
- `id`, `business_id`, `phone_number` / `chat_id`, `history` (JSON array), `last_message_at`
- Separate tables per channel; history capped at 30 messages

### SystemBroadcast
- `id`, `title`, `message`, `action_url`, `is_active`, `created_at`
- System-wide announcements managed by super admin

### SupportTicket
- `id`, `user_id` (FK → User), `business_id` (FK → Business, nullable)
- `subject`, `message`, `status` (`'OPEN'` | `'CLOSED'`)
- `created_at`, `closed_at`
- `to_dict()` joins user email/name and business name

---

## API Routes

### Auth
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/register` | — | Create account (email, password, name, phone) |
| POST | `/api/login` | — | Returns JWT token |
| GET/PUT | `/api/profile` | JWT | Get/update current user profile |

### Businesses
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/my-businesses` | JWT | List owner's businesses |
| GET | `/api/businesses` | JWT | List all businesses |
| GET | `/api/business/:id` | — | Public business info |
| PUT | `/api/businesses/:id` | JWT | Update business (owner only) |
| POST | `/api/setup` | JWT | Create business + process PDF/context + generate embeddings |
| POST | `/api/business/:id/toggle-bot` | JWT | Enable/disable AI bot |
| GET | `/api/business/:id/metrics` | JWT | Dashboard metrics |

### Products
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/business/:id/products` | JWT | List products (owner) |
| GET | `/api/business/:id/public-products` | — | List products (public/embed) |
| POST | `/api/business/:id/products` | JWT | Create product |
| PUT | `/api/products/:id` | JWT | Update product |
| DELETE | `/api/products/:id` | JWT | Delete product |
| POST | `/api/business/:id/magic-import` | JWT | AI-extract products from text |

### Orders
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/business/:id/orders` | JWT | List business orders |
| PUT | `/api/orders/:id/status` | JWT | Update order status |
| DELETE | `/api/orders/:id` | JWT | Delete order |
| POST | `/api/orders/:id/review` | JWT | Submit review for order |
| GET | `/api/my-orders` | JWT | Customer's own orders |

### Chat & AI
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/chat` | — | Main AI chat endpoint (business_id, message, optional JWT) |
| POST | `/api/voice` | — | Whisper STT → text transcription |
| GET | `/api/business/:id/reviews` | — | Public reviews listing |

### Payments
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/payments/wompi-webhook` | HMAC | Handles PRO/ENTERPRISE upgrades and ADDON_2K/ADDON_5K recharges |
| POST | `/api/create-checkout-session` | JWT | Stripe checkout (legacy) |
| POST | `/api/webhook/stripe` | Stripe sig | Stripe webhook (legacy) |

### Super Admin
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/super-admin/stats` | JWT+SUPER | Platform-wide statistics |
| GET | `/api/super-admin/users` | JWT+SUPER | List all users |
| PUT | `/api/super-admin/users/:id/ban` | JWT+SUPER | Ban/unban user |
| PUT | `/api/super-admin/users/:id/pro` | JWT+SUPER | Toggle PRO status |
| DELETE | `/api/super-admin/users/:id` | JWT+SUPER | Delete user |
| GET | `/api/super-admin/businesses` | JWT+SUPER | List all businesses |
| DELETE | `/api/super-admin/businesses/:id` | JWT+SUPER | Delete business |
| GET/POST | `/api/super-admin/broadcasts` | JWT+SUPER | Manage system broadcasts |
| PUT/DELETE | `/api/super-admin/broadcasts/:id` | JWT+SUPER | Update/delete broadcast |

### Broadcasts
| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| GET | `/api/broadcasts` | JWT | Get active broadcasts for logged-in users |

### Support Tickets
| Method | Endpoint | Auth | Description |
|--------|----------|------|-----------|
| POST | `/api/support` | JWT | User creates a support ticket (subject + message + optional business_id) |
| GET | `/api/super-admin/tickets` | JWT+SUPER | List all tickets newest first (optional `?status=OPEN`) |
| PUT | `/api/super-admin/tickets/:id` | JWT+SUPER | Toggle ticket status OPEN↔CLOSED |

---

## Frontend Pages & Routes

| Route | Component | Auth | Description |
|-------|-----------|------|-------------|
| `/` | `LandingPage` | — | Marketing page with hero, features, pricing, live demo |
| `/login` | `Login` | — | Login/register form |
| `/app` | `Dashboard` | — | Public customer-facing marketplace + chat with businesses |
| `/admin` | `AdminPanel` | JWT | Business owner dashboard (orders, calendar, products, billing, settings) |
| `/super-admin` | `SuperAdminPanel` | JWT+SUPER | Platform admin (users, businesses, broadcasts, stats) |
| `/embed/:businessId` | `EmbedChat` | — | Embeddable chat widget (iframe) |
| `/legal/terminos` | `TermsPage` | — | Terms of service |
| `/legal/privacy` | `PrivacyPage` | — | Privacy policy |

---

## Key Frontend Components

### Pages (src/)
- **`AdminPanel.jsx`** (~3200 lines) — Main admin dashboard with tabs: dashboard, orders, calendar, products, billing, export, settings. Includes edit business modal with sub-tabs (general, rules, schedule, products, billing, WhatsApp, Telegram).
- **`Dashboard.jsx`** (~1200 lines) — Customer marketplace: browse businesses, open chat, view menu/products, place orders via AI or ProductGrid cart.
- **`LandingPage.jsx`** — Marketing page with scroll animations (GSAP), mascot, feature cards, pricing section, live demo, comparison table.
- **`EmbedChat.jsx`** — Standalone chat interface for embedding via iframe. Supports product grid menu tab.
- **`SuperAdminPanel.jsx`** — Platform management: user list, business list, system broadcasts, global stats.
- **`Login.jsx`** — Auth form with login/register toggle, animated UI.

### Component Tree (src/components/)
- **`Billing/PricingSection.jsx`** — 3-tier pricing display, Wompi checkout integration, addon recharge buttons
- **`Chat/ChatMessage.jsx`** — Individual chat message rendering (AI/user)
- **`Chat/ChatHeader.jsx`** — Chat header with business info
- **`Chat/ProductCarousel.jsx`** — Horizontal product carousel in chat
- **`Chat/VoiceInput.jsx`** — Voice-to-text input using Whisper API
- **`OperationsBoard.jsx`** — Kanban-style order board (Pending → In Progress → Delivered)
- **`OrderDetailModal.jsx`** — Detailed order view with map, status actions
- **`ProductGrid.jsx`** — Interactive product grid with cart functionality (add/remove, quantities, floating cart bar)
- **`MagicSetup.jsx`** — Business creation wizard with PDF upload, AI extraction, manual entry
- **`MapComponent.jsx`** — Leaflet map for location selection and delivery radius
- **`DiloMascot.jsx`** — Animated 2D mascot for landing page
- **`ScrollReveal.jsx`** — Scroll-triggered reveal animation wrapper
- **`SubtleParticles.jsx`** — Background particle effects
- **`TiltCard.jsx`** — 3D tilt effect card
- **`WorkflowAnimation.jsx`** — Animated workflow steps
- **`ComparisonSection.jsx`** — Before/after comparison table
- **`LiveDemoSection.jsx`** — Interactive demo section
- **`UseCasesSection.jsx`** — Use case showcase
- **`ProblemSectionFinal.jsx`** — Problem statement section
- **`CompleteProfileModal.jsx`** — Post-login profile completion prompt
- **`Marketplace/`** — Marketplace-related components

### UI Primitives (src/components/ui/)
- `button.jsx`, `card.jsx`, `input.jsx`, `badge.jsx` — shadcn/ui-style components
- `dialog.jsx` — Radix-based dialog
- `simple-dialog.jsx` — Custom dialog with framer-motion (no Radix dependency)

---

## AI Chat System

The chat endpoint (`/api/chat`) implements a sophisticated AI pipeline:

1. **Input**: `business_id`, `message`, optional `lat/lng` (user location), optional JWT
2. **Plan check**: Enforce conversation limits per plan tier (FREE: 500 total trial, BASIC: 500/mes, PRO: 2000/mes, ENTERPRISE: 5000/mes)
3. **RAG retrieval**: Embed user message → cosine similarity search on `knowledge_base` → top 5 chunks
4. **System prompt generation**: Includes business name, category, schedule, products, RAG context, current date/time in business timezone
5. **Tool definitions** (function calling):
   - `create_order` — Creates ORDER, BOOKING, LEAD, or QUOTE with items_summary, total_amount, booking_date, delivery_address, customer info
   - `get_day_info` — (SALUD, BELLEZA, SERVICIOS, CITAS only) Given a date string, returns day-of-week + open/closed status computed server-side. Allows AI to validate any future date beyond the pre-computed 14-day calendar.
6. **AI response**: GPT-4o-mini processes with tools → up to 2 tool call rounds (get_day_info then create_order if needed) → final response
7. **Low message warning**: If remaining messages < 20% of limit, prepends warning to response
8. **Counter**: Increments `conversations_count` on the business

---

## Messaging Channels (WhatsApp & Telegram)

Both channels are available for PRO/ENTERPRISE businesses only and share the same message pool as web chat.

### WhatsApp (Meta Cloud API)
- **Webhook**: `GET/POST /api/whatsapp/webhook` — verify token + receive messages
- **Config**: `GET/PUT /api/business/<id>/whatsapp` — store phone_id + token
- **Processing**: async daemon thread (`_process_whatsapp_message_safe`) — same AI pipeline as web chat
- **Sessions**: `WhatsAppSession` table (business_id, phone_number, history JSON, last_message_at)
- **Rate limit**: `WA_PLAN_LIMITS` constant (same values as web plan limits)

### Telegram
- **Webhook**: `POST /api/telegram/webhook/<biz_id>` — receives updates
- **Config**: `GET/PUT /api/business/<id>/telegram` — store bot token + webhook secret
- **Processing**: async daemon thread (`_process_telegram_message_safe`)
- **Sessions**: `TelegramSession` table (business_id, chat_id, history JSON, last_message_at)
- **Mini App**: `POST /api/telegram/mini-app-order` — Telegram WebApp checkout with HMAC initData validation
- **DiloBot** (@SoloDiloBot): `POST /api/dilobot/webhook` — business directory bot, lists businesses by category

---

## Payment System (Wompi)

### Frontend Flow
1. User clicks plan upgrade or addon recharge button
2. `openWompiCheckout()` creates a Wompi WidgetCheckout with a reference string
3. **Reference format**: `DILO_{TYPE}_BIZ_{businessId}_{timestamp}`
   - Subscriptions: `DILO_PRO_BIZ_34_1708123456` or `DILO_ENTERPRISE_BIZ_34_...`
   - Addons: `DILO_ADDON_2K_BIZ_34_...` or `DILO_ADDON_5K_BIZ_34_...`
4. Fallback: If Wompi script not loaded, opens WhatsApp link

### Backend Webhook
- **Subscriptions** (PRO/ENTERPRISE): Reset `conversations_count` to 0, set `plan_expires_at` +30 days
- **Addons** (ADDON_2K/ADDON_5K): Adds 2000 or 5000 to the `extra_messages` column, do NOT change plan or expiry
- **Idempotency**: `last_payment_reference` prevents duplicate processing

---

## Environment Variables

### Backend (.env)
```
DATABASE_URL=postgresql://dilo_user:dilo_password@localhost:5433/dilo_db
OPENAI_API_KEY=sk-...
JWT_SECRET_KEY=...
STRIPE_SECRET_KEY=... (legacy)
STRIPE_WEBHOOK_SECRET=... (legacy)
WOMPI_WEBHOOK_SECRET=...
```

### Frontend (.env)
```
VITE_API_URL=http://localhost:5000
VITE_WOMPI_PUBLIC_KEY=pub_test_...
```

---

## Running Locally

```bash
# 1. Start database
docker-compose up -d

# 2. Backend
cd backend
pip install -r requirements.txt
python app.py  # Runs on port 5000

# 3. Frontend
cd frontend
npm install
npm run dev  # Runs on port 5173
```

---

## File Structure

```
DILO/
├── docker-compose.yml          # PostgreSQL + pgvector + pgAdmin
├── schema.sql                  # Reference schema (actual migrations in app.py)
│
├── backend/
│   ├── .env                    # Database URL, API keys
│   ├── app.py                  # ENTIRE backend (~5800 lines, monolithic Flask app)
│   └── requirements.txt        # Python dependencies
│
└── frontend/
    ├── .env                    # VITE_API_URL, VITE_WOMPI_PUBLIC_KEY
    ├── index.html              # Entry point (includes Wompi widget script)
    ├── vite.config.js
    ├── tailwind.config.js
    ├── package.json
    │
    └── src/
        ├── main.jsx            # React entry point
        ├── App.jsx             # Router + axios interceptor + cookie banner
        ├── index.css           # Tailwind + global styles
        │
        ├── AdminPanel.jsx      # Business owner dashboard (~2450 lines)
        ├── Dashboard.jsx       # Customer marketplace (~1200 lines)
        ├── LandingPage.jsx     # Marketing page
        ├── EmbedChat.jsx       # Embeddable chat widget
        ├── SuperAdminPanel.jsx # Platform admin
        ├── Login.jsx           # Auth forms
        │
        ├── components/
        │   ├── Billing/
        │   │   └── PricingSection.jsx
        │   ├── Chat/
        │   │   ├── ChatMessage.jsx
        │   │   ├── ChatHeader.jsx
        │   │   ├── ProductCarousel.jsx
        │   │   └── VoiceInput.jsx
        │   ├── Marketplace/
        │   ├── ui/             # shadcn/ui primitives
        │   │   ├── button.jsx
        │   │   ├── card.jsx
        │   │   ├── input.jsx
        │   │   ├── badge.jsx
        │   │   ├── dialog.jsx
        │   │   └── simple-dialog.jsx
        │   ├── OperationsBoard.jsx
        │   ├── OrderDetailModal.jsx
        │   ├── ProductGrid.jsx
        │   ├── MagicSetup.jsx
        │   ├── MapComponent.jsx
        │   └── ... (visual/animation components)
        │
        └── pages/
            ├── TermsPage.jsx
            └── PrivacyPage.jsx
```

---

## Key Design Decisions & Conventions

1. **Monolithic backend**: Everything in a single `app.py`. Migrations are handled via `safe_migrate()` (ALTER TABLE with try/catch).
2. **JWT auth**: Global axios interceptor adds `Authorization: Bearer <token>` to all requests. Backend uses `@jwt_required()` decorator.
3. **Hybrid commerce**: The `Order` model handles orders, bookings, AND leads via the `type` field.
4. **RAG pipeline**: PDF → text extraction → chunk (500 chars) → embed via `text-embedding-3-small` → store in pgvector → cosine similarity retrieval.
5. **AI function calling**: Two tools — `create_order` (all categories) and `get_day_info` (SALUD, BELLEZA, SERVICIOS, CITAS). Two-round tool call flow: AI may call get_day_info first to validate a date, then call create_order in a second round.
6. **Date format**: Backend returns dates as `"YYYY-MM-DD HH:MM"` (space-separated). Frontend must use `.replace(' ', 'T')` for reliable `new Date()` parsing.
7. **Schedule format**: JSON object with day keys (`lunes`, `martes`, etc.), each containing `{ isOpen: boolean, start: "HH:MM", end: "HH:MM" }`. Exception: `HOSPEDAJE` uses `{ checkin: { start: "HH:MM" }, checkout: { start: "HH:MM" } }`. Stored as JSON string in DB.
8. **i18n**: Spanish-first UI. Currency and timezone configurable per business.
9. **Status flow**: Orders follow `PENDIENTE` → `CONFIRMADO` → `PREPARANDO` → `ENTREGADO` (or `CANCELADO`).
10. **Embeddings**: OpenAI `text-embedding-3-small`, 1536 dimensions, stored via pgvector.

---

## Known Gotchas

- `items_summary` can be null — always use `(order.items_summary || 'Sin detalles')` before `.split()`
- Date strings from backend have spaces, not `T` — always `.replace(' ', 'T')` before `new Date()`
- `biz.schedule` may be a JSON string OR an object depending on context — always check `typeof` before using
- Wompi Widget may not load — always check `window.WidgetCheckout` before instantiating
- Addon recharges use `ADDON_2K` / `ADDON_5K` codes, NOT plan names — using plan names would trigger a full plan renewal
- The `conversations_count` field counts UP from 0. Addons ADD to the `extra_messages` column, which acts as a backup pool when `conversations_count` exceeds the base plan limit.

---
name: dilo
description: AI-to-App interface for DILO — a commerce platform for restaurants, health services, and hotels. Agents can discover businesses, browse menus, chat with AI assistants, and place orders via natural language.
---

# DILO Agent Skill

> **Practicidad para todos.** DILO lets AI agents transact directly with real businesses in Latin America — restaurants, clinics, hotels, and more.

## Quick Start

```bash
# List all businesses
./scripts/dilo.sh list

# Get a specific business
./scripts/dilo.sh get 1

# Chat with a business AI (place orders, ask questions, book appointments)
./scripts/dilo.sh chat 1 "Quiero una pizza grande con extra queso"
```

## API Reference

**Base URL:** `https://solodilo.cloud/api`  
**Auth:** Public endpoints need no auth. Order placement is handled via the chat AI.

### Public Endpoints

| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| `GET` | `/businesses` | List all businesses with ratings | ❌ |
| `GET` | `/business/<id>` | Get business info (name, category, brand) | ❌ |
| `POST` | `/chat` | Send a message to a business AI agent | Optional JWT |
| `POST` | `/voice` | Transcribe audio (Whisper) to text | ❌ |

### Chat Payload (POST `/api/chat`)

This is the **primary tool for agents**. The AI handles everything: menu queries, order creation, appointment booking, and business questions.

```json
{
  "business_id": 1,
  "message": "Quiero 2 hamburguesas y una coca cola para llevar",
  "history": [
    { "role": "user", "content": "Hola" },
    { "role": "assistant", "content": "¡Bienvenido! ¿En qué puedo ayudarte?" }
  ]
}
```

**Response:**
```json
{
  "reply": "¡Perfecto! Tu pedido es: 2 Hamburguesas ($30,000) + 1 Coca Cola ($5,000). Total: $35,000. ¿Confirmas?",
  "products": [...],
  "options": ["Confirmar", "Cancelar"],
  "limit_reached": false
}
```

### Business Categories

| Code | Type | AI Capabilities |
|------|------|-----------------|
| `RESTAURANTE` | Restaurant/Food  | Menu, orders, physical delivery (requires location) |
| `SALUD`       | Health/Wellness  | Services, medical appointments with date validation |
| `HOSPEDAJE`   | Hotel/Lodging    | Rooms, check-in/check-out reservations (24/7)       |
| `BELLEZA`     | Beauty & Aesthetics | Appointments: hair salons, spas, barbers, nail art |
| `SERVICIOS`   | Professional Services | Appointments + orders: plumbers, lawyers, technicians |
| `CITAS`       | General Appts.   | General booking and scheduling                      |
| `SOPORTE`     | Support / FAQ    | FAQ-only bot, no orders or bookings                 |
| `OTRO`        | Retail/Misc      | Retail, hardware, delivery (requires location)      |

## CLI Tool

The `scripts/dilo.sh` wrapper provides quick access:

```bash
./scripts/dilo.sh list                          # Browse all businesses
./scripts/dilo.sh get <id>                      # Business details
./scripts/dilo.sh chat <id> "your message"      # Talk to business AI
./scripts/dilo.sh voice <audio_file>            # Transcribe audio → text
```

## Python Integration

```python
import requests

API = "https://solodilo.cloud/api"

def list_businesses():
    """Get all businesses with ratings."""
    return requests.get(f"{API}/businesses").json()

def get_business(biz_id):
    """Get business info by ID."""
    return requests.get(f"{API}/business/{biz_id}").json()

def chat(biz_id, message, history=None):
    """Send a message to a business AI. Returns the AI reply + optional products."""
    return requests.post(f"{API}/chat", json={
        "business_id": biz_id,
        "message": message,
        "history": history or []
    }).json()

def transcribe(audio_path):
    """Convert audio file to text via Whisper."""
    with open(audio_path, "rb") as f:
        return requests.post(f"{API}/voice", files={"file": f}).json()
```

### Agent Workflow Example

```python
# 1. Find a restaurant
businesses = list_businesses()
restaurant = next(b for b in businesses if b["category"] == "RESTAURANTE")

# 2. Chat with its AI to place an order
response = chat(restaurant["id"], "Quiero el menú del día para 2 personas")
print(response["reply"])

# 3. Confirm the order
response = chat(restaurant["id"], "Sí, confirmo el pedido. Mi nombre es Agente AI.",
                history=[
                    {"role": "user", "content": "Quiero el menú del día para 2 personas"},
                    {"role": "assistant", "content": response["reply"]}
                ])
print(response["reply"])
```

## Rate Limits

- Chat: **10 requests/minute** per IP
- FREE (trial): **500 conversations total** (no recarga)
- BASIC businesses: **500 conversations/month**
- PRO businesses: **2,000 conversations/month**
- ENTERPRISE businesses: **5,000 conversations/month**

## Notes

- All responses are in **Spanish** by default (Latin American market)
- Prices use **COP** (Colombian Pesos) unless configured otherwise
- The chat AI handles the full order lifecycle — no separate order API needed
- Voice input accepts `audio/webm` format
- **Physical Deliveries:** If ordering from a `RESTAURANTE` or `OTRO` for delivery, the agent MUST simulate sending a location pin by including `📍 UBICACIÓN: lat, lng` in the message payload.

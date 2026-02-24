# DILO — Asistente IA para Negocios

Plataforma SaaS que permite a pequeños negocios (restaurantes, clínicas, hoteles, servicios) crear un chatbot con IA en minutos. El asistente maneja pedidos, reservas y preguntas de clientes usando RAG con conocimiento específico del negocio.

## Stack Tecnológico

| Capa | Tecnología |
|------|-----------|
| Frontend | React 18 + Vite + Tailwind CSS |
| Backend | Flask (Python) |
| Base de Datos | PostgreSQL + pgvector |
| IA | OpenAI GPT-4o-mini + Embeddings |
| Pagos | Wompi (Colombia) |
| Infraestructura | Docker Compose |

## Inicio Rápido

```bash
# 1. Levantar base de datos
docker-compose up -d

# 2. Backend
cd backend
pip install -r requirements.txt
python app.py  # Puerto 5000

# 3. Frontend
cd frontend
npm install
npm run dev  # Puerto 5173
```

## Para IA / LLMs

Consulta el archivo completo de documentación optimizada para modelos de lenguaje: **[LLMS.md](LLMS.md)**

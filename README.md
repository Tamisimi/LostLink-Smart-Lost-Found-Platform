# LostLink — Smart Lost & Found Platform

A full-stack lost-and-found platform connecting people who lost personal belongings with people who found them, powered by **Hybrid Matching** (structured rules + PostGIS geo-filtering + pgvector semantic/visual similarity), **Real-time WebSocket Chat**, and a **Transactional Outbox Pattern**.

## Architecture & Tech Stack (Aligned with NEXOR Monorepo Pattern, Zero-Cost Cloud Optimized)

- **Client (`client/`):** React 19 + TypeScript + Vite 6 + Tailwind CSS v4 + Zustand + TanStack Query + Leaflet (`react-leaflet`) + Recharts + Oxlint
- **Server (`server/`):** Java 21 + Spring Boot 3.4 (Gradle 8.12) + Spring Security (JWT) + Caffeine Cache + Flyway + WebSocket + JaCoCo + SonarQube config
- **Database:** PostgreSQL 16 + **PostGIS** (spatial queries) + **pgvector** (HNSW vector similarity)
- **AI Service (`ai-service/`):** Python + FastAPI (supports `mock`, `hf_api`, and `local` embedding modes)
- **Zero-Cost Cloud Deployment (No VPS / No Paid Domain):**
  - **Client:** Vercel (`client/vercel.json`)
  - **Server:** Render / Koyeb (Docker via `server/Dockerfile`)
  - **Database:** Supabase (Free PostgreSQL + PostGIS + pgvector)
  - **Cache:** Caffeine in-memory cache (zero external Redis cost)
  - **AI Service:** Hugging Face Spaces (16GB RAM free) or `hf_api` mode
  - **Images:** Cloudinary (Free 25GB)

> See [Free Deployment Guide](docs/FREE_DEPLOYMENT_GUIDE.md) for full deployment instructions.

## Project Structure

```text
lostlink/
├── client/                 # React 19 + TypeScript + Vite + Oxlint + Leaflet + Recharts
├── server/                 # Spring Boot 3 + Gradle + JaCoCo + Caffeine + Flyway
├── ai-service/             # FastAPI Embedding & Similarity Service
├── infrastructure/         # Custom Postgres (PostGIS + pgvector) Dockerfile
├── docs/                   # Free Cloud Deployment documentation
├── .github/workflows/      # GitHub Actions CI/CD (Gradle + Client + Pytest)
├── docker-compose.yml      # Local development stack
└── .env.example            # Environment variables template
```

## Quick Start (Local Development)

1. **Copy environment template:**
   ```bash
   cp .env.example .env
   ```

2. **Start PostgreSQL (PostGIS + pgvector) and AI Service:**
   ```bash
   docker compose up -d --build
   ```

3. **Run Server (Spring Boot + Gradle):**
   ```bash
   cd server
   ./gradlew bootRun
   ```
   Swagger UI: `http://localhost:8080/swagger-ui.html`

4. **Run Client (React + Vite):**
   ```bash
   cd client
   npm install
   npm run dev
   ```
   App URL: `http://localhost:5173`

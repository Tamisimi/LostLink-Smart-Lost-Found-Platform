# LostLink — Phase 1 Architecture Audit Report

**Audit Date:** 2026-12-09  
**Repository:** `Tamisimi/LostLink-Smart-Lost-Found-Platform`  
**Scope:** Full inspection of `client/`, `server/`, `ai-service/`, `infrastructure/`, `.github/workflows/`, `docs/`, and root configuration files.  
**Status:** Phase 1 Read-Only Audit (no source code modified during audit).

---

## 1. Current Architecture Summary

The repository is currently a **Sprint 0 / Foundation Monorepo** consisting of:

- **`client/`**: React 19 + TypeScript + Vite 6 + Tailwind CSS v4 + TanStack Query + Zustand + React Router DOM + Leaflet + Recharts + Oxlint. Configured for Vercel SPA routing (`client/vercel.json`).
- **`server/`**: Java 21 + Spring Boot 3.4.2 (Gradle 8.12 + JaCoCo + SonarQube plugin) using a package-by-feature skeleton (`audit`, `auth`, `category`, `claim`, `common`, `conversation`, `location`, `matching`, `moderation`, `notification`, `report`, `storage`, `user`). Uses Caffeine in-memory cache, Flyway, Spring Security (stateless), and OpenAPI/Swagger.
- **`ai-service/`**: Python 3.11 + FastAPI microservice supporting `mock`, `hf_api`, and `local` modes, returning 384d text vectors and 512d image vectors.
- **`infrastructure/` & `docker-compose.yml`**: Custom PostgreSQL 16 Docker image (`pgvector/pgvector:pg16` + `postgresql-16-postgis-3`), optional `redis` and `rabbitmq` profiles, and `ai-service`.
- **`.github/workflows/ci-cd.yml`**: Runs Gradle tests (`server/`), Oxlint + Typecheck + Vite build (`client/`), and Pytest (`ai-service/`).

---

## 2. Implemented vs. Unimplemented Features

### Implemented (Foundation Level)
- Monorepo directory structure (`client/`, `server/`, `ai-service/`, `infrastructure/`, `docs/`).
- Flyway initial schema (`server/src/main/resources/db/migration/V1__init_schema.sql`) with 16 tables + 7 seeded categories.
- Centralized backend `ApiResponse<T>`, `AppException`, `ErrorCode`, `GlobalExceptionHandler`, `SecurityConfig`, `OpenApiConfig`.
- Working `Category` module (`CategoryController`, `CategoryService`, `CategoryRepository`, `Category` entity, `CategoryResponse` DTO, and `CategoryServiceTest` unit tests).
- Frontend `HomePage` connecting to `/api/v1/categories`, `MainLayout`, `AppRouter`, `apiClient`, `useAuthStore`.
- `client/` passes `oxlint`, `tsc --noEmit`, and `vite build` locally.

### Incomplete / Unimplemented Features (Skeleton `.gitkeep` Only)
- **Authentication & User (`auth/`, `user/`):** No JWT filter/provider, login/register/refresh/logout endpoints, password reset, or refresh token rotation/revocation.
- **Reports & Search (`report/`, `location/`):** No report CRUD, lifecycle transitions (`DRAFT` -> `OPEN` -> `RESOLVED`/`CLOSED`), search/filtering, or Haversine/PostGIS distance logic.
- **Cloudinary Storage (`storage/`):** No signed upload parameter endpoint, file type/size validation, or image metadata persistence.
- **Hybrid Matching & Outbox (`matching/`):** No Cloudflare Workers AI client, no Outbox poller/worker, no rule-based scoring + vector similarity ranking.
- **Claims, Chat & Notifications (`claim/`, `conversation/`, `notification/`):** No claim submission/approval/handover logic, no WebSocket STOMP auth/channel authorization, no notification persistence.
- **Moderation & Audit (`moderation/`, `audit/`):** No admin moderation endpoints or audit logging.

---

## 3. Audit Findings (Problems, Severity, Affected Files & Fixes)

### Finding 1 — AI Architecture Mismatch & Dimension Inconsistency
- **Severity:** **HIGH**
- **Affected Files:**
  - `server/src/main/resources/db/migration/V1__init_schema.sql` (`text_embedding VECTOR(384)`, `report_images.embedding VECTOR(512)`)
  - `ai-service/app/api/routes/embedding.py`, `ai-service/app/core/config.py`
  - `docs/FREE_DEPLOYMENT_GUIDE.md`, `.env.example`, `README.md`
- **Issue:**
  - Current docs and `ai-service/` rely on Hugging Face Spaces / `multilingual-e5-small` (384d) and `OpenCLIP` (512d) in a separate Python service.
  - Text and image embeddings are in **incompatible vector spaces and dimensions** (384d vs 512d).
  - Production target requires **Cloudflare Workers AI (`@cf/google/embeddinggemma-2`)** called from the Spring Boot server using a unified **512-dimensional** vector space (via MRL truncation) for both text and base64 image inputs, with `embedding_status` tracking.
- **Recommended Fix:**
  - Add a Cloudflare Workers AI adapter in `server/` (`@cf/google/embeddinggemma-2`, 512 dimensions, timeout + retry, base64 data URI for images).
  - Standardize `reports.text_embedding` to `VECTOR(512)` (aligned with `report_images.embedding VECTOR(512)`) and add `embedding_status` columns via a new non-destructive Flyway migration (`V2__...`).
  - Keep `ai-service/` strictly as an optional local dev/testing adapter.

### Finding 2 — Hard Dependency on PostGIS in Initial Migration (`V1__init_schema.sql`)
- **Severity:** **HIGH** (Deployment Blocker / Portability Risk)
- **Affected Files:**
  - `server/src/main/resources/db/migration/V1__init_schema.sql`
- **Issue:**
  - `V1__init_schema.sql` executes `CREATE EXTENSION IF NOT EXISTS "postgis";` and defines `locations.coordinates GEOGRAPHY(Point, 4326)` unconditionally.
  - On Supabase, PostGIS may be installed in a separate `gis` schema or disabled on some instances, and H2/standard Postgres test environments fail on `GEOGRAPHY(Point, 4326)`.
- **Recommended Fix:**
  - Add `latitude` (`DOUBLE PRECISION`) and `longitude` (`DOUBLE PRECISION`) columns to `locations` in a non-destructive migration (`V2__...`) so Haversine distance calculation works reliably in Java without requiring PostGIS.
  - Avoid assuming `postgis` is enabled in the `public` schema.

### Finding 3 — Missing JWT Filter & WebSocket Security Implementation
- **Severity:** **HIGH** (Security)
- **Affected Files:**
  - `server/src/main/java/com/lostlink/common/config/SecurityConfig.java`
  - `server/src/main/java/com/lostlink/auth/`
- **Issue:**
  - `SecurityConfig` configures stateless sessions and route matchers, but there is no `JwtAuthenticationFilter` wired into `SecurityFilterChain`, no `UserDetailsService`, and no WebSocket `ChannelInterceptor` for STOMP connect/subscribe authorization.
  - `.env.example` and `application.yml` contain a default fallback `JWT_SECRET` string, which is acceptable only for local dev and must fail-fast or require an env var in `prod` profile.
- **Recommended Fix:**
  - Implement JWT access/refresh token services, `JwtAuthenticationFilter`, and enforce mandatory `JWT_SECRET` in `application-prod.yml` (no insecure default in prod).
  - Add rate limiting (using Caffeine) for sensitive auth/claim/report endpoints.

### Finding 4 — Incomplete / Redundant Directory & Dependency Surface in `client/`
- **Severity:** **MEDIUM**
- **Affected Files:**
  - `client/src/` (mixed `features/*`, `stores/`, `lib/`, `types/` alongside empty `api/`, `config/`, `constants/`, `layouts/`, `models/`, `pages/`, `store/`)
  - `client/package.json` (`leaflet`, `react-leaflet`, `recharts` installed before any page uses them)
- **Issue:**
  - There are two parallel folder conventions (`stores/` vs `store/`, `lib/` vs `api/`, `features/reports/pages/` vs `pages/`) with `.gitkeep` placeholders.
  - `client/dist/` is generated locally (ignored by `.gitignore`, good).
- **Recommended Fix:**
  - Consolidate `client/src/` cleanly around feature modules (`features/*`) + shared `lib/` / `components/` / `stores/` / `routes/`, removing redundant empty `.gitkeep` folders.
  - Centralize API configuration (`apiClient` with interceptors for token refresh).

### Finding 5 — Deployment Docs & Env Example Still Reference Redis / RabbitMQ / HF Spaces
- **Severity:** **MEDIUM**
- **Affected Files:**
  - `.env.example`
  - `docs/FREE_DEPLOYMENT_GUIDE.md`
  - `README.md`
  - `docker-compose.yml`
- **Issue:**
  - `.env.example` still lists `REDIS_*`, `RABBITMQ_*`, `HF_API_TOKEN`, and lacks `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_EMBEDDING_MODEL`.
  - `docs/FREE_DEPLOYMENT_GUIDE.md` recommends Hugging Face Spaces and Upstash Redis instead of Cloudflare Workers AI (`@cf/google/embeddinggemma-2`) and PostgreSQL Outbox + Caffeine.
- **Recommended Fix:**
  - Update `.env.example`, `README.md`, and `docs/FREE_DEPLOYMENT_GUIDE.md` to reflect the target free-tier stack: **Vercel + Render + Supabase + Cloudinary + Cloudflare Workers AI**.
  - Remove production references to Redis, RabbitMQ, and Hugging Face Spaces while keeping `docker-compose.yml` for local development.

### Finding 6 — Missing Local Verification for `server/` & `ai-service/`
- **Severity:** **MEDIUM**
- **Affected Files:**
  - `server/`, `ai-service/`
- **Issue:**
  - Only `client/` (`oxlint`, `tsc --noEmit`, `vite build`) has been executed locally. `server/` (`./gradlew test`) and `ai-service/` (`pytest`) have not been executed locally because JDK 21 / Python 3 / Docker are not installed in the local shell PATH.
- **Recommended Fix:**
  - Keep reporting execution status transparently; verify via GitHub Actions CI or local toolchains once available.

---

## 4. Target Architecture Alignment Matrix

| Concern | Current State | Target State |
| :--- | :--- | :--- |
| **Frontend** | `client/` (React 19, TS, Vite, Tailwind v4) | Keep `client/`, clean up duplicate skeleton folders, centralize API & auth interceptors |
| **Backend** | `server/` (Spring Boot 3.4, Gradle, Caffeine) | Modular package-by-feature, JWT + RBAC, Outbox worker, Haversine geo, Cloudinary & Cloudflare AI |
| **Database** | `V1__init_schema.sql` (PostGIS + 384d/512d vectors) | Supabase PostgreSQL + `pgvector` (**512d** unified), `latitude`/`longitude` columns (non-destructive `V2` migration), `embedding_status` |
| **AI Embeddings** | Python `ai-service` (`mock`/`hf_api`) | **Cloudflare Workers AI** (`@cf/google/embeddinggemma-2`, 512d, text + base64 image) in `server/`; `ai-service/` kept as local dev adapter |
| **Async / Queue** | Schema `outbox_events` only (no worker) | PostgreSQL Outbox Pattern + `@Scheduled` bounded batch worker with retry & idempotency (no Redis/RabbitMQ) |
| **Storage** | Empty `storage/` package | Cloudinary signed upload params + file type/size validation + metadata in PostgreSQL |
| **Hosting** | Docs mix HF Spaces & Upstash | **Vercel** (`client/`) + **Render Free** (`server/`) + **Supabase** (DB) + **Cloudinary** + **Cloudflare Workers AI** |

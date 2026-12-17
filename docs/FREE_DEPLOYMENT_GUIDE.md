# LostLink — Free-Tier Cloud Deployment Guide

LostLink uses a clean, student-friendly architecture that deploys for free without a VPS, paid domain, Docker hosting, Redis, or RabbitMQ.

## 1. Production Stack

| Component | Service | Notes |
| :--- | :--- | :--- |
| **Frontend (`client/`)** | **Vercel** | Connects directly to GitHub; SPA routing configured via `client/vercel.json`. Set `VITE_API_BASE_URL`. |
| **Backend (`server/`)** | **Render** (Free Web Service) | Uses `server/Dockerfile` (multi-stage Gradle build). Set `SPRING_PROFILES_ACTIVE=prod`. |
| **Database** | **Supabase PostgreSQL** | Standard managed PostgreSQL with Flyway migrations (`V1__init_schema.sql`). |
| **Image Storage** | **Cloudinary** | Server generates signed upload parameters (`/api/v1/storage/upload-signature`); `CLOUDINARY_API_SECRET` stays on the server. |

## 2. Required Production Environment Variables (Render)

- `SPRING_PROFILES_ACTIVE=prod`
- `DATABASE_URL` (Supabase PostgreSQL JDBC URL)
- `DATABASE_USERNAME` & `DATABASE_PASSWORD`
- `JWT_SECRET` (mandatory in `prod`, minimum 32+ characters)
- `CORS_ALLOWED_ORIGINS` (your Vercel URL, e.g. `https://lostlink.vercel.app`)
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`

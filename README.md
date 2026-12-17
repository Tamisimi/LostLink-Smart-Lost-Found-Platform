# LostLink — Smart Lost & Found Platform

A full-stack lost-and-found platform built with **Java 21 + Spring Boot 3**, **PostgreSQL**, and **React + TypeScript**, designed for clean maintainability and free-tier cloud deployment.

## Tech Stack

- **Frontend (`client/`):** React 19 + TypeScript + Vite + Tailwind CSS + Axios + React Router
- **Backend (`server/`):** Java 21 + Spring Boot 3.4 (Gradle) + Spring Web + Spring Data JPA + Spring Security (JWT) + Flyway
- **Database:** PostgreSQL (Supabase for production, local PostgreSQL for development)
- **Image Storage:** Cloudinary (server-signed uploads)
- **Geo Distance:** Haversine distance utility in Java (`GeoDistanceUtil`)
- **Deployment:** Vercel (Frontend) + Render (Backend) + Supabase (PostgreSQL)

> See [Free Deployment Guide](docs/FREE_DEPLOYMENT_GUIDE.md) for deployment setup.

## Project Structure

```text
lostlink/
├── client/                 # React + TypeScript + Vite SPA
├── server/                 # Spring Boot 3 REST API (Gradle)
├── docs/                   # Deployment & documentation
├── .github/workflows/      # GitHub Actions CI (Gradle + Vite)
└── .env.example            # Environment variables template
```

## Quick Start (Local Development)

1. **Create a local PostgreSQL database named `lostlink`** (or point `DATABASE_URL` to Supabase).

2. **Run Backend (Spring Boot + Gradle):**
   ```bash
   cd server
   ./gradlew bootRun
   ```
   Swagger UI: `http://localhost:8080/swagger-ui.html`

3. **Run Frontend (React + Vite):**
   ```bash
   cd client
   npm install
   npm run dev
   ```
   App URL: `http://localhost:5173`

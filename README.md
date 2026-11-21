# 🚗 Black Ship — Smarter Rides, Shared Routes

> **Intra-city ride-sharing for India** — match commuters travelling the same route, split the fare, cut costs by up to 60 %.

---

## Table of Contents
1. [Overview](#overview)
2. [Architecture](#architecture)
3. [Prerequisites](#prerequisites)
4. [Quick Start](#quick-start)
5. [Backend Setup](#backend-setup)
6. [Android Setup](#android-setup)
7. [Environment Variables](#environment-variables)
8. [API Documentation](#api-documentation)
9. [Contributing](#contributing)
10. [License](#license)

---

## Overview

Black Ship is an intra-city ride-sharing coordination platform built for the Indian market. Commuters heading in roughly the same direction can discover each other, form a ride group, share an auto/cab, and split the fare automatically — all without a central dispatcher.

**Key features**
- 🔍 5-factor spatial matching (pickup proximity, destination proximity, route overlap, time gap, gender preference)
- 💬 In-app group chat via WebSocket
- 📍 Real-time location sharing within a group
- 💸 Automated fare estimation + settlement
- 🛡️ Safety features: SOS, ratings, blocks, trusted contacts
- 🏘️ Community system for housing societies / office campuses

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        Android App (Kotlin)                     │
│   Jetpack Compose · Hilt · Retrofit · Google Maps SDK           │
└──────────────────────────┬──────────────────────────────────────┘
                           │  HTTPS / WSS
                    ┌──────▼──────┐
                    │    Nginx    │  Port 80
                    │ (rev proxy) │
                    └──────┬──────┘
                           │
              ┌────────────▼────────────┐
              │     FastAPI Backend     │  Port 8000
              │  Python 3.12 · Async   │
              │  SQLAlchemy 2 · asyncpg │
              └───┬────────────────┬───┘
                  │                │
        ┌─────────▼──┐     ┌───────▼──────┐
        │ PostgreSQL  │     │    Redis     │
        │  + PostGIS  │     │  (cache +    │
        │  Port 5432  │     │   queues +   │
        └─────────────┘     │   pub/sub)   │
                            └──────┬───────┘
                                   │
                          ┌────────▼────────┐
                          │  Match Worker   │
                          │ (background job)│
                          └─────────────────┘
```

---

## Prerequisites

| Tool | Version | Notes |
|------|---------|-------|
| Docker | ≥ 24 | with Compose v2 |
| Docker Compose | ≥ 2.20 | bundled with Docker Desktop |
| Android Studio | Hedgehog+ | for the mobile app |
| JDK | 17 | required by AGP 8 |
| Firebase account | — | phone auth + FCM |
| Google Cloud account | — | Maps / Geocoding APIs |

---

## Quick Start

```bash
# 1. Clone
git clone https://github.com/your-org/black-ship.git
cd "black ship"

# 2. Set up environment
cp .env.example .env
# Edit .env — fill in POSTGRES_PASSWORD, SECRET_KEY, API keys

# 3. Start all services
docker-compose up -d

# 4. Run database migrations
docker-compose exec backend alembic upgrade head

# 5. Verify backend is healthy
curl http://localhost:8000/health
# → {"status":"ok"}

# API is now live at http://localhost/api/v1/
# WebSocket at  ws://localhost/ws/
```

---

## Backend Setup

```bash
# View logs
docker-compose logs -f backend

# Open a shell inside the container
docker-compose exec backend bash

# Run tests
docker-compose exec backend pytest -v

# Re-run migrations after model changes
docker-compose exec backend alembic revision --autogenerate -m "describe change"
docker-compose exec backend alembic upgrade head

# Rebuild after dependency changes
docker-compose build --no-cache backend
```

See [docs/SETUP.md](docs/SETUP.md) for the full Firebase + Google Maps configuration walkthrough.

---

## Android Setup

1. Open `android/` in Android Studio.
2. Place `google-services.json` (from Firebase) in `android/app/`.
3. Add your Maps API key to `android/app/src/main/AndroidManifest.xml`:
   ```xml
   <meta-data android:name="com.google.android.geo.API_KEY"
              android:value="${MAPS_API_KEY}" />
   ```
4. Set `BASE_URL` in `android/app/build.gradle.kts` to point at your backend (e.g., `http://10.0.2.2/api/v1/` for emulator).
5. Run on a device or emulator with **Google Play Services**.

---

## Environment Variables

| Variable | Required | Description |
|----------|----------|-------------|
| `POSTGRES_DB` | ✅ | Database name |
| `POSTGRES_USER` | ✅ | DB username |
| `POSTGRES_PASSWORD` | ✅ | DB password |
| `DATABASE_URL` | ✅ | Full async DB URL |
| `REDIS_URL` | ✅ | Redis connection URL |
| `FIREBASE_PROJECT_ID` | ✅ | Firebase project ID |
| `FIREBASE_SERVICE_ACCOUNT_PATH` | ✅ | Path to service account JSON |
| `GOOGLE_MAPS_API_KEY` | ✅ | Google Maps / Geocoding key |
| `SECRET_KEY` | ✅ | Random secret for signing |
| `ENVIRONMENT` | ✅ | `development` or `production` |
| `DEBUG` | ✅ | `true` / `false` |
| `MAX_PICKUP_DISTANCE_KM` | ✅ | Matching: max pickup radius |
| `MAX_DESTINATION_DISTANCE_KM` | ✅ | Matching: max destination radius |
| `MAX_DETOUR_MINUTES` | ✅ | Matching: max detour tolerance |
| `MIN_MATCH_SCORE` | ✅ | Matching: minimum score (0-100) |
| `MAX_TIME_GAP_MINUTES` | ✅ | Matching: max departure time gap |
| `SENTRY_DSN` | ❌ | Sentry error tracking DSN |

Full reference: [.env.example](.env.example)

---

## API Documentation

📄 [docs/API.md](docs/API.md) — full endpoint reference with request/response examples.

Interactive docs (when backend is running):
- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

---

## Contributing

1. **Fork** the repository and create a feature branch.
2. Follow the **[setup guide](docs/SETUP.md)** to get a local dev environment running.
3. Write tests for new functionality (`backend/tests/`).
4. Ensure all tests pass: `make test`
5. Open a **Pull Request** with a clear description of the change.

### Code style
- Python: [Ruff](https://docs.astral.sh/ruff/) formatter + linter (`ruff check . && ruff format .`)
- Kotlin: [ktlint](https://pinterest.github.io/ktlint/) (`./gradlew ktlintCheck`)

### Commit convention
```
feat: add SOS alert WebSocket event
fix: correct fare calculation for 3-rider groups
docs: update API.md with /ws/ events
```

---

## License

MIT © 2024 Black Ship Contributors

# Black Ship — Detailed Setup Guide

## Table of Contents
1. [Firebase Setup](#1-firebase-setup)
2. [Google Maps API Setup](#2-google-maps-api-setup)
3. [PostgreSQL + PostGIS Notes](#3-postgresql--postgis-notes)
4. [Running the Application](#4-running-the-application)
5. [Database Migrations](#5-database-migrations)
6. [Running Tests](#6-running-tests)
7. [Pune Pilot Data Seeding](#7-pune-pilot-data-seeding)

---

## 1. Firebase Setup

### 1.1 Create a Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com/).
2. Click **Add project** → give it a name (e.g., `blackship-pilot`).
3. Disable Google Analytics if not needed → **Create project**.

### 1.2 Enable Phone Authentication

1. In the Firebase Console, navigate to **Authentication** → **Sign-in method**.
2. Click **Phone** → toggle **Enable** → **Save**.
3. (Optional) Add test phone numbers for development to avoid OTP SMS costs:
   - Under **Phone** → **Phone numbers for testing** → add e.g. `+91 9999999999` with code `123456`.

### 1.3 Download Service Account Key

1. Go to **Project Settings** (gear icon) → **Service accounts** tab.
2. Click **Generate new private key** → **Generate key**.
3. Rename the downloaded file to `firebase-service-account.json`.
4. Place it at the **project root** (same level as `docker-compose.yml`).

> [!CAUTION]
> `firebase-service-account.json` grants admin access to your Firebase project.
> It is listed in `.gitignore`. **Never commit it.**

### 1.4 Download google-services.json (Android)

1. In Firebase Console → **Project Overview** → click the **Android** icon to add an Android app.
2. Enter the package name: `com.blackship.app`.
3. Download `google-services.json`.
4. Place it at `android/app/google-services.json`.

---

## 2. Google Maps API Setup

### 2.1 Create / Select a Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/).
2. Create a new project or select the same one linked to Firebase.

### 2.2 Enable Required APIs

Navigate to **APIs & Services** → **Library** and enable each:

| API | Purpose |
|-----|---------|
| **Maps SDK for Android** | Map rendering in the Android app |
| **Geocoding API** | Address → lat/lng and reverse |
| **Directions API** | Route geometry for matching |
| **Distance Matrix API** | Drive-time estimates |

### 2.3 Create an API Key

1. **APIs & Services** → **Credentials** → **Create Credentials** → **API key**.
2. Click **Restrict key**:
   - **Application restrictions**: Android apps → add your package name + SHA-1 fingerprint.
   - **API restrictions**: restrict to the 4 APIs above.
3. Copy the key into `.env` as `GOOGLE_MAPS_API_KEY`.

> [!NOTE]
> For server-side calls (Directions / Geocoding from FastAPI), create a **separate** server key
> restricted by IP instead of Android app identity.

---

## 3. PostgreSQL + PostGIS Notes

The `postgis/postgis:16-3.4` Docker image includes both PostgreSQL 16 and PostGIS 3.4.
The PostGIS extension is **not** enabled by default in new databases — the initial Alembic migration
(`001_initial.py`) runs `CREATE EXTENSION IF NOT EXISTS postgis;` automatically.

### Useful PostGIS snippets

```sql
-- Check PostGIS version
SELECT PostGIS_version();

-- Inspect spatial index on journeys
\d+ journeys

-- Query rides near a point (1 km radius)
SELECT id, ST_Distance(pickup_point::geography, ST_MakePoint(73.8567, 18.5204)::geography) AS dist_m
FROM journeys
WHERE ST_DWithin(pickup_point::geography, ST_MakePoint(73.8567, 18.5204)::geography, 1000)
ORDER BY dist_m;
```

### Connecting directly

```bash
make db-shell
# or
docker-compose exec postgres psql -U blackship blackship_db
```

---

## 4. Running the Application

```bash
# Copy and configure environment
cp .env.example .env
# → edit POSTGRES_PASSWORD, SECRET_KEY, API keys

# Start all services (detached)
docker-compose up -d

# Check service health
docker-compose ps

# Tail all logs
docker-compose logs -f

# Stop all services (keep volumes)
docker-compose down

# Stop and wipe all data volumes
docker-compose down -v
```

Backend is accessible at:
- REST API: `http://localhost/api/v1/`
- WebSocket: `ws://localhost/ws/`
- Swagger UI (dev only): `http://localhost:8000/docs`

---

## 5. Database Migrations

```bash
# Apply all pending migrations
docker-compose exec backend alembic upgrade head

# Check current migration state
docker-compose exec backend alembic current

# View migration history
docker-compose exec backend alembic history --verbose

# Generate a new migration after model changes
docker-compose exec backend alembic revision --autogenerate -m "add_field_foo_to_journeys"

# Rollback one step
docker-compose exec backend alembic downgrade -1

# Rollback to base (empty DB, keeps tables)
docker-compose exec backend alembic downgrade base
```

> [!IMPORTANT]
> Always run `alembic upgrade head` after a fresh `docker-compose up` or after pulling new code
> that includes new migration files.

---

## 6. Running Tests

```bash
# Run all tests with verbose output
docker-compose exec backend pytest -v

# Run a specific test file
docker-compose exec backend pytest tests/test_matching.py -v

# Run with coverage report
docker-compose exec backend pytest --cov=app --cov-report=term-missing

# Run only fast unit tests (skip integration)
docker-compose exec backend pytest -v -m "not integration"
```

Tests use an in-memory SQLite-compatible setup where possible; PostGIS-dependent tests
spin up against the real `postgres` container (make sure it is healthy first).

---

## 7. Pune Pilot Data Seeding

For the initial Pune pilot, a seed script populates representative commute corridors:

```bash
# Run the seed script inside the backend container
docker-compose exec backend python -m app.scripts.seed_pune_pilot
```

The seed creates:
- **10 dummy user accounts** with phone numbers in the `+91 9000000xxx` range.
- **5 common Pune commute corridors** (Hinjewadi ↔ Shivajinagar, Kothrud ↔ Camp, etc.)
  as pre-defined community zones.
- **Sample journeys** spread across morning and evening peak hours.

> [!NOTE]
> The seed script uses test Firebase UIDs (not real Firebase accounts). To test OTP login,
> configure test phone numbers in the Firebase Console as described in [Section 1.2](#12-enable-phone-authentication).

### Community zones (Pune pilot)

| Zone | Lat | Lng | Radius |
|------|-----|-----|--------|
| Hinjewadi IT Park | 18.5912 | 73.7389 | 2 km |
| Shivajinagar | 18.5308 | 73.8475 | 1.5 km |
| Kothrud | 18.5074 | 73.8077 | 1.5 km |
| Viman Nagar | 18.5679 | 73.9143 | 1.5 km |
| Hadapsar | 18.5089 | 73.9260 | 2 km |

# Hotel Aggregation Orchestrator

Aggregates overlapping hotels from **two mock suppliers**, deduplicates by
hotel name, and selects the **best (cheapest) price per hotel**. The comparison
is orchestrated with **Temporal**, and price-range filtering is performed inside
**Redis**.

**Stack:** Node.js (TypeScript) · Express · Temporal · Redis · Docker Compose

---

## How it works

```
GET /api/hotels?city=delhi
        │
        ▼
  Express API  ──start workflow──►  Temporal
        │                              │
        │                         ┌────┴─────┐  (activities run on the worker)
        │                         ▼          ▼
        │                   Supplier A   Supplier B   ← called IN PARALLEL
        │                         └────┬─────┘
        │                     dedupe by name, cheapest wins
        │                              │
        │                         save to Redis (sorted set, score = price)
        │◄──── deduplicated list ──────┘
        ▼
  minPrice/maxPrice? ── yes ──► ZRANGEBYSCORE in Redis ──► filtered list
        │
        no ──► full deduplicated list
```

- **Temporal workflow** (`hotelAggregationWorkflow`) fans out to both suppliers in
  parallel, merges + dedupes the results (cheapest price per name), and saves
  the deduplicated list to Redis.
- **Suppliers** are mock HTTP endpoints hosted by the same service. Activities
  call them over HTTP, which keeps the design realistic and makes the health
  check meaningful.
- **Redis** stores each city's deduplicated list as a **sorted set** (score =
  price). Price-range filtering uses `ZRANGEBYSCORE` — the filtering happens
  inside Redis, not in Node.
- **Graceful degradation**: if one supplier fails, the workflow continues with
  whatever the other returned.

---

## Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/hotels?city=delhi` | Aggregated, deduplicated best hotels |
| GET | `/api/hotels?city=delhi&minPrice=5000&maxPrice=7000` | …filtered by price range (in Redis) |
| GET | `/supplierA/hotels?city=delhi` | Mock Supplier A inventory |
| GET | `/supplierB/hotels?city=delhi` | Mock Supplier B inventory |
| GET | `/health` | Health of both suppliers + Redis |

Mock suppliers also accept `?down=true` to return `503` (supplier-down demo).

### Response format

```json
[
  { "name": "Holtin",  "price": 5340, "supplier": "Supplier B", "commissionPct": 20 },
  { "name": "Radison", "price": 5900, "supplier": "Supplier A", "commissionPct": 13 }
]
```

### Sample data (delhi)

| Hotel | Supplier A | Supplier B | Winner |
|-------|-----------:|-----------:|--------|
| Holtin | 6000 | 5340 | **B** |
| Radison | 5900 | 6100 | **A** |
| Taj Palace | 8000 | 7500 | **B** |
| Oberoi | 7200 | — | **A** |
| Leela | — | 6800 | **B** |

---

## Run with Docker Compose (recommended)

This brings up the API, the Temporal worker, a Temporal server (+ Postgres + Web
UI), and Redis.

```bash
docker compose up --build
```

Then:

```bash
# Aggregated + deduplicated
curl "http://localhost:3000/api/hotels?city=delhi"

# Price-range filtered (via Redis)
curl "http://localhost:3000/api/hotels?city=delhi&minPrice=5000&maxPrice=7000"

# No results
curl "http://localhost:3000/api/hotels?city=paris"

# Health
curl "http://localhost:3000/health"
```

- API: <http://localhost:3000>
- Temporal Web UI: <http://localhost:8080>

> **Note:** the Temporal server takes ~15–30s to finish schema setup on first
> boot. The API and worker retry their connections automatically, so the first
> request may be slow until Temporal is ready.

### Demo: graceful degradation (one supplier down)

```bash
SUPPLIER_DOWN=supplierB docker compose up --build
curl "http://localhost:3000/api/hotels?city=delhi"   # still returns Supplier A's hotels
curl "http://localhost:3000/health"                  # Supplier B reported unhealthy
```

---

## Run locally (without Docker)

You still need Temporal and Redis running. The quickest way is to use the
Temporal dev server and a local Redis:

```bash
# 1. Temporal dev server (install the CLI: https://docs.temporal.io/cli)
temporal server start-dev            # gRPC :7233, Web UI :8233

# 2. Redis
redis-server                         # or: docker run -p 6379:6379 redis:7-alpine

# 3. Install + build
npm install
npm run build

# 4. Start the API and the worker (two terminals)
npm start            # API on :3000
npm run start:worker # Temporal worker
```

For hot-reload during development: `npm run dev` and `npm run dev:worker`.

Environment variables are documented in `.env.example`.

---

## Postman

Import `postman/HotelAggregationOrchestrator.postman_collection.json`. It includes:

- Valid city with overlaps (`delhi`) — asserts dedupe + cheapest-wins
- Price-range filter — asserts all results fall within the range
- City with no results (`paris`)
- Missing `city` (400)
- Raw supplier endpoints
- Supplier-down simulation (503)
- Health check

The collection uses a `baseUrl` variable defaulting to `http://localhost:3000`.

---

## Project layout

```
src/
  index.ts              Express app (API + mock suppliers + health)
  config.ts             Env-driven configuration
  logger.ts             Structured JSON logger
  types.ts              Hotel / BestHotel types
  lib/merge.ts          Pure dedupe + cheapest-wins logic
  suppliers/data.ts     Static mock inventory (with overlaps)
  redis/client.ts       Redis storage + ZRANGEBYSCORE filtering
  routes/
    hotels.ts           GET /api/hotels
    suppliers.ts        GET /supplierA|B/hotels
    health.ts           GET /health
  temporal/
    workflows.ts        hotelAggregationWorkflow (orchestration)
    activities.ts       fetchSupplierHotels, saveHotelsToRedis
    worker.ts           Temporal worker process
    client.ts           Temporal client + start-workflow helper
```

---

## Requirement checklist

- [x] `GET /api/hotels?city=delhi`
- [x] Two mock suppliers with overlapping names
- [x] Temporal orchestration: parallel supplier calls → dedupe → cheapest wins
- [x] Deduplicated list saved in Redis
- [x] Price filtering performed inside Redis (`ZRANGEBYSCORE`)
- [x] Dockerized + Docker Compose for the full stack
- [x] Postman collection (valid city, no results, supplier-down)
- [x] **Bonus:** `/health` reports both suppliers' status
- [x] **Bonus:** logging + error handling in activities/workflows
```

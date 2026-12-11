# Geotrivia

A modern, green-themed geography trivia web game built with **React + Vite + Tailwind CSS**, a **NestJS** API bridge, **PostgreSQL / SQLite** persistence, and full **Docker Compose** containerization.

## Features

- **5 Trivia Categories + World Tour Mix**:
  - **Flags** — Identify countries from crisp local SVG flags or pick the right flag from a 2×2 image grid.
  - **Capitals** — Name or select the capital city of 135 sovereign nations.
  - **Populations** — Compare countries visually or estimate populations using shorthand (`68M`, `1.45B`, `520K`) with proximity scoring.
  - **Currencies** *(Bonus)* — Match official currencies and ISO codes (`JPY`, `BRL`, `EUR`, etc.).
  - **Regions** *(Bonus)* — Identify continents and subregions.
- **Flexible Input Styles**: Play via **Choose Visual**, **Type Answer** (+25% bonus with accent-insensitive fuzzy matching & optional smart suggestions), or **Mixed**.
- **Rich Post-Answer Learning**: Every answer reveals a Country Fact Card (capital, population, currency, area, and a geographic fun fact).
- **Persistent Players & Leaderboard**: Explorer names, game sessions, and high scores are stored in the database via the NestJS API.
- **World Atlas Study Deck**: Searchable and region-filterable catalog of all 135 seeded countries.
- **OpenAPI Docs**: Interactive Swagger API documentation at `/api/docs`.

---

## Quick Start with Docker (Recommended)

Runs three isolated containers: `db` (`postgres:16-alpine`), `api` (NestJS), and `web` (Nginx + React SPA).

```bash
cp .env.example .env   # optional — sensible defaults are built in
docker compose up --build
```

Once healthy:
- **Play Geotrivia**: http://localhost:8080
- **NestJS API Health**: http://localhost:3001/api/health
- **Swagger API Docs**: http://localhost:3001/api/docs

To stop containers:
```bash
docker compose down
```

---

## Running Locally (Without Docker)

When `DB_HOST` is not set, the NestJS backend automatically uses a lightweight local **SQLite** database (`backend/data/geotrivia.sqlite`) and seeds all 135 countries on startup.

```bash
# 1. Install dependencies
npm --prefix backend install
npm --prefix frontend install

# 2. Start the NestJS API (Terminal 1, port 3001)
npm run dev:api

# 3. Start the React frontend (Terminal 2, port 5173)
npm run dev:web
```

Open http://localhost:5173 in your browser.

---

## Scripts & Testing

```bash
npm run build   # Build both backend (NestJS) and frontend (Vite)
npm test        # Run backend Jest unit & E2E API tests
```

See [decisions.md](./decisions.md) for the complete architecture record, scoring formulas, database schema, and future feature suggestions.

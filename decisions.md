# Geotrivia — Architecture & Design Decisions (`decisions.md`)

This document records every technical, gameplay, data, visual, and infrastructure decision made while building **Geotrivia** unattended in a single pass.

---

## 1. System Architecture Overview

Geotrivia is structured as a clean 3-tier web application where every service can run in its own isolated Docker container:

```
┌───────────────────────────┐      /api/*      ┌────────────────────────────┐      SQL       ┌─────────────────────────┐
│  web (Nginx + React SPA)  │ ───────────────► │  api (NestJS + TypeORM)    │ ─────────────► │  db (PostgreSQL Alpine) │
│  Port 8080 -> 80          │                  │  Port 3001                 │                │  Port 5432              │
│  Local SVG Flags Bundle   │                  │  Swagger Docs at /api/docs │                │  Named Volume           │
└───────────────────────────┘                  └────────────────────────────┘                └─────────────────────────┘
```

- **`frontend/` (`web` container)**: React 19 + TypeScript + Vite + Tailwind CSS v4, built into static assets and served by `nginx:1.27-alpine`. Nginx also reverse-proxies `/api/*` to `http://api:3001/api/*`, eliminating cross-origin issues in containerized deployments.
- **`backend/` (`api` container)**: NestJS 11 REST API bridge with TypeORM, `class-validator`, and auto-generated Swagger/OpenAPI documentation (`/api/docs`).
- **`db` container**: `postgres:16-alpine` (~80 MB image) running in its own dedicated container with a persistent volume (`geotrivia_pgdata`) and `pg_isready` healthcheck.

---

## 2. Database Choice & Local Portability

### Decision
- **Containerized Runtime (Docker Compose)**: **PostgreSQL 16 Alpine** (`DB_TYPE=postgres`) in its own dedicated `db` container.
- **Local Development & Automated Tests**: **SQLite via `better-sqlite3`** (`DB_TYPE=sqlite`, default whenever `DB_HOST` is omitted; `:memory:` during Jest E2E tests).

### Rationale
The prompt asks for both a **lightweight database** and **everything running in its own container**. SQLite is file-based and cannot naturally run as an independent container without extra HTTP proxies, whereas `postgres:16-alpine` is lightweight, rock-solid on both `arm64` (Apple Silicon) and `amd64`, and runs cleanly in its own container. By keeping all TypeORM entities and queries strictly dialect-portable (no raw dialect-specific SQL, portable column types), the exact same NestJS codebase seamlessly runs against PostgreSQL in Docker and zero-setup SQLite locally.

### Schema (`backend/src/database/entities/`)
| Table | Purpose | Key Columns |
| --- | --- | --- |
| `countries` | Seeded geographic facts for 135 sovereign nations | `iso2` (unique), `iso3`, `name`, `aliases`, `capital`, `capitalAliases`, `population`, `region`, `subregion`, `currencyName`, `currencyCode`, `currencySymbol`, `areaKm2`, `callingCode`, `languages`, `funFact`, `difficulty` |
| `players` | Stores player names & aggregate lifetime stats | `id` (UUID), `name`, `normalizedName` (unique lowercase lookup), `gamesPlayed`, `bestScore`, `totalScore`, `bestStreak` |
| `game_sessions` | Tracks each trivia round configuration & totals | `id` (UUID), `playerId`, `category`, `inputMode`, `difficulty`, `totalQuestions`, `answeredCount`, `correctCount`, `score`, `currentStreak`, `bestStreak`, `status`, `completedAt` |
| `game_questions` | Server-side question state & individual answers | `id` (UUID), `sessionId`, `questionIndex`, `countryId`, `category`, `inputMode`, `promptType`, `promptText`, `options`, `correctOptionId`, `userAnswer`, `answered`, `isCorrect`, `accuracyScore`, `pointsAwarded` |

### Automatic Idempotent Seeding
`CountriesSeederService` executes on NestJS `OnModuleInit` and inserts any missing countries from `backend/src/database/seed/countries.seed.json`. Starting the stack from a fresh database volume requires **zero manual seed commands**.

---

## 3. Country Dataset & Flag Rendering

### Curated Dataset (135 Countries)
- Located in `backend/src/database/seed/countries.seed.json`.
- Covers all 5 inhabited regions with balanced distribution:
  - **Europe**: 38 | **Asia**: 36 | **Africa**: 26 | **Americas**: 25 | **Oceania**: 10
- Tagged across 3 difficulty tiers:
  - **Easy**: 44 globally recognizable nations
  - **Medium**: 43 regional nations
  - **Hard**: 48 challenging/smaller sovereign nations
- Includes common aliases (e.g., `USA`/`US`, `UK`/`Britain`, `Czechia`/`Czech Republic`, `La Paz`/`Sucre`, `Pretoria`/`Cape Town`/`Bloemfontein`) and a 1-sentence geographic fun fact per country shown after each answer.

### Local Offline SVG Flags (`flag-icons`)
- Instead of hotlinking external flag CDNs (which can rate-limit, lag, or fail offline inside Docker), Geotrivia bundles the MIT-licensed `flag-icons` SVG library directly into the frontend build.
- Every single `iso2` code in `countries.seed.json` was validated against `flag-icons/flags/4x3/<iso2>.svg` (135/135 matched, 0 missing).

---

## 4. Gameplay Mechanics & Scoring Engine

### Supported Input Modes
Every topic supports both interaction styles requested:
1. **Choose Visual (`choice`)**:
   - **Flags**: 2×2 grid of crisp flag image cards (`Select the flag of Brazil`) and flag-to-country cards.
   - **Populations**: 2×2 flag+country image cards (`Which of these countries has the highest population?`, guaranteed ≥35% population separation between options so rounds are fair) plus compact population-tier multiple choice.
   - **Capitals / Currencies / Regions**: 4 smartly selected distractor cards (mixing same-region distractors where appropriate, and guaranteeing distinct currencies so two Eurozone countries never collide).
   - Full keyboard shortcuts (`1`–`4` to pick an option, `Enter` to advance).
2. **Type Answer (`type`) — +25% Score Bonus**:
   - **Accent-insensitive & fuzzy Levenshtein matching**: strips diacritics/punctuation (`Brasília` → `brasilia`, `Washington, D.C.` → `washington d c`) and forgives minor typos (1 edit for 5–8 letter answers, 2 edits for 9+ letters).
   - **Smart Autocomplete toggle**: optional non-intrusive suggestion chips powered by `GET /api/countries/hints` that players can turn on or off at any time.
   - **Population shorthand parser**: accepts `212M`, `212 million`, `1.45B`, `520K`, `68,400,000`, plus quick `+K` / `+M` / `+B` helper buttons.
3. **Mixed (`mixed`)**: Alternates between Visual Choice and Type Answer questions within the same round.

### Anti-Spoiling Server-Side Verification
- Question generation and answer evaluation happen entirely inside NestJS (`GamesService`).
- Before a question is answered, `correctOptionId`, `correctAnswerDisplay`, and `countryDetails` are omitted from the API response so answers cannot be inspected from the browser network tab.

### Scoring Formula (`backend/src/modules/games/scoring.util.ts`)
- **Population Typing Proximity Bands**:
  - Within ±10%: **Bullseye** (`100%` accuracy, counts as correct)
  - Within ±25%: **Great estimate** (`80%` accuracy, counts as correct)
  - Within ±45%: **Close enough** (`55%` accuracy, counts as correct)
  - Beyond ±45%: Incorrect (`0` points)
- **Total Points per Correct Question**:
  $$\text{points} = \text{round}\big(100 \times \tfrac{\text{accuracy}}{100} \times M_{\text{mode}} \times M_{\text{difficulty}} + \min((\text{streak} - 1) \times 15,\; 90)\big)$$
  - $M_{\text{mode}}$: `1.0` (Choice), `1.25` (Type Answer)
  - $M_{\text{difficulty}}$: `1.0` (Easy), `1.2` (Medium), `1.5` (Hard)
  - Streak bonus: `+15` per consecutive correct answer (capped at `+90`).

---

## 5. Additional Guessable Categories (Implemented & Future Suggestions)

### Already Implemented Beyond Core 3 (Flags, Capitals, Populations)
1. **Currencies (`currency`)**: Guess a country's official currency by visual choice or typing its name/ISO code (`Yen` / `JPY`, `Real` / `BRL`, `Euro` / `EUR`).
2. **Regions (`region`)**: Identify the continent or subregion for any nation.
3. **World Tour (`all`)**: Curated mixed rotation combining Flags, Capitals, Populations, Currencies, and Regions in one round.
4. **World Atlas Study Deck**: Searchable, region-filterable browser of all 135 countries so players can explore and study between rounds.

### Ideas & Suggestions for Future Expansion
The database schema already stores `areaKm2`, `callingCode`, `languages`, and `iso3` to make several of these trivial to add next:
1. **Country Silhouette / Map Outline**: Show an unlabeled vector border outline (from Natural Earth / GeoJSON) and ask players to name the country.
2. **Land Area Higher-or-Lower**: Endless streak mode comparing `areaKm2` between two countries side by side (e.g., *"Is Kazakhstan larger or smaller than Argentina?"*).
3. **Bordering Neighbors ("Border Chain")**: Show a country and pick which of 4 flags shares a land border with it—or travel from Country A to Country B in the fewest border hops.
4. **Official Languages & Calling Codes**: Quiz players on spoken languages (`languages` column already stored) or international dial codes (`+55`, `+81`, `+254` already stored).
5. **Famous Landmarks (Image Recognition)**: Show curated Creative Commons photos of iconic landmarks (Petra, Machu Picchu, Angkor Wat, Mount Fuji) and guess the country.
6. **Daily Seeded Challenge**: Use `YYYY-MM-DD` as a deterministic PRNG seed so every player worldwide gets the exact same 10 questions each day with a dedicated Daily Leaderboard.
7. **Timed Blitz / Survival Mode**: 60-second sprint or 3-hearts endless run.

---

## 6. Visual Design & UX Choices (Green Palette)

- **Palette**: Modern botanical/atlas green theme:
  - Canvas: soft mint-ivory (`#f2fbf6`) with subtle emerald radial glow and faint topographic coordinate grid lines.
  - Primary Brand: vibrant emerald (`#059669` / `#10b981`) paired with deep forest headings (`#052e1c` / `#064e3b`) for crisp WCAG AA+ contrast.
  - Semantic Feedback: emerald for correct answers, warm amber for active streaks, crisp coral rose (`#e11d48`) for misses.
- **Quick-Start Layout**: Zero login walls or multi-step onboarding. Entering a name (or clicking the **Random** explorer name dice button) and hitting **Start Geotrivia Round** begins play immediately. Last-used preferences and player name persist in `localStorage` and sync to the database on game start.
- **Typography**: `Plus Jakarta Sans` with `tabular-nums` for scores, streaks, and population numbers.

---

## 7. Containerization & Reproducibility

- **`backend/Dockerfile`**: 2-stage Node 22 Alpine image (`builder` → minimal production `runner`), runs as non-root `node` user, includes a native Node `fetch`-based `HEALTHCHECK` against `/api/health`.
- **`frontend/Dockerfile` + `frontend/nginx.conf`**: 2-stage `node:22-alpine` → `nginx:1.27-alpine` image with gzip compression, 30-day immutable caching for hashed assets/SVGs, SPA history fallback, and `/api/` reverse proxy to `http://api:3001/api/`.
- **`docker-compose.yml`**:
  - Connects `db`, `api`, and `web` on an isolated `geotrivia-net` bridge network.
  - Enforces startup ordering via `depends_on` with `condition: service_healthy`.
  - Configurable ports and credentials via `.env` (`.env.example` provided).

---

## 8. Verification & Test Results

- **Backend Automated Tests (`cd backend && npm test`)**: **9/9 passing** across 2 test suites:
  - `scoring.util.spec.ts`: Unicode normalization, fuzzy typo matching, population shorthand parsing (`212M`, `1.45B`, `450k`), proximity accuracy bands, compact formatting, and point multipliers.
  - `app.e2e.spec.ts`: Full NestJS HTTP E2E flow with in-memory SQLite verifying `/api/health` (135 countries seeded), `/api/players` deduplication, `/api/games` creation & anti-spoiling checks, `/api/games/:id/answer` full 5-question playthrough, session completion, and `/api/leaderboard` persistence.
- **Production Builds (`npm run build`)**: Both `nest build` and `tsc -b && vite build` succeeded with 0 errors.
- **Docker Compose Verification**: Built and launched all 3 containers (`geotrivia-db`, `geotrivia-api`, `geotrivia-web`) via `docker compose up -d --build`. All three reported `healthy`, seeded 135 countries into PostgreSQL 16, and passed end-to-end smoke tests (`GET /api/health` and `POST /api/games`) through the Nginx `/api/*` reverse proxy on `http://localhost:8080`. *(During PostgreSQL bring-up, fixed a TypeORM schema portability issue where explicit `length: 64` on UUID foreign-key columns `GameSession.playerId` and `GameQuestion.sessionId` was rejected by PostgreSQL's native `uuid` column type—removing `type`/`length` lets TypeORM inherit the exact FK type on both PostgreSQL and SQLite.)*
- **Live Browser Verification**: Tested live against the running NestJS API + Vite frontend in a real browser across Landing Page, a full 5-question Mixed round (Choose Flag Image, Type Capital, Choose Highest Population Image, Type Flag, Multiple Choice Capital), Hint reveal, Country Fact cards, Final Summary, Global Leaderboard, and World Atlas search (`Brazil`). **0 console errors, 0 failed network requests, 0 broken flags.** Polish improvements (smooth scroll-to-top on question transitions, mobile accessibility labels, responsive leaderboard columns) were applied immediately afterward and re-built cleanly.

# Kanak Chit Fund Manager

A full-stack web application for managing rotating savings groups (chit funds) — the traditional community savings system widely used across South Asia. Track groups, members, monthly contributions, and auction results from a single clean dashboard.

---

## What It Does

Chit funds are rotating savings circles where members contribute a fixed amount every month and take turns receiving the pooled sum through a bidding/auction process. Managing them manually with spreadsheets is error-prone. This app replaces that with a purpose-built ledger:

- **Group management** — Create groups with configurable pool size, monthly contribution, duration, and member count
- **Member tracking** — Add members with contact info; see at a glance who has won and who hasn't
- **Contribution ledger** — Record monthly payments per member, with paid / pending / overdue status
- **Auction results** — Log monthly winners and bid amounts; automatically calculates prize money and per-member dividend
- **Dashboard** — Live totals for collected funds, pending amounts, active groups, and recent activity
- **Archive** — Retire completed groups without deleting any financial data; restore at any time

---

## Who It's For

- **Chit fund organisers** managing one or more rotating savings groups
- **Group admins** who currently track contributions in Excel or paper ledgers
- **Developers** looking for a reference implementation of a FastAPI + React full-stack app with a contract-first API design

---

## Screenshots

> _Add screenshots here — replace the placeholders below with actual images._

| Dashboard | Group Detail | Contributions |
|-----------|-------------|---------------|
| ![Dashboard](docs/screenshots/dashboard.png) | ![Group](docs/screenshots/group-detail.png) | ![Contributions](docs/screenshots/contributions.png) |

| Auctions | Archived Groups |
|----------|-----------------|
| ![Auctions](docs/screenshots/auctions.png) | ![Archived](docs/screenshots/archived.png) |

---

## Tech Stack

### Backend
| | |
|---|---|
| **Runtime** | Python 3.11 |
| **Framework** | [FastAPI](https://fastapi.tiangolo.com/) 0.115+ |
| **ORM** | [SQLAlchemy](https://www.sqlalchemy.org/) 2.0 |
| **Database** | SQLite (file-based, zero config) |
| **Validation** | [Pydantic](https://docs.pydantic.dev/) v2 |
| **Server** | Uvicorn (ASGI) |

### Frontend
| | |
|---|---|
| **Runtime** | Node.js 24 |
| **Framework** | [React](https://react.dev/) 19 + [Vite](https://vitejs.dev/) |
| **Routing** | [Wouter](https://github.com/molefrog/wouter) |
| **Styling** | [Tailwind CSS](https://tailwindcss.com/) + [shadcn/ui](https://ui.shadcn.com/) |
| **Data fetching** | [TanStack Query](https://tanstack.com/query) (React Query) |
| **Language** | TypeScript 5.9 |
| **Package manager** | pnpm workspaces |

### API Contract
| | |
|---|---|
| **Spec** | OpenAPI 3.1 (`lib/api-spec/openapi.yaml`) |
| **Codegen** | [Orval](https://orval.dev/) → typed React Query hooks + Zod schemas |

---

## Project Structure

```
kanak-chitfund/
├── artifacts/
│   ├── api-server/          # FastAPI backend
│   │   ├── main.py          # App entry point, CORS, router registration
│   │   ├── models.py        # SQLAlchemy ORM models
│   │   ├── database.py      # SQLite setup
│   │   ├── seed.py          # Demo data (runs once on first start)
│   │   └── routers/
│   │       ├── groups.py
│   │       ├── members.py
│   │       ├── contributions.py
│   │       ├── auctions.py
│   │       └── dashboard.py
│   └── chit-fund/           # React + Vite frontend
│       └── src/
│           ├── pages/       # Route-level components
│           ├── components/  # Shared UI components
│           └── lib/         # Utilities, API client config
├── lib/
│   ├── api-spec/            # OpenAPI 3.1 spec (source of truth)
│   └── api-client-react/    # Orval-generated React Query hooks (do not edit)
└── pnpm-workspace.yaml
```

---

## Running Locally

### Prerequisites

- Python 3.11+
- Node.js 18+
- pnpm (`npm install -g pnpm`)

### 1. Clone the repo

```bash
git clone https://github.com/codedev03/kanak-chitfund.git
cd kanak-chitfund
```

### 2. Install dependencies

```bash
# Frontend + workspace packages
pnpm install

# Backend Python packages
pip install -r artifacts/api-server/requirements.txt
```

### 3. Start the backend

```bash
cd artifacts/api-server
uvicorn main:app --host 0.0.0.0 --port 8080 --reload
```

The API will be available at `http://localhost:8080`. Swagger docs at `http://localhost:8080/docs`.

On first run, the database is seeded automatically with sample groups, members, and contributions so you can explore the app right away.

### 4. Start the frontend

In a new terminal from the project root:

```bash
pnpm --filter @workspace/chit-fund run dev
```

The app will be available at `http://localhost:5173` (or the port Vite assigns).

### 5. (Optional) Regenerate API hooks

If you edit the OpenAPI spec at `lib/api-spec/openapi.yaml`:

```bash
pnpm --filter @workspace/api-spec run codegen
```

---

## API Overview

All routes are prefixed with `/api`. The full OpenAPI spec is at `lib/api-spec/openapi.yaml`.

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/dashboard` | Summary stats and recent activity |
| `GET/POST` | `/api/groups` | List (with status filter) or create groups |
| `GET/PATCH` | `/api/groups/{id}` | Get or update a group (incl. archive/restore) |
| `GET/POST` | `/api/groups/{id}/members` | List or add members |
| `DELETE` | `/api/members/{id}` | Remove a member |
| `GET` | `/api/groups/{id}/contributions/{month}` | Contribution status for a month |
| `POST` | `/api/contributions` | Record a payment |
| `GET/POST` | `/api/groups/{id}/auctions` | List or record auction results |

---

## Key Design Decisions

- **SQLite over PostgreSQL** — Zero configuration, file-based persistence, ideal for single-tenancy apps and easy local development. Swap out the `DATABASE_URL` for Postgres when scaling.
- **Contract-first API** — The OpenAPI spec is the single source of truth. Orval generates all client-side fetch logic and Zod schemas automatically, keeping the frontend and backend in sync without manual typing.
- **No permanent deletes** — Groups are archived (soft-delete), not destroyed. All financial history is always preserved and recoverable.
- **URL-driven state** — The selected month on the contributions page lives in the URL (`?month=N`) so links are shareable and the browser back button works correctly.

---

## License

MIT

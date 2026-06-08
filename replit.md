# Chit Fund Manager

A web app for managing rotating savings groups (chit funds) — track groups, members, monthly contributions, and auction results.

## Run & Operate

- `artifacts/api-server: API Server` workflow — runs the Python FastAPI backend (port 8080)
- `artifacts/chit-fund: web` workflow — runs the React + Vite frontend (port auto-assigned)
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm run typecheck` — full typecheck across all packages

## Stack

- **Frontend:** React + Vite, Tailwind CSS, shadcn/ui, TanStack Query, Wouter (routing)
- **Backend:** Python FastAPI + SQLite (via SQLAlchemy)
- **API contract:** OpenAPI 3.1 spec → Orval codegen → React Query hooks
- pnpm workspaces, Node.js 24, TypeScript 5.9

## Where things live

- `lib/api-spec/openapi.yaml` — single source of truth for API contracts
- `artifacts/api-server/main.py` — FastAPI app entry point
- `artifacts/api-server/models.py` — SQLAlchemy ORM models
- `artifacts/api-server/routers/` — route handlers (groups, members, contributions, auctions, dashboard)
- `artifacts/api-server/database.py` — SQLite setup; DB file at `artifacts/api-server/chit_fund.db`
- `artifacts/api-server/seed.py` — seed data (runs once on startup if DB is empty)
- `artifacts/chit-fund/src/` — React frontend source
- `lib/api-client-react/src/generated/` — generated React Query hooks (do not edit manually)

## Architecture decisions

- FastAPI replaces the default Express server; the api-server artifact.toml was updated to run uvicorn instead of Node.
- SQLite is used instead of PostgreSQL for simplicity and zero configuration.
- All routes are prefixed with `/api` (proxy does not rewrite paths).
- CORS is open (`allow_origins=["*"]`) for development; tighten for production.
- Seed data runs on every startup but exits early if data already exists.

## Product

- Create and manage chit fund groups with configurable contribution amounts, duration, and member count
- Track monthly contributions per member (paid/pending/overdue)
- Record monthly auction/draw results and winners
- Dashboard with total collected, pending amounts, active groups, and recent activity

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- After editing the OpenAPI spec, always run `pnpm --filter @workspace/api-spec run codegen` before changing frontend code.
- SQLite DB persists at `artifacts/api-server/chit_fund.db` — delete it to reset to seed data.
- The FastAPI server runs from the `artifacts/api-server/` directory; Python imports are relative to that directory.
- Do not add `workdir` to artifact.toml service sections — it is not a supported field.

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details

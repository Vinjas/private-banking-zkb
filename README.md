# Private Banking

Local-first personal finance app for importing bank statements, reviewing
transactions, tracking household wealth, and building useful money-management
views without sending private financial data to a cloud service.

The project is designed for a small home server or a personal workstation:
simple runtime, SQLite storage, explicit migrations, and a React frontend that
keeps financial logic in the backend.

> Screenshots and sample files in this repository use synthetic demo data only.
> Do not commit real bank exports, employer names, insurance numbers, raw pension
> certificate text, or personal SQLite databases.

## Screenshots

![Dashboard overview](docs/screenshots/dashboard.png)

![Transaction review](docs/screenshots/transactions.png)

![Wealth tracking](docs/screenshots/wealth.png)

## What It Does

- Imports ZKB CSV statements through the web UI.
- Parses, normalizes, and deduplicates transactions in the NestJS backend.
- Applies deterministic category rules before manual review.
- Tracks household members and uses a global member scope across workflows.
- Shows dashboard metrics for cashflow, cash balance, pension, assets,
  liabilities, and net worth.
- Supports transaction filtering, manual categorization, ownership, splits, and
  tags.
- Models editable assets and liabilities with dated valuations.
- Keeps second pillar pension data structured as plans, certificates, movements,
  and projection assumptions.

## Stack

| Area | Technology |
| --- | --- |
| Backend | Node.js 22+, NestJS, TypeORM |
| Database | SQLite via `better-sqlite3` |
| Frontend | React, Vite, TypeScript |
| UI | Tailwind CSS v4, Radix UI primitives, lucide icons |
| Data fetching | TanStack Query |
| Charts | Recharts |
| Deployment | Docker Compose |

## Project Structure

```text
backend/   NestJS API, migrations, CSV ingestion, categorization, analytics
frontend/  React/Vite app, reusable UI components, dashboard workflows
docs/      Architecture notes, data model decisions, samples, screenshots
```

## Quick Start

Requirements:

- Node.js `22` or newer.
- npm `10` or newer.

Install dependencies:

```bash
cd backend
npm ci

cd ../frontend
npm ci
```

Create and migrate a local SQLite database:

```bash
cd backend
npm run migration:run
```

Start the API:

```bash
cd backend
npm run start:dev
```

Start the frontend in another terminal:

```bash
cd frontend
npm run dev
```

Open the app at [http://127.0.0.1:5173](http://127.0.0.1:5173). The frontend
defaults to `http://localhost:3000` for the API. To point it somewhere else:

```bash
VITE_API_BASE_URL=http://127.0.0.1:3000 npm run dev
```

PowerShell:

```powershell
$env:VITE_API_BASE_URL = "http://127.0.0.1:3000"
npm run dev
```

## Demo Data

A synthetic ZKB-style statement is available at:

```text
docs/samples/zkb-demo-statement.csv
```

Upload it from the Import screen, or send it directly to the API:

```bash
curl -X POST http://localhost:3000/imports/bank/zkb \
  -F "file=@docs/samples/zkb-demo-statement.csv"
```

The sample contains only fictional merchants, generic household members, and
synthetic amounts.

## Docker Compose

Build and run the local stack:

```bash
docker compose up --build
```

The web app is exposed on [http://localhost:8020](http://localhost:8020). The
compose setup stores SQLite data under `./data`, which is ignored by git.

## Database And Migrations

The backend uses SQLite by default:

```text
backend/data/private-banking.sqlite
```

Override the path when needed:

```bash
SQLITE_DB_PATH=/path/to/private-banking.sqlite npm run start:dev
```

PowerShell:

```powershell
$env:SQLITE_DB_PATH = "C:\path\to\private-banking.sqlite"
npm run start:dev
```

Schema changes should be represented as TypeORM migrations. Do not enable
TypeORM `synchronize` for this app.

## Privacy Rules

- Keep real CSV exports out of git.
- Keep SQLite databases, WAL files, and local backups out of git.
- Use synthetic data for screenshots, docs, samples, tests, and seed data.
- Do not commit employer names, insurance numbers, personnel numbers, or raw
  pension certificate text.
- Prefer explicit editable records over opaque automation for financial data.

## Documentation

Useful starting points:

- [Architecture](docs/architecture.md)
- [API notes](docs/api.md)
- [Database model](docs/database.md)
- [Frontend design system](docs/frontend-design-system.md)
- [ZKB ingestion](docs/ingestion-zkb.md)
- [Planning and analytics](docs/planning-analytics.md)
- [Local server deployment](docs/deployment-local-server.md)

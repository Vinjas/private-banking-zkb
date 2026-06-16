# Backend

NestJS backend for the local personal finance app.

Planned responsibilities:

- Receive CSV uploads from the frontend.
- Parse source-specific bank formats, starting with ZKB Switzerland CSV exports.
- Normalize transactions into the internal data model.
- Deduplicate imports safely.
- Apply category rules.
- Expose transaction, category, import, and analytics endpoints.
- Persist data in SQLite for the initial MVP.

## Current Stack

- Node.js 22 or newer.
- NestJS.
- TypeORM.
- SQLite via `better-sqlite3`.
- TypeScript.

## Local Commands

Install dependencies:

```bash
npm ci
```

Run pending migrations:

```bash
npm run migration:run
```

Start the API in development mode:

```bash
npm run start:dev
```

The default database path is:

```text
./data/private-banking.sqlite
```

Override it with:

```text
SQLITE_DB_PATH=/path/to/private-banking.sqlite
```

## Planned Modules

- `imports`: file upload, import records, import summaries.
- `bank-parsers`: source-specific parsers such as `zkb`.
- `transactions`: normalized transaction storage and editing.
- `categories`: categories and category assignment.
- `category-rules`: deterministic matching rules.
- `analytics`: cashflow, spending by category, savings rate, and timelines.
- `assets`: manual snapshots for assets, liabilities, pension, and net worth.

## ZKB Import

Run the API and upload a ZKB CSV:

```bash
curl -X POST http://localhost:3000/imports/bank/zkb \
  -F "file=@/path/to/zkb-export.csv"
```

The endpoint returns an import summary with processed rows, new transactions,
duplicates, automatically categorized transactions, and uncategorized
transactions.

## Migration Policy

Do not use TypeORM `synchronize` for schema changes. Keep
`synchronize: false`, create migrations, and run them explicitly.

## Local Node Requirement

This project intentionally targets modern Node.js. npm is configured with
`engine-strict=true`, so installs fail on older runtimes instead of silently
falling back to stale dependency versions.

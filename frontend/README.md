# Frontend

Local React frontend for importing, reviewing, and visualizing personal finance
data.

## Stack

- Vite + React + TypeScript.
- Tailwind CSS v4 with project CSS tokens.
- Radix UI primitives for accessible headless components.
- `lucide-react` icons.
- TanStack Query for backend state.
- TanStack Router planned for product routes.
- React Hook Form + Zod for forms.
- Recharts for dashboard charts.

## Commands

```bash
npm install
npm run dev
npm run build
```

The dev server binds to `127.0.0.1` by default.

The API defaults to `http://localhost:3000`. For another server/IP, set:

```bash
VITE_API_BASE_URL=http://<server-ip>:3000
```

## Design System

The current first screen is a connected dashboard shell for the Midnight Island
design direction. It includes reusable components for metrics, member scope,
language selection, filters, CSV upload, transactions, assets, and navigation.

Read the design rules in `../docs/frontend-design-system.md`.

## Responsibilities

- Drag-and-drop CSV upload.
- Import result summary.
- Transaction table with filtering and category editing.
- Uncategorized transaction review queue.
- Category and rule management.
- Dashboards for cashflow, spending by category, savings rate, and net worth.
- Editable assets, liabilities, income assumptions, and pension snapshots.

The frontend should stay lightweight and avoid owning financial business logic.
Parsing, normalization, deduplication, categorization, and financial
calculations live in the backend.

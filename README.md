# SuperMart Pro

A professional supermarket management system with point-of-sale, inventory control, sales reporting, and employee management.

## Features

- **Dashboard** — Real-time sales metrics, weekly charts, top products, and recent transactions
- **Point of Sale (POS)** — Fast checkout with barcode scanning, cart management, tax calculation, and receipt printing
- **Product Management** — Full catalog with SKU, barcode, pricing, categories, and suppliers
- **Inventory Control** — Stock tracking, low-stock alerts, and stock adjustment history
- **Sales History** — Complete transaction records with receipt details
- **Reports** — Sales analytics with payment method breakdown
- **Employee Management** — Role-based access (Admin, Manager, Cashier)
- **Categories & Suppliers** — Organize products and manage vendor relationships

## Demo Accounts

| Role    | Username | Password    |
|---------|----------|-------------|
| Admin   | admin    | admin123    |
| Manager | manager  | manager123  |
| Cashier | cashier  | cashier123  |

## Quick Start

### 1. Install dependencies

```bash
cd backend && pip install -r requirements.txt
cd ../frontend && npm install && npm run build
```

### 2. Start the server

```bash
cd backend && uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

### 3. Open the app

Visit **http://localhost:8000** and sign in with one of the demo accounts above.

## Development

Run the backend and frontend separately during development:

```bash
# Terminal 1 — API server
cd backend && uvicorn app.main:app --reload --port 8000

# Terminal 2 — Frontend dev server (proxies API calls)
cd frontend && npm run dev
```

The Vite dev server runs at http://localhost:5173 and proxies `/api` to the backend.

## Tech Stack

- **Backend:** Python, FastAPI, SQLAlchemy, SQLite
- **Frontend:** React, Vite, React Router
- **Auth:** JWT with role-based access control

## API Documentation

With the server running, visit **http://localhost:8000/docs** for interactive API documentation.

## Project Structure

```
backend/
  app/
    main.py          # FastAPI application
    models.py        # Database models
    schemas.py       # Pydantic schemas
    auth.py          # Authentication utilities
    seed.py          # Demo data seeder
    routers/         # API route handlers
frontend/
  src/
    pages/           # Application pages
    components/      # Reusable UI components
    api.js           # API client
```

## License

MIT

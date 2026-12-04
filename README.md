# Meyyurai — Legal Guidance, Rights Protection & Emergency Assistance

Meyyurai is structured into three clean, independent tiers: **Frontend**, **Backend**, and **Database**.

```
meyyurai/
├── frontend/               # User Interface (React 19, TanStack Start/Router, Vite, Tailwind CSS)
│   ├── src/                # UI screens, routes, components, and state management
│   ├── public/             # Static assets, manifests, icons
│   ├── package.json        # Frontend dependencies and build scripts
│   └── .env                # Frontend environment configuration
│
├── backend/                # API Engine & SOS Service (Python, Flask, Google Gemini AI)
│   ├── app.py              # Main Flask server entrypoint (port 5000)
│   ├── db.py               # Database manager (SQLite)
│   ├── sms_service.py      # Emergency SMS dispatch
│   ├── data/               # Official statutory datasets (rights_data.json)
│   └── requirements.txt    # Python dependencies
│
├── database/               # Complete Database Hub
│   ├── supabase/           # PostgreSQL Migrations (1 to 34) & schema definitions
│   ├── sqlite/             # Local SQLite database (meyyurai.db) & backups
│   └── schemas/            # Database schema documentation (DATABASE_SCHEMA.md)
│
├── scripts/                # Development, ingestion, and verification utilities
├── package.json            # Root stack orchestrator
└── start-dev.js            # Dual-stack startup runner
```

---

## Quick Start

### 1. Run Everything (Frontend + Backend)
From the root folder (`meyyurai`):
```bash
npm run dev
```

### 2. Run Only Frontend
```bash
npm run dev:frontend
```
- Local URL: [http://localhost:8080/](http://localhost:8080/)

### 3. Run Only Backend
```bash
npm run dev:backend
```
- API URL: [http://localhost:5000/](http://localhost:5000/)

---

## Tiers & Responsibilities

1. **Frontend (`/frontend`)**:
   - Built with **TanStack Start & React 19**.
   - Handles public rights discovery, search, multilingual translation (English, Tamil, Hindi, Telugu, Malayalam), complaint drafting, and emergency SOS triggering.

2. **Backend (`/backend`)**:
   - Built with **Python / Flask**.
   - Provides REST APIs for emergency alerts, SMS delivery (MSG91/Twilio), Gemini 2.5 Flash legal Q&A, and legal action plan generation.

3. **Database (`/database`)**:
   - **Supabase**: PostgreSQL migrations (`/database/supabase/migration`), Row-Level Security (RLS) policies, and pgCrypto encryption.
   - **SQLite**: Local caching and offline emergency database (`/database/sqlite/meyyurai.db`).


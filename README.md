# AdmissionQuest Portal

A modern, transparent education discovery and admissions platform designed according to the **AdmissionQuest v13** specifications.

The project is fully segregated into **`frontend`** and **`backend`**:

```
AdmissionQuest-PROJECT/
├── frontend/    # Pure Next.js, React & Tailwind CSS UI
└── backend/     # Pure Django REST Framework API with PostgreSQL
```

---

## Architecture Overview

### 1. Backend (`/backend`)
- **Framework**: Python 3.13 + Django 5 + Django REST Framework (DRF)
- **Database**: PostgreSQL (`admissionquest_db` via `psycopg2` & `dj-database-url`) with resilient fallback
- **Design Rule**: **100% Pure REST API (JSON only)**. No Django HTML templates or views.
- **Key Endpoints**:
  - `GET /api/listings/`: Full filtering, multi-level support (`diploma,doctoral`), facet counts, reordering
  - `GET /api/institutions/<slug>/`: Detailed institution profile data
  - `POST /api/leads/`: Counselling lead capture
  - `GET /api/leads/`: Lead query endpoint
  - `GET /health/`: API health status

#### Running the Backend:
```powershell
cd backend
# Run database migrationsX
# Seed initial verified institutions and courses
# Start Django API server (runs on http://localhost:8000)
.\venv\Scripts\activate
python manage.py migrate
python manage.py seed_data
python manage.py runserver 8000

```

---

### 2. Frontend (`/frontend`)
- **Framework**: Next.js 14 App Router, React 18, TypeScript, Tailwind CSS
- **Design Tokens**: AdmissionQuest v13 (`--navy`, `--cream`, `--amber`, `--gold`, etc., Fraunces & Inter fonts)
- **Key Modules**:
  - **Part 1 Home Page (`/`)**: All 13 sections (Header, Hero Search, Explore Types, Dynamic Browse Strip, Entrance Exams, Featured Partners, Recommended, Trust Counters, Budget Filter, Transparent Rankings, Free Counselling Form, Guides & Insights, FAQ Accordion, Footer).
  - **Part 2 Listing & Filter Pages**:
    - `/boarding-schools`, `/engineering-colleges`, `/management-colleges`
    - `/{category}/{state}` and `/{category}/{state}/{city}`
    - **4-Level Filter**: Undergraduate, Postgraduate, Diploma, Doctoral with live facet counts, "any of" matching, and conditional Doctoral Mode filter (Full-time / Part-time).
  - **Part 3 Profile Pages (`/institution/[slug]`)**:
    - Sticky tabs, completeness indicator, enquiry sidebar.
    - **Courses Tab Switcher**: 4-level switcher (UG, PG, Diploma, Doctoral) with course counts, single-level switch hiding, and Doctoral-specific fields (research areas, stipends, supervisor consent).
    - **Boarding School Profile**: Class-wise fees, admissions, daily routine, academic results.
  - **Campus Comparison (`/compare`)**: Side-by-side comparison matrix for up to 3 institutions.

#### Running the Frontend:
```powershell
cd frontend

# Start Next.js development server (runs on http://localhost:3000)
npm run dev

# Or build and run production server:
npm run build
npx next start -p 3000
```

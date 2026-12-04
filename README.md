# AdmissionQuest - Full-Stack College Discovery & Super Admin Portal

A full-stack higher education discovery portal and custom super admin system.

- **Backend**: Django 5 + Django REST Framework (DRF) ONLY
- **Database**: PostgreSQL ONLY (`psycopg2-binary`)
- **Frontend**: Next.js (App Router) + Tailwind CSS + Lucide Icons
- **Authentication**: JWT via `djangorestframework-simplejwt`
- **Super Admin**: 100% Next.js-based panel at `/admin` (Default Django admin is strictly disabled)
- **API Documentation**: OpenAPI 3 / Swagger UI via `drf-spectacular`

---

## 1. Directory Structure

```text
AdmissionQuest-PROJECT/
├── backend/                        # Django REST Framework Project
│   ├── manage.py                   # Django CLI entrypoint
│   ├── requirements.txt            # Python backend dependencies
│   ├── .env                        # Local backend environment variables
│   ├── .env.example                # Example environment template
│   ├── data.json                   # Sample college JSON dataset (Engineering)
│   ├── data_management.json        # Sample college JSON dataset (Management)
│   ├── config/                     # Django core project configuration
│   │   ├── __init__.py
│   │   ├── settings.py             # PostgreSQL, JWT, CORS, Media, Spectacular configs
│   │   ├── urls.py                 # Core routing (Admin disabled, /api/ endpoints only)
│   │   ├── wsgi.py
│   │   └── asgi.py
│   ├── colleges/                   # Core Colleges & Entities App
│   │   ├── models.py               # College, Course, Fee, Placement, Cutoff, Contact, Faculty, etc.
│   │   ├── serializers.py          # DRF serializers (List, Detail, Write)
│   │   ├── views.py                # ViewSets with filtering, pagination, search
│   │   ├── urls.py                 # DRF DefaultRouter endpoints
│   │   └── management/commands/
│   │       ├── import_colleges.py  # Idempotent JSON ingestion command
│   │       └── seed_demo_colleges.py# Seeds diverse demo colleges
│   ├── sections/                   # Dynamic Homepage Sections App
│   │   ├── models.py               # FeaturedCollege, TransparentRanking, TopColleges, Trending, etc.
│   │   ├── serializers.py          # Serializers + Homepage aggregate
│   │   ├── views.py                # ViewSets + HomepageAggregateView
│   │   ├── urls.py                 # /api/sections/ routes
│   │   └── management/commands/
│   │       └── seed_sections.py    # Seeds homepage sections from database
│   ├── accounts/                   # Super Admin Authentication & Analytics App
│   │   ├── serializers.py          # JWT Token serializer & claims
│   │   ├── permissions.py          # IsSuperUserOrReadOnly & IsSuperUserOnly
│   │   ├── views.py                # Login, Me, DashboardStats, BulkImport, ExportCSV
│   │   ├── urls.py                 # /api/auth/ routes
│   │   └── management/commands/
│   │       └── create_superadmin.py# Command to create/update super admin user
│   └── media/                      # Uploaded institutional logos, covers, documents
├── frontend/                       # React (Vite) Single-Page Application
│   ├── index.html                  # HTML5 entrypoint with Google Fonts
│   ├── package.json                # React, Vite, React Router, Lucide, Tailwind dependencies
│   ├── vite.config.ts              # Vite server & proxy configuration to Django backend
│   ├── tailwind.config.ts          # Dark navy & cyber accent theme styling
│   ├── postcss.config.js           # PostCSS Tailwind plugins
│   ├── public/                     # Static assets and logos
│   └── src/
│       ├── main.tsx                # React DOM mount with BrowserRouter
│       ├── App.tsx                 # Route tree (Public pages + Guarded Admin routes)
│       ├── api/
│       │   └── client.ts           # Axios client with JWT interceptors & token refresh
│       ├── context/
│       │   └── AuthContext.tsx     # Super Admin authentication context & session guard
│       ├── components/
│       │   ├── Navbar.tsx          # Public header with brand, search, stream links, admin button
│       │   └── Footer.tsx          # Comprehensive institutional footer
│       └── pages/
│           ├── HomePage.tsx        # Dynamic database-driven homepage (7 sections)
│           ├── ListingPage.tsx     # Full-width card grid with multi-filter & pagination
│           ├── ProfilePage.tsx     # Full college profile (Contact details at TOP + tabs)
│           └── admin/              # Custom React Super Admin Panel (/admin)
│               ├── AdminLoginPage.tsx        # JWT login form
│               ├── AdminLayout.tsx           # Guarded admin layout with sidebar
│               ├── AdminDashboardPage.tsx    # Live PostgreSQL statistics & counts
│               ├── AdminCollegesPage.tsx     # Full CRUD table with delete confirm
│               ├── AdminCollegeFormPage.tsx  # Dynamic form with multiple courses & fees
│               ├── AdminSectionsPage.tsx     # Reorder & toggle homepage section colleges
│               ├── AdminBulkImportExportPage.tsx # JSON bulk upload & CSV export download
│               └── AdminLeadsPage.tsx        # Student counseling leads table
├── docker-compose.yml              # Optional PostgreSQL 16 container definition
├── DATABASE.md                     # Comprehensive database documentation with ER diagram
└── README.md                       # Complete setup, API reference, and operational guide
```

---

## 2. Prerequisites

- **Python**: Version 3.10+ (tested with Python 3.13)
- **Node.js**: Version 18+ (tested with Node.js 20+)
- **PostgreSQL**: Version 14+ running locally on port `5432` (or via Docker)

---

## 3. Step-by-Step Installation & Setup

### Step 3.1. Database Setup (PostgreSQL)

If PostgreSQL is running locally, create the database:
```sql
CREATE DATABASE admissionquest_db;
```

*(Alternatively, run the included `docker-compose.yml`: `docker compose up -d`)*

### Step 3.2. Backend Setup (Django + DRF)

1. Open a terminal in the `backend/` directory:
   ```bash
   cd backend
   ```

2. Create and activate a Python virtual environment:
   ```bash
   # Windows PowerShell:
   
python -m venv venv
.\venv\Scripts\activate
python manage.py migrate
python manage.py runserver 8000

   # macOS / Linux:
   python3 -m venv venv
   source venv/bin/activate
   ```

3. Install required backend packages:
   ```bash
   pip install -r requirements.txt
   ```

4. Configure environment variables:
   Copy `.env.example` to `.env`:
   ```bash
   # Update your PostgreSQL password if different:
   DATABASE_URL=postgresql://postgres:pradnya%4082916@localhost:5432/admissionquest_db
   DEBUG=True
   ADMIN_USERNAME=admin
   ADMIN_PASSWORD=AdminPassword@123
   ```

5. Apply PostgreSQL migrations:
   ```bash
   python manage.py migrate
   ```

6. Ingest the provided College JSON dataset:
   ```bash
   python manage.py import_colleges data.json
   ```


python manage.py migrate
python manage.py runserver 8000
python manage.py import_colleges data.json


npm install
npm run typecheck
npm run dev

  

  




7. (Optional) Seed demo colleges and homepage sections:
   ```bash
   python manage.py seed_demo_colleges
   python manage.py seed_sections
   ```
   <!-- Email: admin@admissionquest.com | Password: AdminPassword@123 -->

8. Create / update the Super Admin user:
   ```bash
   python manage.py create_superadmin
   ```
   *Default Credentials:*
   - **Username**: `admin`
   - **Password**: `AdminPassword@123`

9. Start the Django REST API server:
   ```bash
   python manage.py runserver 8000
   ```
   The backend will be live at `http://127.0.0.1:8000/`.

---

### Step 3.3. Frontend Setup (React + Vite)

1. Open a second terminal in the `frontend/` directory:
   ```bash
   cd frontend
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the Vite development server:
   ```bash
   npm run dev
   ```
   The frontend will be live at `http://localhost:5173/`.

---

## 4. Super Admin Credentials & Panel Access

Per strict specifications, the default Django Admin web interface (`/admin/`) is **completely disabled**. All administrative operations are conducted through the custom **React Super Admin Panel**.

- **Admin Login URL**: [http://localhost:5173/admin/login](http://localhost:5173/admin/login)
- **Username**: `admin`
- **Password**: `AdminPassword@123`

### How to Change Super Admin Credentials:
Run the custom management command with your desired credentials:
```bash
python manage.py create_superadmin --username pradnya --email pradnyapanchal130@gmail.com --password "pradnya@1234"
```

---

## 5. API Endpoints Reference

Interactive OpenAPI 3.0 documentation is available at:
- **Swagger UI**: [http://127.0.0.1:8000/api/docs/](http://127.0.0.1:8000/api/docs/)
- **ReDoc**: [http://127.0.0.1:8000/api/redoc/](http://127.0.0.1:8000/api/redoc/)
- **Schema JSON**: [http://127.0.0.1:8000/api/schema/](http://127.0.0.1:8000/api/schema/)

### Public Endpoints (Read-Only)

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/health/` | Health check verifying PostgreSQL connection |
| `GET` | `/api/sections/homepage/` | Aggregated active homepage sections (Featured, Rankings, Top, Trending, Testimonials, Blogs) |
| `GET` | `/api/colleges/` | Paginated listing with search, stream, state, city, ownership, and rating filters |
| `GET` | `/api/colleges/filter_options/` | Distinct states, cities, streams, and ownerships for frontend filter controls |
| `GET` | `/api/colleges/:slug/` | Full profile detail including courses, fees, cutoffs, placements, faculty, and contacts |
| `POST` | `/api/leads/` | Public student counseling enquiry form submission |

### Super Admin Endpoints (JWT Guarded)

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/auth/login/` | Obtain JWT access and refresh tokens |
| `POST` | `/api/auth/refresh/` | Refresh JWT access token |
| `GET` | `/api/auth/me/` | Current user profile and superuser permissions |
| `GET` | `/api/auth/dashboard-stats/` | Real-time counts across all database models |
| `GET` | `/api/auth/export-csv/` | Download CSV spreadsheet of all registered institutions |
| `POST` | `/api/auth/bulk-import/` | Ingest uploaded JSON file or raw JSON payload |
| `POST` | `/api/colleges/` | Create a new college record |
| `PATCH` | `/api/colleges/:slug/` | Update an existing college record |
| `DELETE` | `/api/colleges/:slug/` | Delete college with cascading relational cleanup |
| `POST` | `/api/sections/:section_name/` | Add college to homepage section |
| `PATCH` | `/api/sections/:section_name/:id/` | Reorder priority or toggle `is_active` |
| `DELETE` | `/api/sections/:section_name/:id/` | Remove college from homepage section |

---

## 6. Verification & Testing

To test the backend and database integration at any time:
```bash
cd backend
.\venv\Scripts\python.exe -c "
import os, django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()
from rest_framework.test import APIClient
client = APIClient()
print('Health:', client.get('/health/').data)
print('Colleges in DB:', client.get('/api/colleges/').data['count'])
"
```
To verify frontend production bundle compilation:
```bash
cd frontend
npm run build
```

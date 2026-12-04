# AdmissionQuest — System Architecture, Features & Brevo `.env` Setup Guide

> **Scope:** AdmissionQuest is built exclusively for **Engineering Colleges**, **Management Colleges (MBA/PGDM)**, and **Residential Boarding Schools** across India. Day Schools, Play Schools, Documents/Entrance Tests portals, and public Super Admin navigation links are intentionally excluded.

---

## 1. High-Level Architecture

- **Frontend:** Next.js 16 (App Router + Turbopack) + Tailwind CSS + Lucide Icons (`frontend/`)
- **Backend:** Django + Django REST Framework + SimpleJWT (`backend/`)
- **Database:** PostgreSQL
- **Email Provider:** Brevo v3 SMTP API (`backend/accounts/email_service.py`) with local dev fallback (`mode: "dev_fallback"`) when `BREVO_API_KEY` is not set.
- **Data Export Engine:** Excel (`.xls`), CSV, JSON, and PDF print/export (`frontend/src/lib/exportData.ts` & `frontend/src/components/DataActionsBar.tsx`) available across tables and logs.

---

## 2. Authentication, Security & Brevo Email OTP

### Portals & Routes
- **Student / Parent Login:** `/login`
- **Student / Parent Registration:** `/register`
- **Forgot Password (OTP Reset):** `/forgot-password`
- **Institution Owner Login:** `/owner/login`
- **Institution Registration (Partner Onboarding):** `/institution/register`
- **Super Admin Login (Direct URL only — hidden from public navbar/footer):** `/super-admin/login`

### Security Mechanisms
1. **Image Security Code (SVG Captcha):**
   - `GET /api/auth/captcha/` generates a time-limited `ImageCaptchaChallenge` (`token` + base64 SVG `image`).
   - Rendered via `frontend/src/components/ImageCaptchaField.tsx` with refresh button.
   - Single-use verification (`verify_captcha_challenge`) on OTP send and registration.
2. **Brevo Email OTP Verification:**
   - `POST /api/auth/send-otp/` creates a 6-digit `EmailOTP` (10-minute expiry) and sends it via `send_brevo_email()`.
   - `POST /api/auth/verify-otp/` validates the OTP before registration or password reset completes.
3. **JWT Session & Branded Loader:**
   - `POST /api/auth/portal-login/` issues JWT `access` & `refresh` tokens along with user bundle (`team_member_id`, `team_scope`, `team_permissions`, `owner_id`, `organization_name`).
   - `frontend/src/components/PortalLoadingLogo.tsx` renders the AdmissionQuest branded loading state.

---

## 3. Role-Based Access, Teams & Mandatory Approval Workflows

### A. Super Admin Approval Gate for Owner Changes (Except Appearance)
- **Model & API:** `OwnerChangeRequest` (`backend/accounts/models.py`) + `/api/auth/owner-changes/` (`OwnerChangeRequestViewSet`).
- **Behavior:**
  - Any non-appearance edit or creation submitted from the Owner Panel (e.g., fee structures, profile updates, media, results, announcements, institution creation) is saved as a pending `OwnerChangeRequest` or `InstitutionRegistration`.
  - `/owner/appearance` applies immediately without requiring Super Admin approval.
  - Super Admin reviews requests in `/super-admin` (`ApprovalsCrmAdmin.tsx`) and can:
    - **Approve** (`POST /api/auth/owner-changes/{id}/approve/`) — updates status, logs `AuditLog`, creates `UserNotification`, and sends Brevo email.
    - **Reject with Mandatory Reason** (`POST /api/auth/owner-changes/{id}/reject/`) — returns HTTP `400` if `reason` is empty; otherwise stores `rejection_reason`, notifies the owner in-app and via Brevo email.
  - Owners track all pending/approved/rejected submissions and rejection reasons in `/owner/approvals`.

### B. Granular Teams & Permission Requests (Both Owner & Super Admin Panels)
- **Models & APIs:** `TeamMember` (`/api/auth/team-members/`) and `PermissionRequest` (`/api/auth/permission-requests/`).
- **Owner Team (`/owner/team`):** Institution Owners can invite staff members with specific permission keys (e.g., `leads_view`, `fee_edit`, `admissions_manage`).
- **Super Admin Team (`/super-admin` -> Admin Team tab):** Super Admins can create staff accounts (`scope='admin'`) with scoped permissions.
- **Permission Escalation:** If a team member needs access to an action outside their assigned `permissions` array, they submit a `PermissionRequest`, which the Owner or Super Admin can `approve` (automatically appending the permission to `TeamMember.permissions`) or `reject`.

### C. Direct Enquiry Tickets Routing
- **Model & API:** `SupportTicket` (`/api/auth/tickets/`).
- **Flow:** Enquiry tickets created by Students/Parents (`/account/support`) or Owners (`/owner/support`) are routed directly into the Super Admin Enquiry Tickets queue (`ApprovalsCrmAdmin.tsx`).

---

## 4. Portal Sidebars & Routes

### Student / Parent Panel (`/account/*`)
- `/account` — Overview Dashboard
- `/account/profile` — Student Profile
- `/account/children` — Applicant / Child Profiles
- `/account/saved` — Saved Institutions
- `/account/compare` — Shortlisted Comparison
- `/account/basket` — Application Basket
- `/account/apply` — Common Application
- `/account/applications` — Submitted Applications
- `/account/offers` — Admission Offers
- `/account/counselling` — Counselling Sessions
- `/account/enquiries` — Sent Enquiries
- `/account/calendar` — Admission Deadlines Calendar
- `/account/reviews` — My Reviews
- `/account/notifications` — Notifications
- `/account/support` — Enquiry Tickets (Direct to Super Admin)
- `/account/appearance` — Theme & Appearance

### Institution Owner Panel (`/owner/*`)
- `/owner/dashboard` — Overview
- `/owner/analytics` — Traffic & Conversion Analytics
- `/owner/institutions` — My Institutions
- `/owner/schools/new` — Add New Institution (Approval-gated)
- `/owner/profile` — Institution Profile Updates (Approval-gated)
- `/owner/media` — Campus Gallery & Media (Approval-gated)
- `/owner/results` — Academic & Placement Results (Approval-gated)
- `/owner/announcements` — Notices & Announcements (Approval-gated)
- `/owner/approvals` — Approval Status & Rejection Reasons
- `/owner/leads` — Counselling Leads CRM
- `/owner/admissions` — Applications & Seat Management
- `/owner/enquiries` — Student Enquiries
- `/owner/selection` — Shortlist & Interview Selection
- `/owner/reviews` — Reviews & Replies
- `/owner/subscription` — Subscription Plans
- `/owner/checkout` — Test Checkout & Plan Activation (`/api/subscriptions/test-checkout/`)
- `/owner/billing` — Payments & Invoices (`/api/payments/`, `/api/invoices/`)
- `/owner/team` — Owner Team & Permission Requests
- `/owner/support` — Enquiry Tickets (Direct to Super Admin)
- `/owner/appearance` — Portal Appearance (Applies Immediately)

### Super Admin Panel (`/super-admin`)
- Engineering & Management Colleges Directory, Add College, Fees & Courses, Cutoffs & Placements, Media & Highlights
- Boarding Schools Directory, Add Boarding School, Class Fees & Admissions, Results, Alumni & Media
- **Listing & Editorial SEO (`LandingPagesSeoAdmin.tsx`):**
  - Full CRUD for `ListingPageSEO` (`/api/sections/seo-pages/`) including **Manual Stats Override** (`manual_stats_override`) for `institution_count`, `fee_min`, `fee_max`, `avg_fee`, `avg_rating`, `review_count`, `ranking_mode` (`weighted` / `rating_desc` / `fee_asc`), `rating_weight`, and `fee_weight`.
  - Auto-recalculate stats (`POST /api/sections/seo-pages/{id}/recalculate-stats/`).
  - Version history & one-click restore (`LandingPageVersion` + `POST /api/sections/seo-pages/{id}/restore-version/`).
  - `TopRankingList` (`/api/sections/top-lists/`) and `EditorialContent` (`/api/sections/editorial-content/`).
  - **Below-Listing SEO Content:** Rendered dynamically on `/colleges` and `/boarding-schools` via `frontend/src/components/BelowListingSeoBlock.tsx`.
- **Plans CRUD & Billing (`PlansBillingAdmin.tsx`):** Create/Edit/Toggle Active/Delete `SubscriptionPlan`, view `PaymentRecord`, `InvoiceRecord`, and `RefundRecord`.
- **Approvals, Users, Enquiry Tickets & Admin Team (`ApprovalsCrmAdmin.tsx`):** Institution Registrations, Owner Change Approvals (Approve / Reject with Reason), Enquiry Tickets, Broadcasts, Audit Logs, and Admin Team + Permission Requests.

---

## 5. Public Pages (Gurukul Gateway Feature Parity)

- **Directories & Profiles:** `/`, `/colleges`, `/boarding-schools`, `/college/[slug]`, `/boarding-school/[slug]`
- **About:** `/about`, `/about/rankings`, `/about/verification`, `/about/team`
- **Compare & Rankings:** `/compare`, `/top-schools`
- **Admissions:** `/admissions`, `/admissions/dates`, `/admissions/process`, `/admissions/scholarships`
- **Editorial & Resources:** `/blogs`, `/guides`, `/news`, `/videos`, `/stories`, `/faq`, `/careers`, `/list-your-school`
- **Legal:** `/privacy`, `/terms`, `/refund`

---

## 6. How to Configure Brevo Email (`.env` Setup)

### Step 1: Get Your Brevo Credentials
1. Log in to **Brevo** (`https://app.brevo.com`).
2. Go to **SMTP & API** -> **API Keys** -> **Generate a new API key** (copy the `xkeysib-...` key).
3. Go to **Senders, Domains & Dedicated IPs** -> verify your sender email address (e.g., `noreply@admissionquest.in`).

### Step 2: Configure Environment Variables

#### A. Localhost (`backend/.env`)
Add or update the following keys in `backend/.env`:
```env
BREVO_API_KEY=xkeysib-your-actual-brevo-api-key
BREVO_SENDER_EMAIL=noreply@yourdomain.com
BREVO_SENDER_NAME=AdmissionQuest
```
Restart the Django server (`python manage.py runserver 127.0.0.1:8000`) after saving.
*(Note: When `BREVO_API_KEY` is blank in `DEBUG=True`, the backend uses `dev_fallback` mode and returns `dev_otp` in the `/api/auth/send-otp/` response for local testing.)*

#### B. Render (Backend Production)
1. Open your **Render Dashboard** -> select the **AdmissionQuest Django Backend** Web Service.
2. Go to **Environment** -> **Add Environment Variable**:
   - `BREVO_API_KEY` = `xkeysib-...`
   - `BREVO_SENDER_EMAIL` = `noreply@yourdomain.com`
   - `BREVO_SENDER_NAME` = `AdmissionQuest`
3. Click **Save Changes** (Render will automatically redeploy with live Brevo email delivery).

#### C. Vercel (Frontend Production)
1. Open your **Vercel Dashboard** -> select the **AdmissionQuest Frontend** project.
2. Go to **Settings** -> **Environment Variables** and verify:
   - `NEXT_PUBLIC_API_URL` = `https://your-render-backend-url.onrender.com/api`
3. Redeploy if you updated `NEXT_PUBLIC_API_URL`. (Brevo keys stay strictly on the Django backend, never in `NEXT_PUBLIC_*`.)

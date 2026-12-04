# AdmissionQuest — Testing Report & Manual QA Guide

## 1. Automated Tests Executed & Observed Results

The following automated checks were executed against the live Django (`127.0.0.1:8000`) + PostgreSQL backend and Next.js production server (`127.0.0.1:3000`):

### A. Build & Static Checks
- **Django System Check (`python manage.py check`):** `System check identified no issues (0 silenced).`
- **Next.js Production Build (`npm run build`):** Exited with code `0`; compiled in `11.0s`, TypeScript passed in `18.7s`, and all `70/70` App Router routes generated cleanly.

### B. Live API, Security, Workflow, Concurrency & Route Tests (`18/18` Passed)
1. **Image Captcha (`GET /api/auth/captcha/`):** PASS — returned valid `token` and `data:image/svg+xml;base64,...` image.
2. **Send Email OTP (`POST /api/auth/send-otp/`):** PASS — verified captcha challenge and generated 6-digit `EmailOTP` (`mode=dev_fallback` when `BREVO_API_KEY` is unset).
3. **Verify Email OTP (`POST /api/auth/verify-otp/`):** PASS — validated OTP code.
4. **Student Registration w/ OTP & Captcha (`POST /api/auth/register/`):** PASS (`HTTP 201`) — created user & issued JWT tokens.
5. **Owner Registration w/ OTP & Captcha (`POST /api/auth/register/`):** PASS (`HTTP 201`) — created owner account & issued JWT tokens.
6. **Student Portal Login (`POST /api/auth/portal-login/`):** PASS (`HTTP 200`).
7. **Owner Portal Login (`POST /api/auth/portal-login/`):** PASS (`HTTP 200`).
8. **Super Admin Login (`POST /api/auth/portal-login/`):** PASS (`HTTP 200`).
9. **Enquiry Ticket Routing (`POST /api/auth/tickets/`):** PASS — student ticket appeared directly in Super Admin's `/api/auth/tickets/` inbox.
10. **Owner Change Submission (`POST /api/auth/owner-changes/`):** PASS — submitted pending change request.
11. **Owner Change Reject Requires Reason (`POST /api/auth/owner-changes/{id}/reject/`):** PASS — empty `reason` returned `HTTP 400`; non-empty `reason` returned `HTTP 200` with `status: "rejected"`.
12. **Owner Change Approve (`POST /api/auth/owner-changes/{id}/approve/`):** PASS — returned `HTTP 200` with `status: "approved"`.
13. **Owner Team Member Creation (`POST /api/auth/team-members/`):** PASS — created scoped staff account.
14. **Team Permission Request Submit & Approve (`POST /api/auth/permission-requests/` + `/approve/`):** PASS — team member requested `fee_edit`, owner approved, and `fee_edit` was added to `permissions`.
15. **SubscriptionPlan CRUD + Test Checkout + Toggle Active + Safe Delete:** PASS — created plan, activated via `/api/subscriptions/test-checkout/` (generated invoice `INV-202612-00004`), toggled active status, and deleted cleanly (`HTTP 204`).
16. **ListingPageSEO CRUD + Manual Stats Override + Recalculate + Version Restore:** PASS — created SEO page, ran `recalculate-stats`, and restored version history.
17. **Concurrency Load Test:** PASS — `50/50` parallel `GET /api/colleges/?limit=5` requests succeeded (`HTTP 200`) in `3.39s`.
18. **Frontend Route Verification (`37` routes):** PASS — all 37 public, auth, student (`/account/*`), owner (`/owner/*`), and super-admin routes returned `HTTP 200`.

---

## 2. How to Manually Test Every Feature Yourself

### 1. Public Website & Navigation Checks
1. Open `http://127.0.0.1:3000/`.
2. Verify:
   - **AdmissionQuest** branding is shown (no Gurukul logo).
   - **NO Super Admin button/link** appears anywhere in the navbar, hero, or footer.
   - **NO Day Schools or Play Schools** appear anywhere — only **Engineering**, **Management**, and **Boarding Schools**.
3. Scroll to the bottom of `/colleges` and `/boarding-schools` to verify the **Below-Listing SEO Content** block renders dynamically.
4. Visit `/compare`, `/about`, `/admissions`, `/blogs`, `/guides`, `/news`, `/videos`, `/stories`, `/faq`, `/top-schools`, `/careers`, `/list-your-school`, `/privacy`, `/terms`, `/refund`.

### 2. Security, Image Captcha & Brevo OTP Registration
1. Go to `http://127.0.0.1:3000/register` (or `/institution/register`).
2. Enter your email, solve the **Image Security Code (Captcha)**, and click **Send OTP**.
3. Check your email inbox (if `BREVO_API_KEY` is configured in `backend/.env`) or the dev OTP helper shown locally.
4. Enter the OTP, complete registration, and confirm you are logged into `/account` (or `/owner/dashboard`).

### 3. Student / Parent Panel (`/account`)
1. Log in at `/login` and confirm the full sidebar loads (and **Documents** & **Entrance Tests** are NOT present).
2. Open `/account/support`, submit an **Enquiry Ticket**, and verify it appears immediately in the Super Admin Panel under **Approvals, Users & Tickets -> Enquiry Tickets**.
3. Test `/account/appearance` to confirm theme preferences apply immediately.

### 4. Institution Owner Panel (`/owner/dashboard`) & Mandatory Approval Gate
1. Log in at `/owner/login`.
2. Go to `/owner/profile` or `/owner/schools/new` and submit a change.
   - Verify it creates a **Pending** item in `/owner/approvals` rather than overwriting public data immediately.
3. Go to `/owner/appearance` and change a theme setting — verify it applies **immediately** without waiting for Super Admin approval.
4. Go to `/owner/team`, create a staff member with limited permissions (e.g., `leads_view`), log in as that staff member, and submit a **Permission Request** for `fee_edit`. Approve it from the Owner account.
5. Go to `/owner/subscription` -> `/owner/checkout`, activate a plan using **Test Checkout**, and verify the invoice appears in `/owner/billing`.

### 5. Super Admin Panel (`/super-admin/login` -> `/super-admin`)
1. Open **Approvals, Users & Tickets**:
   - Test **Reject** on a pending Owner Change with an empty reason (should block) and with a valid reason (should reject and notify the owner).
   - Test **Approve** on another pending change.
   - View **Enquiry Tickets** sent from Student/Owner portals and update status.
   - Open **Admin Team** to create Super Admin staff with granular permissions.
2. Open **Listing & Editorial SEO**:
   - Edit a listing page's SEO fields, toggle **Manual Stats Override**, edit `institution_count`, `fee_min`, `fee_max`, `avg_fee`, `avg_rating`, `review_count`, `ranking_mode`, `rating_weight`, and `fee_weight`, and save.
   - Verify **Below-Listing SEO Content** updates on `/colleges` or `/boarding-schools`.
3. Open **Plans CRUD & Billing** and any table/log with **Download (Excel / CSV / JSON / PDF)** and **Delete** buttons to verify exports and deletions work cleanly.

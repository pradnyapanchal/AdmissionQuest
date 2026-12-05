# AdmissionQuest — Live QA & Repair Report (Random Data & Verified Emails)

**Test Date:** 2026-12-05  
**Target Environment:** Live Django REST API (`127.0.0.1:8000`) + PostgreSQL + Next.js Production Build (`127.0.0.1:3000`)

---

## 1. Issues Discovered & Repaired During Live Testing

1. **Smart Search (`backend/colleges/smart_search.py`):**
   - **Issue Found:** Single-letter/alphabet and general queries (`"A"`, `"xyznoinstitution99999"`) raised `FieldError` (`HTTP 500`) because `College` `ArrayField`s (`streams`, `specialties`) used `__icontains` and `BoardingSchool` used `board`, `school_type`, and `annual_fee_inr` instead of the actual schema fields (`boards`, `boarding_type`, `annual_fee_min_inr`).
   - **Repair Applied:** Updated `smart_search.py` to use `__overlap` for `ArrayField`s (`streams`, `specialties`, `boards`, `categories`) and corrected `BoardingSchool` field names (`boards`, `boarding_type`, `annual_fee_min_inr`). Re-tested and verified `HTTP 200` across Hindi, SEO intent (`top 10 best`), single-alphabet (`A`), and zero-match queries.

2. **Entry Promo Modal Captcha Props (`frontend/src/components/EntryPromoModal.tsx`):**
   - **Issue Found:** Next.js TypeScript check caught prop mismatch (`value` / `onChange` vs `token` / `code` / `onTokenChange` / `onCodeChange`) on `<ImageCaptchaField />`.
   - **Repair Applied:** Updated `<ImageCaptchaField />` props in `EntryPromoModal.tsx` to match `ImageCaptchaFieldProps` and re-ran `npm run build` (`0` errors, all `70/70` routes built).

3. **Permission Request Auto-Assignment (`backend/accounts/serializers.py`):**
   - **Issue Found (Earlier Suite):** `PermissionRequestSerializer` required `team_member` in request payload even though `perform_create` auto-resolves the logged-in `TeamMember`.
   - **Repair Applied:** Added `team_member`, `reviewed_by`, and `status` to `read_only_fields` so team members can submit permission requests directly.

---

## 2. Final Live QA Test Results (`13/13` Passed)

All temporary QA rows created with random IDs/emails were cleaned up after verification so existing database records remain untouched.

| # | Test Area (Random Data & Verified Emails) | Result | Observed Details |
|---|---|---|---|
| 1 | Student Registration w/ Image Captcha & Verified Email OTP | **PASS** | `HTTP 201`, JWT tokens issued |
| 2 | Forgot Password Email OTP Reset + Student Login | **PASS** | `HTTP 200` reset + `HTTP 200` login |
| 3 | Institution Owner Registration w/ Captcha & Verified Email OTP | **PASS** | `HTTP 201`, JWT tokens issued |
| 4 | Super Admin Login | **PASS** | `HTTP 200` |
| 5 | Smart Multilingual Search (`इंजीनियरिंग`, `top 10 best`, `A`, `xyznoinstitution99999`) | **PASS** | `hindi=20`, `top10=10`, `alpha=20`, `none=0` (`found: false`) |
| 6 | Super Admin `POST /api/set-rank/` + Default & Personalized Recommendations | **PASS** | `default_src=default_best_ranked_featured`, `per_src=user_favourites_and_history` |
| 7 | Counselling Lead Create + All 6 Stages (`new` -> `contacted` -> `interested` -> `application_sent` -> `enrolled` -> `closed`) + Delete | **PASS** | `HTTP 201` create, all 6 `PATCH` transitions `200`, `DELETE 204` |
| 8 | Compare Institutions (`POST /api/saved/toggle/` w/ `in_compare: true` + fetch) | **PASS** | `in_compare=True` persisted & fetched |
| 9 | Owner Change Approve + Revert (`POST /api/auth/owner-changes/{id}/revert/`) + Live Notification Bell API | **PASS** | Reverted to `pending`; `3` live notifications fetched & marked read |
| 10 | InstitutionRegistration Approve + Revert (`POST /api/auth/registrations/{id}/revert/`) | **PASS** | Reverted cleanly to `pending` |
| 11 | Subscription Plan CRUD + Modify (`PATCH`) + Test Checkout + Delete | **PASS** | Created, modified price `2999 -> 3999`, activated checkout, deleted |
| 12 | Zero `#` Hash Links in `HomeClient.tsx` | **PASS** | No `href="#..."` present |
| 13 | Core Frontend Routes HTTP 200 Check (`8` routes) | **PASS** | All `200 OK` |

**Overall Score:** `13/13` checks passed (`exit code 0`).

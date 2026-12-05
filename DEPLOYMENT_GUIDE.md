# AdmissionQuest — Production Deployment Guide

This guide walks you through deploying the **AdmissionQuest** full-stack platform:
- **Frontend (`frontend/`)**: Next.js 16 (App Router) → **Vercel**
- **Backend (`backend/`)**: Django + Django REST Framework → **Render**
- **Database**: Managed **PostgreSQL** (Render PostgreSQL or Neon/Supabase)
- **Email / OTPs**: **Brevo** (SMTP / API)
- **Uploaded Images (`/media/uploads/...`)**: Persistent Disk on Render (or S3/Cloudinary)

---

## 1. Push Latest Code to GitHub
Make sure your latest changes are committed and pushed to your GitHub repository (`main` branch):
```bash
git add -A
git commit -m "Production-ready Super Admin, Image Upload, Lead Gating, Custom Tabs & SEO updates"
git push origin main
```

---

## 2. Create Managed PostgreSQL Database (Render)
1. Log in to [Render Dashboard](https://dashboard.render.com/) and click **New → PostgreSQL**.
2. Choose a name (e.g., `admissionquest-db`), region close to your users (e.g., Singapore / Frankfurt), and plan.
3. After creation, copy the **Internal Database URL** (for Render backend) and **External Database URL** (if migrating local data).

### Optional: Migrate Your Local PostgreSQL Data to Production
If you want to copy all existing colleges, boarding schools, blogs, and plans from your local database:
```bash
# Export from local PostgreSQL
pg_dump -U postgres -d admissionquest -F c -f admissionquest_backup.dump

# Restore to Render External Database URL
pg_restore --no-owner --no-acl -d "<RENDER_EXTERNAL_DATABASE_URL>" admissionquest_backup.dump
```

---

## 3. Deploy Django Backend on Render
1. In Render Dashboard, click **New → Web Service** and connect your GitHub repository.
2. Configure the service:
   - **Root Directory**: `backend`
   - **Runtime**: `Python 3`
   - **Build Command**:
     ```bash
     pip install -r requirements.txt && python manage.py collectstatic --noinput && python manage.py migrate
     ```
   - **Start Command**:
     ```bash
     gunicorn core.wsgi:application --bind 0.0.0.0:$PORT --workers 3 --timeout 120
     ```
     *(Verify your WSGI module name in `backend/` — if your project folder is `core` or `admissionquest`, match `<folder>.wsgi:application`.)*

3. **Persistent Disk for Uploaded Images (Important!)**:
   - In your Render Web Service → **Disks** → **Add Disk**:
     - **Name**: `aq-media`
     - **Mount Path**: `/var/data/media`
     - **Size**: `5 GB` (or as needed)
   - Set `MEDIA_ROOT=/var/data/media` in Environment Variables so JPG/PNG uploads from Super Admin & Blog CMS persist across deploys.

4. **Backend Environment Variables** (Render → Environment):
   ```env
   DEBUG=False
   SECRET_KEY=<generate-a-long-random-50-char-secret>
   DATABASE_URL=<RENDER_INTERNAL_DATABASE_URL>
   ALLOWED_HOSTS=api.yourdomain.com,your-render-service.onrender.com
   CORS_ALLOWED_ORIGINS=https://yourdomain.com,https://www.yourdomain.com,https://your-vercel-app.vercel.app
   CSRF_TRUSTED_ORIGINS=https://yourdomain.com,https://www.yourdomain.com,https://your-vercel-app.vercel.app

   # Brevo Email / OTP Settings
   EMAIL_BACKEND=django.core.mail.backends.smtp.EmailBackend
   EMAIL_HOST=smtp-relay.brevo.com
   EMAIL_PORT=587
   EMAIL_USE_TLS=True
   EMAIL_HOST_USER=<your-brevo-smtp-login>
   EMAIL_HOST_PASSWORD=<your-brevo-smtp-key>
   DEFAULT_FROM_EMAIL=AdmissionQuest <noreply@yourdomain.com>
   BREVO_API_KEY=<your-brevo-api-key>

   # Media Storage
   MEDIA_ROOT=/var/data/media
   ```

5. Click **Deploy Web Service** and verify `https://your-render-service.onrender.com/api/colleges/` returns JSON.

---

## 4. Deploy Next.js Frontend on Vercel
1. Log in to [Vercel Dashboard](https://vercel.com/) → **Add New → Project** → Import your GitHub repo.
2. Configure Build Settings:
   - **Framework Preset**: `Next.js`
   - **Root Directory**: `frontend`
   - **Install Command**: `npm install`
   - **Build Command**: `npm run build`
3. Add **Environment Variables**:
   ```env
   NEXT_PUBLIC_API_URL=https://your-render-service.onrender.com/api
   ```
   *(If your frontend uses `NEXT_PUBLIC_MEDIA_URL` or proxies `/media`, ensure `next.config.ts` allows images from your Render backend domain.)*
4. Click **Deploy**.

---

## 5. Custom Domain & SSL Setup
1. **Frontend Domain (`yourdomain.com` & `www.yourdomain.com`)**:
   - In Vercel → Project Settings → **Domains**, add `yourdomain.com` and `www.yourdomain.com`.
   - Point your DNS `A` record (`@` → `76.76.21.21`) and `CNAME` (`www` → `cname.vercel-dns.com`).
2. **Backend API Subdomain (`api.yourdomain.com`)**:
   - In Render → Custom Domains, add `api.yourdomain.com`.
   - Add a `CNAME` record in your DNS (`api` → `your-render-service.onrender.com`).
   - Update `NEXT_PUBLIC_API_URL=https://api.yourdomain.com/api` in Vercel and redeploy.

---

## 6. Post-Deployment Verification Checklist
- [ ] **Homepage** loads live counts & featured institutions (`https://yourdomain.com`).
- [ ] **Super Admin Login** (`/super-admin/login`) works with Email, Password, and **Security Image Code (Captcha)**, and keeps session after refresh.
- [ ] **Image Uploads** in Super Admin & Blog CMS upload JPG/PNG files and render cleanly.
- [ ] **Institution Profiles** (`/college/<slug>`) render Overview, Courses, Fees, Admissions, Cutoffs, Placements, Scholarships (separate tab), Reviews, Campus & Contact, plus any Custom Tabs.
- [ ] **Owner Portal** (`/owner/login`): Free-plan owners see 1 lead preview with masked phone/email + Upgrade prompt; Paid-plan owners see full leads.
- [ ] **Sitemap & Redirects**: `/sitemap.xml` returns live URLs and 301/410 redirects resolve properly.

# AdmissionQuest — Hostinger VPS Production Deployment Guide

This platform runs directly on your **Hostinger VPS** (Nginx + Gunicorn + Next.js + PostgreSQL + Domain/Gmail SMTP). No Railway, Render, or Vercel services are used.

---

## 1. Push Latest Code to GitHub
```bash
git add -A
git commit -m "Update AdmissionQuest"
git push origin main
```

---

## 2. Hostinger VPS Architecture
- **Frontend (`frontend/`)**: Next.js 16 on `127.0.0.1:3002` (reverse-proxied by Nginx for `https://www.admissionquest.com`)
- **Backend (`backend/`)**: Django + DRF + Gunicorn on `127.0.0.1:8002` (`/api/*` and `/media/*` proxied via Next.js / Nginx)
- **Database**: Local PostgreSQL (`admissionquest_db`)
- **Email / OTPs**: Database-backed SMTP (`smtp.gmail.com` / Domain SMTP) configured in `/super-admin` -> Email Templates & SMTP Settings
- **Uploaded Images (`/media/...`)**: Stored directly on VPS disk under `backend/media/`

---

## 3. Environment Variables (VPS Only)

### Backend (`backend/.env`)
```env
DEBUG=False
SECRET_KEY=<generate-a-long-random-50-char-secret>
DATABASE_URL=postgresql://postgres:<password>@127.0.0.1:5432/admissionquest_db
ALLOWED_HOSTS=localhost,127.0.0.1,admissionquest.com,www.admissionquest.com,191.215.52.117
CORS_ALLOWED_ORIGINS=https://admissionquest.com,https://www.admissionquest.com
CSRF_TRUSTED_ORIGINS=https://admissionquest.com,https://www.admissionquest.com
```

### Frontend (`frontend/.env.local`)
```env
NEXT_PUBLIC_API_ORIGIN=http://127.0.0.1:8002
BACKEND_URL=http://127.0.0.1:8002
```

---

## 4. Deploy / Update on Hostinger VPS
```bash
cd /opt/development/developers/Pradnya/AdmissionQuest && bash deploy.sh
```
Or manually:
```bash
cd /opt/development/developers/Pradnya/AdmissionQuest && git pull origin main && \
cd backend && ../venv/bin/python manage.py migrate --noinput && \
(fuser -k -9 8002/tcp 2>/dev/null || true); sleep 1; (nohup setsid ../venv/bin/python -m gunicorn config.wsgi:application --bind 0.0.0.0:8002 --workers 2 --threads 4 --timeout 60 > /tmp/aq_backend.log 2>&1 < /dev/null &) && \
cd ../frontend && rm -rf .next && npm run build && \
(fuser -k -9 3002/tcp 2>/dev/null || true); sleep 1; (nohup setsid ./node_modules/.bin/next start -p 3002 -H 0.0.0.0 > /tmp/aq_frontend.log 2>&1 < /dev/null &)
```

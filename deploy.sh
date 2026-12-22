#!/usr/bin/env bash
set -e

APP_DIR="/opt/development/developers/Pradnya/AdmissionQuest"
cd "$APP_DIR"

echo "==> Pulling latest code from GitHub..."
git pull origin main

echo "==> Updating backend (Django)..."
[ -f "$APP_DIR/requirements.txt" ] && ./venv/bin/pip install -r "$APP_DIR/requirements.txt"
./venv/bin/python backend/manage.py migrate --noinput
./venv/bin/python backend/manage.py collectstatic --noinput

fuser -k -9 8002/tcp 2>/dev/null || true
sleep 1
cd "$APP_DIR/backend"
nohup setsid "$APP_DIR/venv/bin/python" -m gunicorn config.wsgi:application \
  --bind 0.0.0.0:8002 --workers 2 --threads 4 --timeout 60 --max-requests 1000 --max-requests-jitter 100 \
  > /tmp/aq_backend.log 2>&1 < /dev/null &

echo "==> Building & starting frontend (Next.js)..."
cd "$APP_DIR/frontend"
NODE_OPTIONS="--max-old-space-size=1536" npm run build

fuser -k -9 3002/tcp 2>/dev/null || true
sleep 2
NODE_OPTIONS="--max-old-space-size=1024" nohup setsid ./node_modules/.bin/next start -p 3002 -H 0.0.0.0 \
  > /tmp/aq_frontend.log 2>&1 < /dev/null &

sleep 2
echo "==> Done! Frontend: http://191.215.52.117:3002 | Backend: http://191.215.52.117:8002/api"

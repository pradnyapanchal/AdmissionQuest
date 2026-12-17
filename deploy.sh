#!/usr/bin/env bash
set -e

APP_DIR="/opt/development/developers/Pradnya/AdmissionQuest"
cd "$APP_DIR"

echo "==> Pulling latest code from GitHub..."
git pull origin main

echo "==> Updating backend (Django)..."
./venv/bin/pip install -r backend/requirements.txt
./venv/bin/python backend/manage.py migrate --noinput
./venv/bin/python backend/manage.py collectstatic --noinput

pkill -u "$USER" -f "gunicorn.*8002" || true
sleep 1
cd "$APP_DIR/backend"
nohup "$APP_DIR/venv/bin/python" -m gunicorn config.wsgi:application \
  --bind 0.0.0.0:8002 --workers 2 \
  > "$APP_DIR/backend.log" 2>&1 < /dev/null &

echo "==> Building & starting frontend (Next.js)..."
cd "$APP_DIR/frontend"
npm ci
npm run build

pkill -u "$USER" -f "next-server" || true
pkill -u "$USER" -f "next start.*3002" || true
sleep 1
nohup npx next start -p 3002 -H 0.0.0.0 \
  > "$APP_DIR/frontend.log" 2>&1 < /dev/null &

sleep 2
echo "==> Done! Frontend: http://191.215.52.117:3002 | Backend: http://191.215.52.117:8002/api"

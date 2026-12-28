#!/usr/bin/env bash
set -euo pipefail

APP_DIR="/var/www/gifts-vibears-in"
APP_PORT="3010"
SERVICE_NAME="gifts-vibears-in"

SUDO=""
if [ "$(id -u)" -ne 0 ]; then
  SUDO="sudo"
fi

if [ -d "$HOME/.nvm/versions/node" ]; then
  LATEST_NVM_NODE="$(ls -1 "$HOME/.nvm/versions/node" | sort -V | tail -n1 || true)"
  if [ -n "$LATEST_NVM_NODE" ]; then
    export PATH="$HOME/.nvm/versions/node/$LATEST_NVM_NODE/bin:$PATH"
  fi
fi

echo "==> Checking Node.js (>=20) & Nginx prerequisites..."
command -v node >/dev/null 2>&1 || { echo "Node.js 20+ is required on the VPS."; exit 1; }
NODE_MAJOR="$(node -p "process.versions.node.split('.')[0]")"
if [ "$NODE_MAJOR" -lt 20 ]; then
  echo "Node.js 20+ required; found $(node -v)"
  exit 1
fi
command -v nginx >/dev/null 2>&1 || { echo "Nginx is required on the VPS."; exit 1; }

$SUDO mkdir -p "$APP_DIR/public/uploads"
$SUDO chown -R "$(id -un):$(id -gn)" "$APP_DIR"
cd "$APP_DIR"

if [ ! -f "$APP_DIR/.env" ]; then
  echo "==> Creating .env from .env.example (update MF_API_KEY & MF_WEBHOOK_SECRET for live mode)..."
  cp .env.example .env
fi

echo "==> Installing dependencies, syncing Prisma DB & building Next.js..."
npm install --legacy-peer-deps
npx prisma generate
npx prisma db push
npm run build

NODE_BIN="$(command -v node)"
NODE_DIR="$(dirname "$NODE_BIN")"

echo "==> Installing systemd service ($SERVICE_NAME)..."
sed "s|__NODE_DIR__|${NODE_DIR}|g" deploy/gifts-vibears-in.service.tmpl | $SUDO tee "/etc/systemd/system/${SERVICE_NAME}.service" >/dev/null

$SUDO systemctl daemon-reload
$SUDO systemctl enable "${SERVICE_NAME}"
$SUDO systemctl restart "${SERVICE_NAME}"

if [ ! -f "/etc/nginx/sites-available/${SERVICE_NAME}" ]; then
  echo "==> Installing Nginx vhost for gifts.vibears.in..."
  $SUDO cp deploy/nginx-gifts-vibears-in.conf "/etc/nginx/sites-available/${SERVICE_NAME}"
  $SUDO ln -sf "/etc/nginx/sites-available/${SERVICE_NAME}" "/etc/nginx/sites-enabled/${SERVICE_NAME}"
  $SUDO nginx -t && $SUDO systemctl reload nginx
fi

echo "==> Waiting for health check..."
for i in $(seq 1 15); do
  if curl -sf "http://127.0.0.1:${APP_PORT}/api/health"; then
    echo ""
    echo "Setup complete! Run: sudo certbot --nginx -d gifts.vibears.in"
    exit 0
  fi
  sleep 2
done

echo "Health check failed; inspect logs with: sudo journalctl -u ${SERVICE_NAME} -n 40 --no-pager"
exit 1

# NeXTrade Deployment Guide

This guide covers deploying the monorepo on **Railway** (Railpack), **Render**, and a **bare VPS** running Node 20.

---

## Architecture overview

```
pnpm monorepo
├── artifacts/api-server   → Express 5 API  (PORT env)
├── artifacts/nextrade      → Vite SPA served by the API
└── artifacts/admin-portal  → Vite SPA served by the API
```

The Express server (`api-server`) serves both SPAs as static files in production:

- Customer app → `artifacts/nextrade/dist/public`  → mounted at `/`
- Admin portal  → `artifacts/admin-portal/dist/public` → mounted at `/xpadmin`
- REST API       → mounted at `/api`

Only **one process** (the API server) needs to be exposed to the internet.

---

## Required environment variables

Set these in your hosting provider's secrets / env panel before deploying.

| Variable | Required | Description |
|---|---|---|
| `PORT` | **yes** | Port the Express server listens on (e.g. `8080`) |
| `SESSION_SECRET` | **yes** | Random 64-byte hex string. `openssl rand -hex 32` |
| `ADMIN_EMAIL` | **yes** | Email used to log in to `/xpadmin` |
| `ADMIN_PASSWORD` | **yes** | Password for the admin account |
| `NODE_ENV` | recommended | Set to `production` |

### Optional — email

| Variable | Description |
|---|---|
| `SENDGRID_API_KEY` | Preferred — enables transactional email via SendGrid |
| `SMTP_HOST` / `SMTP_PORT` / `SMTP_USER` / `SMTP_PASS` / `SMTP_FROM` | Fallback SMTP provider |
| `ADMIN_NOTIFY_EMAIL` | Where to CC admin-alert emails |

When neither SendGrid nor SMTP is configured, emails are logged to stdout only (useful for staging).

### Optional — blockchain & payments

| Variable | Description |
|---|---|
| `ALCHEMY_API_KEY` | Enhanced blockchain RPC (falls back to public provider) |
| `INFURA_API_KEY` | Alternative blockchain RPC provider |
| `MOONPAY_API_KEY` / `MOONPAY_SECRET_KEY` / `MOONPAY_WEBHOOK_SECRET` | MoonPay on-ramp (sandbox mode when absent) |
| `COINBASE_API_KEY` / `COINBASE_API_SECRET` / `COINBASE_WEBHOOK_SECRET` | Coinbase Commerce |
| `MOONPAY_UNSUPPORTED_COUNTRIES` | Comma-separated ISO codes to block from MoonPay |
| `PLATFORM_RECEIVING_ADDRESS` | Default crypto deposit address |

### Optional — AI live chat

| Variable | Description |
|---|---|
| `AI_INTEGRATIONS_OPENAI_API_KEY` | OpenAI key for the live-chat assistant |
| `AI_INTEGRATIONS_OPENAI_BASE_URL` | Custom base URL (e.g. Azure OpenAI) |

### Dev-only (do NOT set in production)

| Variable | Description |
|---|---|
| `ENABLE_DEMO_AUTH` | `true` enables the `/auth/demo` shortcut and seeds demo data |
| `ALLOWED_ORIGINS` | Comma-separated full URLs for CORS if API and frontend are on different domains |

---

## Build

All commands run from the **monorepo root**.

```bash
# Install dependencies (uses pnpm 10 lockfile v9)
pnpm install --frozen-lockfile

# Build both SPAs
pnpm --filter @workspace/nextrade      run build
pnpm --filter @workspace/admin-portal  run build

# Build the API server (esbuild bundle → dist/server.js)
pnpm --filter @workspace/api-server    run build
```

Or using the root convenience script:

```bash
pnpm run build:api      # api-server only
```

The compiled output:
- `artifacts/api-server/dist/server.js`   — the production Node bundle
- `artifacts/nextrade/dist/public/`        — customer SPA static files
- `artifacts/admin-portal/dist/public/`    — admin SPA static files

---

## Deploying on Railway (Railpack)

Railway auto-detects Railpack from `railway.json` in the repo root.

### Steps

1. **Create a new Railway project** and connect your GitHub repo.
2. **Add a service** → select the repo root.
3. In the service **Variables** panel, add all required env vars (see above).
4. Railway runs the build automatically on each push using `railway.json`:

```json
{
  "build": {
    "builder": "RAILPACK"
  },
  "deploy": {
    "startCommand": "node artifacts/api-server/dist/server.js"
  }
}
```

5. Set **PORT** to `8080` (or leave it unset; Railway injects `PORT` automatically).
6. Deploy — Railway will run `pnpm install --frozen-lockfile` → build → start.

### Health check

Railway expects a healthy HTTP response on `PORT`. The API exposes:

```
GET /healthz  →  200 OK  { "status": "ok" }
```

Configure this as your Railway health-check path.

---

## Deploying on Render

Render uses `render.yaml` in the repo root for infrastructure-as-code.

### Steps

1. **Fork / push** the repo to GitHub or GitLab.
2. In the Render dashboard → **New Blueprint** → connect the repo.
3. Render reads `render.yaml` and creates a Web Service automatically.
4. Set **secret env vars** (`SESSION_SECRET`, `ADMIN_PASSWORD`, etc.) in the Render dashboard under **Environment** → they are not in `render.yaml` for security.
5. Trigger a deploy.

The `render.yaml` service entry:

```yaml
services:
  - type: web
    name: nextrade-api
    env: node
    buildCommand: >-
      corepack enable &&
      corepack prepare pnpm@10.26.1 --activate &&
      pnpm install --frozen-lockfile &&
      pnpm --filter @workspace/nextrade run build &&
      pnpm --filter @workspace/admin-portal run build &&
      pnpm --filter @workspace/api-server run build
    startCommand: node artifacts/api-server/dist/server.js
    healthCheckPath: /healthz
```

### Custom domain

Add your domain in the Render dashboard → **Custom Domains**. TLS is managed automatically.

---

## Deploying on a bare VPS (Ubuntu / Debian)

### Prerequisites

```bash
# Node 20 via nvm
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.0/install.sh | bash
source ~/.bashrc
nvm install 20
nvm use 20

# pnpm 10
npm install -g corepack
corepack enable
corepack prepare pnpm@10.26.1 --activate
```

### Build & run

```bash
git clone <repo-url> /opt/nextrade
cd /opt/nextrade

pnpm install --frozen-lockfile
pnpm --filter @workspace/nextrade      run build
pnpm --filter @workspace/admin-portal  run build
pnpm --filter @workspace/api-server    run build
```

Create `/etc/systemd/system/nextrade.service`:

```ini
[Unit]
Description=NeXTrade API Server
After=network.target

[Service]
Type=simple
User=www-data
WorkingDirectory=/opt/nextrade
ExecStart=/usr/bin/node artifacts/api-server/dist/server.js
Restart=on-failure
RestartSec=5

Environment=NODE_ENV=production
Environment=PORT=8080
Environment=SESSION_SECRET=<your-secret>
Environment=ADMIN_EMAIL=<admin-email>
Environment=ADMIN_PASSWORD=<admin-password>

[Install]
WantedBy=multi-user.target
```

```bash
systemctl daemon-reload
systemctl enable nextrade
systemctl start nextrade
systemctl status nextrade
```

### Nginx reverse proxy

```nginx
server {
    listen 80;
    server_name yourdomain.com;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name yourdomain.com;

    ssl_certificate     /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;

    # Gzip static assets
    gzip on;
    gzip_types text/plain text/css application/javascript application/json;

    location / {
        proxy_pass         http://127.0.0.1:8080;
        proxy_http_version 1.1;
        proxy_set_header   Upgrade $http_upgrade;
        proxy_set_header   Connection 'upgrade';
        proxy_set_header   Host $host;
        proxy_set_header   X-Real-IP $remote_addr;
        proxy_set_header   X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header   X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

Obtain TLS with Certbot:

```bash
certbot --nginx -d yourdomain.com
```

---

## CORS (multi-domain setups)

If your API and frontend are on different domains (uncommon with this architecture), set:

```
ALLOWED_ORIGINS=https://app.yourdomain.com,https://admin.yourdomain.com
```

The API reads `ALLOWED_ORIGINS` (full URLs) and `REPLIT_DOMAINS` (hostnames, injected by Replit) and allows both.

---

## Data persistence

The in-memory store **resets on every server restart**. This is intentional for the current build. To enable persistent storage, connect a PostgreSQL database and migrate the Drizzle schema in `lib/db/`.

---

## Updating a running deployment

```bash
cd /opt/nextrade
git pull

pnpm install --frozen-lockfile
pnpm --filter @workspace/nextrade      run build
pnpm --filter @workspace/admin-portal  run build
pnpm --filter @workspace/api-server    run build

systemctl restart nextrade
```

Railway and Render handle this automatically on push.

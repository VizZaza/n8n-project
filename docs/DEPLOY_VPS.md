# Deploy on VPS (Ubuntu) — n8nfreetesst.space

This guide matches your setup:

- VPS IP: `160.187.229.43`
- Domains (Namecheap A records):
  - `n8n.n8nfreetesst.space`
  - `api.n8nfreetesst.space`
  - `app.n8nfreetesst.space`
- Email: `quanghuyquangnom@gmail.com`

## 0) Connect to VPS
```bash
ssh root@160.187.229.43
```

## 1) Basic packages + Docker + Compose
Run:
```bash
apt update && apt -y upgrade
apt -y install ca-certificates curl git ufw

# Docker (official install script)
curl -fsSL https://get.docker.com | sh

# Enable docker at boot
systemctl enable --now docker
docker compose version
```

## 2) Firewall
```bash
ufw allow OpenSSH
ufw allow 80
ufw allow 443
ufw --force enable
ufw status
```

## 3) Get the code (GitHub)
```bash
mkdir -p /opt
cd /opt
git clone https://github.com/VizZaza/retail-ai-n8n.git
cd retail-ai-n8n
```

## 4) Create .env
```bash
cp .env.example .env
nano .env
```

Generate the 2 secrets (64 hex each):
```bash
openssl rand -hex 32
openssl rand -hex 32
```
Paste into:
- `N8N_ENCRYPTION_KEY=...`
- `N8N_JWT_SECRET=...`

### Gmail SMTP (recommended)
Create a **Google App Password** for SMTP and put it in `SMTP_PASS`.

## 5) Start everything
```bash
docker compose up -d --build
docker compose ps
```

## 6) Create DB tables + seed demo data
```bash
docker compose exec backend node dist/scripts/migrate-and-seed.js
```

## 7) Open the sites
- n8n: `https://n8n.n8nfreetesst.space`
- app: `https://app.n8nfreetesst.space`
- api health: `https://api.n8nfreetesst.space/health`

## 8) Import the 2 workflows
Option A — UI:
- In n8n → Workflows → Import from file → select:
  - `workflows/01-daily-revenue-digest.json`
  - `workflows/02-low-stock-ai-alert.json`

Option B — CLI (recommended):
```bash
bash scripts/import-workflows.sh
```

## 9) Turn on workflows
Open each workflow in n8n and toggle **Active**.

## 10) Update code later (Git pull deploy)
```bash
cd /opt/retail-ai-n8n
git pull
docker compose up -d --build
```

## Troubleshooting
```bash
docker compose logs -f --tail=200 caddy
docker compose logs -f --tail=200 n8n
docker compose logs -f --tail=200 backend
docker compose logs -f --tail=200 frontend
```

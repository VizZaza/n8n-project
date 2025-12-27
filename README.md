# Retail AI + n8n (Self-hosted) — Revenue Reporting & Inventory Management

This repo is a complete **thesis-friendly** project that runs on a small VPS using **Docker Compose**:

- **n8n (self-hosted, latest UI)** at `https://n8n.<BASE_DOMAIN>`
- **Backend API** at `https://api.<BASE_DOMAIN>` (Node.js + Express + Prisma + Postgres)
- **Frontend web app** at `https://app.<BASE_DOMAIN>` (Next.js + charts)
- **PostgreSQL**: stores products, sales, inventory, and report snapshots (no Excel)
- **AI integration** (optional): OpenAI API for natural-language summaries & restock suggestions
- **2 high-quality n8n workflows** (JSON export included):
  1) Daily Revenue Digest (chart + AI summary + email)
  2) Low Stock Alert (AI reorder suggestions + email)

> This project intentionally keeps auth/security minimal for an academic demo.

## Quick start (VPS)
Follow `docs/DEPLOY_VPS.md`.

## Local dev
Follow `docs/DEV_LOCAL.md`.

## Workflows
Import JSON from `workflows/` (or run `scripts/import-workflows.sh`).

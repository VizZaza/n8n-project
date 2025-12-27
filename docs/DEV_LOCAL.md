# Local development

Requirements:
- Node.js 20+
- Docker (for Postgres)

## 1) Start Postgres only
```bash
cp .env.example .env
# Set POSTGRES_PASSWORD to something simple for local
docker compose up -d postgres
```

## 2) Backend
```bash
cd backend
npm install
npm run prisma:generate
npm run prisma:migrate
npm run seed
npm run dev
```

Backend runs: http://localhost:3001

## 3) Frontend
```bash
cd frontend
npm install
npm run dev
```

Frontend runs: http://localhost:3000

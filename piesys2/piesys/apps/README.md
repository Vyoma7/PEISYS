# PIESYS
1. docker compose up --build        (Postgres + Go API on :8080, migrations and super admin seeded)
2. cd apps/web && pnpm install && pnpm dev   (http://localhost:3000)
Login: superadmin@piesys.com / Piesys@123 (dev seed)

Supplier bank account numbers are encrypted with AES-GCM. Before entering bank details, configure `SUPPLIER_DATA_KEY` as a base64-encoded 32-byte secret in the environment used by Docker Compose (for example, generate one with `openssl rand -base64 32`). Keep this key in a secret manager or local ignored `.env` file and preserve it across deployments; without it the banking form stays unavailable and the API rejects bank writes.

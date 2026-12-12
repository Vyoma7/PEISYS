# PIESYS
From this directory, run `docker compose up --build` to start Postgres, the Go API, and the website. The website is at http://localhost:3000 and the API is at http://localhost:8080. The first build can take a few minutes.

Stop the services with `docker compose down`. To also delete the local Postgres data, use `docker compose down -v`.

Login: superadmin@piesys.com / Piesys@123 (dev seed)

Supplier bank account numbers are encrypted with AES-GCM. Before entering bank details, configure `SUPPLIER_DATA_KEY` as a base64-encoded 32-byte secret in the environment used by Docker Compose (for example, generate one with `openssl rand -base64 32`). Keep this key in a secret manager or local ignored `.env` file and preserve it across deployments; without it the banking form stays unavailable and the API rejects bank writes.

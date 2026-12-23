# Contributing to VYKRONIS

1. Branch from `main` using descriptive names (`feat/...`, `fix/...`, `sec/...`).
2. Never commit `.env` files, API keys, passwords, or private certificates.
3. Add or update Flyway migrations sequentially (`V10__...sql`) and ensure every tenant-owned table includes `organization_id` and RLS policy registration.
4. Keep backend authorization enforced server-side and AI actions restricted to the remediation allowlist.
5. Run frontend, backend, and AI engine test suites before opening a pull request.

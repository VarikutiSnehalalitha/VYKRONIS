# VYKRONIS — REST API Documentation

All APIs are versioned under `/api/v1` and return a consistent envelope:

```json
{ "success": true, "data": {}, "correlationId": "...", "timestamp": "..." }
```

Live OpenAPI 3 / Swagger UI is served at `http://localhost:8081/swagger-ui.html`.

- **Auth**: `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `POST /auth/forgot-password`, `POST /auth/reset-password`, `GET /auth/me`
- **Organizations**: `GET /organizations`, `POST /organizations`, `GET /organizations/{id}`, `PUT /organizations/{id}`, `POST /organizations/{id}/kill-switch`, `GET /organizations/{id}/members`
- **Applications & Services**: CRUD `/applications`, `/services`, `/services/{id}/health`, `/services/{id}/metrics`, `/services/{id}/dependencies`
- **Incidents**: `GET /incidents`, `POST /incidents`, `GET /incidents/{id}`, `PATCH /incidents/{id}`, `POST /incidents/{id}/assign`, `acknowledge`, `resolve`, `close`, `GET timeline`, `GET evidence`
- **Investigations**: `POST /incidents/{id}/investigations`, `GET /investigations`, `GET /investigations/{id}`, `POST /investigations/{id}/cancel`, `GET agents`, `GET evidence`
- **Remediation**: `POST /incidents/{id}/remediation-plans`, `GET /remediation-plans`, `GET /remediation-plans/{id}`, `POST approve`, `POST reject`, `POST execute`, `GET execution`
- **Monitoring**: `GET /monitoring/overview`, `metrics`, `alerts`, `logs`, `traces`
- **Integrations**: `GET/POST/PUT/DELETE /integrations`, `POST /integrations/{id}/test`
- **Reports**: `GET /reports/incidents`, `reliability`, `remediation`, `POST /reports/export` (CSV)
- **Audit**: `GET /audit-logs`

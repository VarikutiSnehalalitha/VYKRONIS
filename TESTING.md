# VYKRONIS — Testing Strategy

- **Frontend (`frontend/`)**:
  - `npm run typecheck` — TypeScript strict validation
  - `npm test` — Vitest + React Testing Library unit tests
  - `npm run test:e2e` — Playwright end-to-end flow (`e2e/incident-flow.spec.ts`)
- **Java Backend (`backend/`)**:
  - `mvn test` — JUnit 5 + Mockito + Testcontainers (`RemediationSafetyEngineTest`, `JwtServiceTest`, `CryptoServiceTest`, `TenantIsolationTest`)
- **Python AI Engine (`ai-engine/`)**:
  - `pytest` — Anomaly detection (Z-score, static threshold, IsolationForest), prompt injection & secret redaction, 8-agent LangGraph workflow, alert correlator cooldowns/grouping.

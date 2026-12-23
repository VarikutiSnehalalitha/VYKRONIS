# VYKRONIS

**Enterprise Autonomous AI Incident Response & Application Reliability Intelligence Platform**

VYKRONIS monitors applications, APIs, microservices, databases, and Kubernetes infrastructure in real time — detecting anomalies, correlating alerts, running stateful 8-agent LangGraph root-cause investigations, proposing allowlisted remediation plans, enforcing human approval gates, and verifying recovery with complete immutable audit trails.

## Architecture Overview

1. **Next.js Frontend (`frontend/`)**: Next.js 15 App Router, React 19, TypeScript, Tailwind CSS, Recharts, React Flow topology, TanStack Query, Zustand, React Hook Form + Zod.
2. **Spring Cloud Gateway (`gateway-service/`)**: Edge routing, Redis rate limiting, CORS & security headers.
3. **Java Spring Boot Control Plane (`backend/`)**: Java 21, Spring Boot 3.4, Spring Security (JWT + refresh rotation + session revocation), RBAC (7 roles, 17 granular permissions), PostgreSQL RLS multi-tenancy, Flyway migrations (`V1`–`V9`), Kafka event publishing, STOMP WebSocket tenant isolation, AES-256-GCM encrypted integration credentials, Remediation Safety Engine, OpenAPI/Swagger.
4. **Python FastAPI AI Engine (`ai-engine/`)**: Python 3.12+, FastAPI, Pydantic v2, LangGraph 8-agent workflow, Anthropic Claude API adapter + clearly labeled deterministic demo adapter, Scikit-learn Isolation Forest & Z-score/rolling/seasonal anomaly detection, prompt injection guard & secret redactor, Qdrant RAG runbook store, Celery async worker.
5. **Data, Messaging & Observability**: PostgreSQL 16 (RLS), Redis 7.4, Apache Kafka 3.9 (KRaft), Kafka UI, Qdrant, MinIO (S3-compatible), OpenTelemetry Collector, Prometheus, Grafana, Loki, Tempo.

## Quick Start (Docker Compose)

```bash
cp .env.example .env
docker compose up --build
```

Services:
- Frontend Command Center: http://localhost:3000
- Spring Cloud Gateway: http://localhost:8080
- Backend Swagger UI: http://localhost:8081/swagger-ui.html
- AI Engine Health: http://localhost:8000/api/v1/health
- Kafka UI: http://localhost:8090
- Grafana: http://localhost:3001
- Prometheus: http://localhost:9090

## Demo Mode & Credentials

When `VYKRONIS_DEMO_MODE=true`, `DemoDataSeeder` creates synthetic demo records explicitly flagged `is_synthetic=true`:
- Organizations: `Meridian FinTech Corp`, `Aegis Cloud Logistics`, `NovaHealth Systems`
- Accounts (local demo only, password `VykronisDemo!2026`):
  - `admin@vykronis.demo` (`ORGANIZATION_ADMIN`)
  - `sre@vykronis.demo` (`SRE_ENGINEER`)
  - `devops@vykronis.demo` (`DEVOPS_ENGINEER`)
  - `auditor@vykronis.demo` (`SECURITY_AUDITOR`)
  - `viewer@vykronis.demo` (`VIEWER`)

Without an `ANTHROPIC_API_KEY`, the AI engine uses the explicitly labeled `DeterministicDemoProvider` (`ai_mode="demo_deterministic"`). It never pretends a mock output came from Claude.

## Documentation Index

- [ARCHITECTURE.md](./ARCHITECTURE.md)
- [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md)
- [API_DOCUMENTATION.md](./API_DOCUMENTATION.md)
- [AI_AGENT_WORKFLOWS.md](./AI_AGENT_WORKFLOWS.md)
- [SECURITY.md](./SECURITY.md)
- [DEPLOYMENT.md](./DEPLOYMENT.md)
- [LOCAL_DEVELOPMENT.md](./LOCAL_DEVELOPMENT.md)
- [TESTING.md](./TESTING.md)
- [CONTRIBUTING.md](./CONTRIBUTING.md)
- [ai-notes.txt](./ai-notes.txt)

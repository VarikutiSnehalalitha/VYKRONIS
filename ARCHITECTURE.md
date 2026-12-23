# VYKRONIS — System Architecture

```mermaid
flowchart LR
    UI["Next.js 15 Frontend"] --> GW["Spring Cloud Gateway :8080"]
    GW --> BE["Spring Boot Control Plane :8081"]
    GW --> WS["STOMP WebSocket (/ws)"]
    BE --> PG[("PostgreSQL 16 (RLS)")]
    BE --> RD[("Redis 7.4")]
    BE --> KF[["Apache Kafka 3.9"]]
    BE --> S3[("MinIO / S3 Artifacts")]
    BE -->|"X-Internal-Token"| AI["FastAPI AI Engine :8000"]
    AI --> LG["LangGraph 8-Agent Workflow"]
    AI --> QD[("Qdrant Vector Store")]
    AI --> CL["Anthropic Claude / Demo Adapter"]
    OTEL["OTel Collector"] --> KF
    OTEL --> PR["Prometheus"]
    OTEL --> LK["Loki"]
    OTEL --> TM["Tempo"]
    PR --> GF["Grafana"]
    LK --> GF
    TM --> GF
```

## Trust Boundaries & Separation of Concerns

- **Java Control Plane** is the single authoritative owner of tenant identity, RBAC permissions, incident lifecycle, remediation policies, approval gates, kill switch, and audit logs.
- **Python AI Engine** performs telemetry analysis, anomaly detection, RAG retrieval, and LangGraph orchestration. It **cannot** directly mutate production infrastructure or bypass Java authorization.
- **Kafka Event Bus** carries versioned JSON Schema envelopes (`contracts/kafka-events/`) between services; browsers never connect to Kafka directly.

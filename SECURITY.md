# VYKRONIS — Security Architecture

- **Authentication**: BCrypt (cost 12) password hashing, short-lived signed JWT access tokens (15m), opaque SHA-256-hashed refresh tokens with rotation & reuse-triggered token-family revocation, server-side session revocation.
- **Authorization**: Backend-enforced Spring Security `@PreAuthorize` across 7 roles and 17 granular permissions.
- **Tenant Isolation**: Derived strictly from authenticated JWT `orgId` claim, enforced in Java filters, STOMP WebSocket `SUBSCRIBE` interceptor (`/topic/org/{orgId}/**`), and PostgreSQL forced RLS with transaction-scoped `SET LOCAL`.
- **Encryption**: AES-256-GCM random-IV envelope encryption for integration credentials (`CryptoService`).
- **Rate Limiting**: Bucket4j per-IP API & auth throttling plus Spring Cloud Gateway Redis rate limiter.
- **Remediation Safety**: Strict 7-action allowlist, forbidden parameter key filter (`command`, `shell`, `sql`, `exec`, etc.), replica bounds, approval gates, expiration, execution lock, dry-run mode, and production emergency kill switch.
- **AI Security**: Untrusted telemetry wrapping, regex prompt-injection neutralization, secret redaction before LLM calls, strict schema validation, zero direct production tool access for the LLM.

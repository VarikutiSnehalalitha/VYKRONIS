# VYKRONIS — Deployment Guide

- **Local / Dev**: `cp .env.example .env && docker compose up --build`
- **Kubernetes**: Apply `infra/kubernetes/vykronis-stack.yaml` after creating `vykronis-secrets` via External Secrets Operator or Vault. Never commit real secrets.
- **Terraform**: `infra/terraform/main.tf` provisions encrypted private S3 artifact storage; extend with RDS, MSK, ElastiCache, and EKS modules for production cloud environments.
- **Observability**: OTel Collector receives OTLP gRPC/HTTP (`4317`/`4318`), publishes to Kafka topics, and forwards to Prometheus, Loki, and Tempo backing Grafana.

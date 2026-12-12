# 0005: Containerized Deployment and Staged Kubernetes / GitOps Path

- **Status:** Accepted
- **Date:** 2026-12-11

## Context

We want modern, reproducible infrastructure using **Docker**, and are evaluating **Kubernetes + AWS CDK + Flux (GitOps)** from day 1 versus a staged approach.

Running managed Kubernetes on AWS (CDK + EKS + NAT Gateway + ALB + RDS) carries a baseline cost of roughly **$140–$200/month** even when idle for 2–10 early users, plus significant operational overhead (EKS upgrades, Flux reconcilers, ingress/TLS, secrets wiring) before the core product (Banco Falabella ingestion and savings engine) is validated.

## Decision

1. **Docker and Twelve-Factor readiness from day 1:**
   - Provide a local `compose.yaml` (PostgreSQL + local S3-compatible object storage such as MinIO/Garage + app container) so every contributor runs the exact production topology locally.
   - Build lean, multi-stage production Docker images for `apps/web` (and any worker process) with stateless execution, environment-driven configuration, and `/healthz` + `/readyz` endpoints.
2. **Stage orchestration in two phases:**
   - **Phase 1 (MVP & Friends Validation):** Deploy the exact Docker image(s) to a low-cost container runtime (e.g., Railway, Fly.io, Cloud Run, or a single VPS via Docker Compose/Coolify) paired with managed PostgreSQL and S3-compatible object storage (~$0–$20/month).
   - **Phase 2 (Public Scale or Dedicated Platform Track):** Graduate the same containers into **Kubernetes + Flux (GitOps) + CDK** (either AWS CDK + EKS once revenue covers baseline infra, or a single/small-cluster `k3s` + Flux setup if we want full GitOps earlier at ~$10–$20/month).

## Consequences

- **Positive:** 100% container portability from commit #1 without paying the ~$150+/mo EKS idle tax or slowing down product feature delivery during MVP validation.
- **Positive:** Zero rewrite needed when moving to Kubernetes + Flux later, because workloads are already stateless, containerized, and probe-ready.
- **Revisit when:** Paying users/revenue justify managed EKS + CDK, or when the team explicitly spins up a dedicated Phase 2 platform/GitOps (`k3s` or EKS + Flux) track.

# Autonomous AI Agent Fleet Deployment Runbook

This guide covers running the EcoStake 24/7 autonomous AI agent fleet in production using Docker Compose, Prometheus telemetry, and continuous background loops.

---

## 🏗️ Architecture Overview

The autonomous agent fleet consists of 4 containerized background microservices:

```
               ┌────────────────────────────────────────────────────────┐
               │              Docker Network: ecostake-fleet            │
               │                                                        │
               │  ┌───────────────────┐        ┌───────────────────┐    │
               │  │   oracle-daemon   │        │   verifier-bot    │    │
               │  │   Port: 9100      │        │   Port: 9101      │    │
               │  └─────────┬─────────┘        └─────────┬─────────┘    │
               │            │                            │              │
               │            ▼                            ▼              │
               │  ┌───────────────────┐        ┌───────────────────┐    │
               │  │   curator-bot     │        │   sentinel-bot    │    │
               │  │   Port: 9102      │        │   Port: 9103      │    │
               │  └─────────┬─────────┘        └─────────┬─────────┘    │
               │            │                            │              │
               │            └──────────────┬─────────────┘              │
               │                           ▼                            │
               │                 ┌───────────────────┐                  │
               │                 │  Prometheus :9090 │                  │
               │                 └───────────────────┘                  │
               └────────────────────────────────────────────────────────┘
```

| Service             | Responsibility                                                                   | Default Port | Poll Interval |
| ------------------- | -------------------------------------------------------------------------------- | ------------ | ------------- |
| **`oracle-daemon`** | Ingests satellite NDVI + IoT + human audit and triggers EAS attestations         | `9100`       | 30s           |
| **`verifier-bot`**  | Evaluates project claims, checks satellite pixels, and submits on-chain proofs   | `9101`       | 30s           |
| **`curator-bot`**   | Evaluates new governance proposals across 4 Quality Gates and casts DAO votes    | `9102`       | 60s           |
| **`sentinel-bot`**  | Monitors canopy degradation, detects anomalies ($>15\%$), and escalates slashes  | `9103`       | 45s           |
| **`prometheus`**    | Scrapes metrics and tracks service uptime, anomalies, and attestation throughput | `9090`       | 15s           |

---

## ⚙️ Environment Configuration

Ensure your `.env` file contains the appropriate private keys and RPC URLs:

```bash
# Target Blockchain
CHAIN_ID=84532
BASE_SEPOLIA_RPC_URL=https://sepolia.base.org

# Agent Wallets (Can be distinct or shared deployer key)
DEPLOYER_PRIVATE_KEY=0x...
ORACLE_PRIVATE_KEY=0x...
VERIFIER_PRIVATE_KEY=0x...
CURATOR_PRIVATE_KEY=0x...
SENTINEL_PRIVATE_KEY=0x...

# Satellite / IoT APIs (Optional - falls back to deterministic telemetry)
SENTINEL_HUB_CLIENT_ID=
SENTINEL_HUB_CLIENT_SECRET=
OPENSENSEMAP_API_URL=https://api.opensensemap.org
```

---

## 🚀 Fleet Management Commands

```bash
# Build all agent container images
pnpm fleet:build

# Launch the fleet in background detached mode
pnpm fleet:up

# Check container status and health probes
pnpm fleet:status

# Stream aggregated logs across all agents
pnpm fleet:logs

# Stop the fleet
pnpm fleet:down
```

---

## 🩺 Health Check & Telemetry Endpoints

Every bot exposes a zero-dependency HTTP server:

### 1. Health Probe (`/healthz`)

Used by Docker to verify process liveness. Returns HTTP 200:

```bash
curl http://localhost:9100/healthz
curl http://localhost:9101/healthz
curl http://localhost:9102/healthz
curl http://localhost:9103/healthz
```

Sample Response:

```json
{
  "status": "healthy",
  "service": "sentinel-bot",
  "uptimeSeconds": 1420,
  "cycles": 32,
  "timestamp": "2026-09-03T16:00:00.000Z"
}
```

### 2. Prometheus Metrics (`/metrics`)

Formatted according to standard Prometheus text specification:

```bash
curl http://localhost:9103/metrics
```

Sample Response:

```text
# HELP ecostake_service_uptime_seconds Total seconds the service has been running
# TYPE ecostake_service_uptime_seconds counter
ecostake_service_uptime_seconds{service="sentinel-bot"} 1420

# HELP ecostake_agent_cycles_total Total number of execution cycles
# TYPE ecostake_agent_cycles_total counter
ecostake_agent_cycles_total{service="sentinel-bot"} 32

# HELP ecostake_agent_success_total Successful execution cycles
# TYPE ecostake_agent_success_total counter
ecostake_agent_success_total{service="sentinel-bot"} 32

# HELP ecostake_anomalies_detected_total Custom agent telemetry counter
# TYPE ecostake_anomalies_detected_total counter
ecostake_anomalies_detected_total{service="sentinel-bot"} 1
```

---

## 🛡️ Production Hardening Checklist

- [x] **Restart Policy**: Configured `restart: unless-stopped` on all services.
- [x] **Log Management**: Configured Docker JSON log driver capped at `20m` with 3 rotated files max.
- [x] **Zero Port Clashes**: Each agent assigned a dedicated port in the 9100–9103 range.
- [x] **Container Security**: Container runs inside an unprivileged alpine container environment.

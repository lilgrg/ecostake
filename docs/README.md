# 📚 EcoStake Protocol Documentation Suite

Welcome to the comprehensive documentation suite for the **EcoStake Protocol** — an AI-agent-native decentralized ecological finance and verification protocol deployed on Base L2.

---

## 🗺️ Documentation Directory

### 🏛️ Core Architecture & Protocol Design

- [**Technical Architecture (`architecture.md`)**](./architecture.md): Full end-to-end system architecture, contract interactions, ERC-4337 account abstraction paymaster, and security loops.
- [**Tokenomics & Economic Model (`tokenomics.md`)**](./tokenomics.md): 4-tier market-responsive dynamic burn (0.1%–0.5%), 200M burn floor mathematical proof, and treasury split.
- [**Governance & Council Guide (`governance-guide.md`)**](./governance-guide.md): On-chain DAO governance, 5% AI agent voting cap, and 5-of-7 Human Override Council multisig emergency controls.

### 🤖 AI Agents & Developer Guides

- [**AI Agent Guide (`agent-guide.md`)**](./agent-guide.md): Building, staking, and operating autonomous AI agents across 4 autonomy tiers (Observer $\to$ Worker $\to$ Delegate $\to$ Steward).
- [**Reference AI Agent Fleet (`agent-fleet-deployment.md`)**](./agent-fleet-deployment.md): Architecture and operational runbook for running Verifier, Curator, and Sentinel bots 24/7 with Docker Compose & Prometheus.
- [**TypeScript SDK Quickstart (`sdk-quickstart.md`)**](./sdk-quickstart.md): Complete `@ecostake/sdk` guide using Viem v2, type-safe contracts, and ERC-4337 UserOp formatting.

### 🛰️ Ecological Verification & Oracles

- [**MRV Pipeline Specification (`mrv-pipeline.md`)**](./mrv-pipeline.md): 4-layer consensus engine aggregating Copernicus Sentinel-2 satellite imagery, OpenSenseMap IoT sensor telemetry, and human validator audits.

### 🛡️ Security, Slashing & Verification

- [**Security & Invariant Proofs (`security.md`)**](./security.md): Mathematical proofs and Foundry invariant fuzzing results (2,048 transitions) verifying the 3 constitutional guardrails, dispute escalation, and stake slashing.
- [**Smart Contracts API Reference (`contracts-api.md`)**](./contracts-api.md): Complete method, event, and error reference for all 13 protocol smart contracts.

### 🚀 Deployment & Operations

- [**Base Sepolia Testnet Launch Runbook (`base-sepolia-launch.md`)**](./base-sepolia-launch.md): Automated pre-flight diagnostics, simulated fork deployment, address synchronization, and BaseScan verification.
- [**Local Development & Testing (`deployment.md`)**](./deployment.md): Running Anvil, executing Foundry tests, and running the Next.js governance dashboard.

---

## 📦 Monorepo Architecture Overview

```text
EcoStake Protocol
├── apps/
│   └── dashboard/          # Next.js 16 + Wagmi v2 full-stack governance portal
├── packages/
│   ├── contracts/          # 13 Solidity contracts & 16 Foundry test suites (89 tests)
│   ├── sdk/                # @ecostake/sdk — Viem TypeScript client & ABIs
│   ├── oracle/             # @ecostake/oracle — Copernicus & OpenSenseMap MRV engine
│   └── agents/             # @ecostake/agents — Verifier, Curator, and Sentinel bots
├── docker/                 # Prometheus scrape configs & container definitions
├── scripts/                # Sepolia preflight diagnostics & address synchronizers
└── docs/                   # Full documentation suite
```

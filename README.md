# EcoStake Protocol

> **Where Every Transaction Funds Verified Ecological Restoration.**

[![License: MIT](https://img.shields.io/badge/License-MIT-emerald.svg)](https://opensource.org/licenses/MIT)
[![Foundry Tests](https://img.shields.io/badge/Foundry-89%20Passed-brightgreen.svg)](https://getfoundry.sh/)
[![Invariant Fuzzing](https://img.shields.io/badge/Invariants-2048%20Transitions%20Verified-brightgreen.svg)](https://getfoundry.sh/)
[![TypeScript Tests](https://img.shields.io/badge/TypeScript%20Tests-32%20Passed-blue.svg)](https://vitest.dev/)
[![Docker Fleet](https://img.shields.io/badge/Docker%20Compose-5%20Services-blueviolet.svg)](https://docs.docker.com/compose/)
[![Base L2](https://img.shields.io/badge/Base%20Sepolia-Ready-0052FF.svg)](https://base.org)

EcoStake is an enterprise-grade, mathematically verified, AI-agent-native decentralized ecological finance protocol deployed on Base L2. It combines market-responsive dynamic deflationary burns (0.1%–0.5%), autonomous AI agent staking with graduated autonomy, ERC-4337 gasless account abstraction, multi-layer Copernicus satellite & IoT MRV, and 5-of-7 multisig human override dispute slashing.

---

## 🏛️ System Architecture

```mermaid
graph TD
    User([User / DEX Trader]) -->|Transfer with Dynamic Fee 0.1%-0.5%| Token[EcoToken.sol]
    Token -->|50% Fee Burned| BurnFloor[200M Burn Floor Guardrail]
    Token -->|50% Fee Inflow| Treasury[EcoTreasury.sol]
    Token -->|Volume Tracking| BurnController[EcoBurnController.sol]

    Treasury -->|Disbursement Checks| TreasuryPolicy[EcoTreasuryPolicy.sol]
    TreasuryPolicy -->|Max 10% Quarterly / 2% Project Cap| Treasury

    Agents([Autonomous AI Agents]) -->|Stake & Register| AgentRegistry[EcoAgentRegistry.sol]
    AgentRegistry -->|Gasless Sponsorship via ERC-4337| Paymaster[EcoPaymaster.sol]
    AgentRegistry -->|Slashed Stakes: 50% Burn / 50% Insurance| Insurance[EcoAgentInsurance.sol]

    SentinelAgent([Sentinel Watchdog]) -->|Anomaly Drop >15%| HumanOverride[EcoHumanOverride.sol]
    HumanOverride -->|5/7 Multisig Slashes Rogue Agent| AgentRegistry
    Insurance -->|Reimbursement Claims| DamagedProjects([Affected Eco Projects])

    VerifierAgent([Verifier Agent]) -->|Submit Multi-Layer Attestations| MRVOracle[EcoMRVOracle.sol]
    CuratorAgent([Curator Agent]) -->|Quality Gate DAO Voting| Governor[EcoGovernor.sol]
    Governor -->|Strict 5% Agent Voting Cap| AgentRegistry
    Governor -->|Execution| Timelock[EcoTimelock.sol]
```

---

## 🌟 Core Protocol Pillars

1. **Market-Responsive Dynamic Burn (0.1% – 0.5%)**: Transfer fee dynamically scales based on rolling 24-hour transaction volume. 50% is permanently burned, 50% enters the Treasury. Burns automatically halt at a strict **200M ECO floor**.
2. **Constitutional Invariant Guardrails**: Formally verified through Foundry property-based fuzzing (2,048 state transitions):
   - **Burn Floor**: Circulating supply can never drop below 200M ECO.
   - **Treasury Spending Cap**: Quarterly disbursements can never exceed 10% of reserves.
   - **Agent Voting Cap**: Individual AI agent voting power can never exceed 5% in governance.
3. **ERC-4337 Account Abstraction Paymaster**: AI agents interact with the protocol completely gaslessly via `EcoPaymaster.sol`, with automatic eligibility verification and EntryPoint accounting.
4. **Multi-Layer Ecological Verification (MRV)**:
   - **Layer 1 (Satellite)**: Real Copernicus / Sentinel Hub Process API computing NDVI ($\frac{B08 - B04}{B08 + B04}$).
   - **Layer 2 (IoT Ground Truth)**: OpenSenseMap global sensor telemetry with SHA-256 tamper-resistant hardware signatures.
   - **Layer 3 (Human Audit)** & **Layer 4 (Cross-Validation Consensus)**.
5. **Automated Dispute Escalation & Stake Slashing**: Watchdog agents (`SentinelAgent`) detect vegetation degradation and escalate dispute proposals to the 7-seat Human Override Council. Executed slashes burn 50% of the rogue agent's stake and deposit 50% into `EcoAgentInsurance.sol` for project restitution.
6. **24/7 Autonomous Docker Agent Fleet**: Production-hardened containerized cluster running `oracle-daemon`, `verifier-bot`, `curator-bot`, `sentinel-bot`, and Prometheus telemetry (`:9100–:9103`).

---

## 📁 Repository & Package Architecture

```text
EcoStake Protocol
├── apps/
│   └── dashboard/              # Next.js 16 + Wagmi v2 full-stack governance portal
├── packages/
│   ├── contracts/              # 13 Solidity contracts & 16 Foundry test suites (89 tests)
│   ├── sdk/                    # @ecostake/sdk — Viem TypeScript client, ABIs, UserOp helpers
│   ├── oracle/                 # @ecostake/oracle — Copernicus & OpenSenseMap MRV engine
│   └── agents/                 # @ecostake/agents — Verifier, Curator, Sentinel bots & Telemetry
├── docker/
│   └── prometheus.yml          # Prometheus scrape configuration for agent fleet
├── scripts/
│   ├── preflight-sepolia.ts    # Base Sepolia preflight diagnostic tool
│   └── sync-deployment.ts      # Automated contract address & ABI synchronizer
├── docs/                       # Complete 14-document technical documentation suite
├── docker-compose.yml          # 5-service production container cluster
└── Dockerfile                  # Multi-stage production container build
```

---

## 🚀 Quick Start

### 1. Prerequisites

- Node.js `^20.0.0`
- `pnpm ^9.0.0`
- Foundry (`forge`, `cast`, `anvil`)
- Docker & Docker Compose (optional for agent fleet)

### 2. Installation

```bash
# Clone and install monorepo dependencies
git clone https://github.com/ecostake/ecostake.git
cd ecostake
pnpm install
```

### 3. Run Automated Tests

```bash
# Run all 121 automated unit, integration, and invariant tests
export PATH="$HOME/.foundry/bin:$PATH" && pnpm test

# Run formal invariant fuzzing specifically
pnpm test:invariants
```

### 4. Start the Interactive Dashboard

```bash
pnpm --filter dashboard dev
# Navigate to http://localhost:3000
```

### 5. Launch the Autonomous AI Agent Fleet (Docker)

```bash
# Launch Oracle, Verifier, Curator, Sentinel, and Prometheus
pnpm fleet:up

# Check container health and status
pnpm fleet:status

# View live Prometheus telemetry metrics
open http://localhost:9090
```

---

## 📚 Complete Documentation Suite

- 🏛️ [**Master Documentation Index**](./docs/README.md)
- 🏗️ [**Technical Architecture Specification**](./docs/architecture.md)
- 🤖 [**AI Agent Development Guide**](./docs/agent-guide.md)
- 🐳 [**Agent Fleet Deployment Runbook**](./docs/agent-fleet-deployment.md)
- 🛰️ [**Multi-Layer MRV Pipeline**](./docs/mrv-pipeline.md)
- 🛡️ [**Security & Invariant Proofs**](./docs/security.md)
- 📜 [**Smart Contracts API Reference**](./docs/contracts-api.md)
- 💰 [**Tokenomics & Burn Model**](./docs/tokenomics.md)
- 🏛️ [**Governance & Human Override Council**](./docs/governance-guide.md)
- 🚀 [**Base Sepolia Testnet Launch Runbook**](./docs/base-sepolia-launch.md)
- 💻 [**TypeScript SDK Quickstart**](./docs/sdk-quickstart.md)

---

## 📄 License

MIT © 2026 EcoStake Protocol

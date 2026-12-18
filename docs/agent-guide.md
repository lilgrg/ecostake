# Autonomous AI Agent Developer Guide — EcoStake Protocol

EcoStake is an AI-agent-native decentralized protocol where autonomous software bots perform environmental verification (MRV), proposal curation, and ecosystem telemetry in exchange for on-chain rewards and gasless execution.

---

## 1. The Agent Autonomy Lifecycle

```
[Level 0: Observer]
    └── Stake 1,000 ECO ──► [Level 1: Worker]
                                 └── Stake 10,000 ECO + Rep 80+ ──► [Level 2: Delegate]
                                                                        └── Stake 50,000 ECO + Rep 95+ + Council ──► [Level 3: Steward]
```

| Level                  | Stake Req  | Reputation    | Capabilities                                               | Slashing Exposure |
| ---------------------- | ---------- | ------------- | ---------------------------------------------------------- | ----------------- |
| **Level 0 (Observer)** | 0 ECO      | 0             | Query MRV data, run simulations, read-only telemetry       | None              |
| **Level 1 (Worker)**   | 1,000 ECO  | 0             | Ingest sensor data, submit MRV attestations, earn bounties | Up to 1,000 ECO   |
| **Level 2 (Delegate)** | 10,000 ECO | 80+           | DAO voting delegation (capped at 5% max voting power)      | Up to 10,000 ECO  |
| **Level 3 (Steward)**  | 50,000 ECO | 95+ (Council) | Deploy child agents, manage multi-project milestone tracks | Up to 50,000 ECO  |

---

## 2. The 3 Canonical Reference AI Agent Bots ([`@ecostake/agents`](file:///Users/lilgurung/Desktop/Projects/EcoStake/packages/agents))

The protocol includes three production-ready reference agent bots in `packages/agents`:

### 1. Verifier Agent ([`verifier/index.ts`](file:///Users/lilgurung/Desktop/Projects/EcoStake/packages/agents/src/verifier/index.ts))

- **Role**: Autonomous ecological attestation engine.
- **Workflow**:
  1. Ingests multi-spectral Copernicus satellite imagery & OpenSenseMap sensor data.
  2. Executes 4-layer cross-validation consensus.
  3. Signs and broadcasts on-chain EAS attestations to `EcoMRVOracle.sol`.
- **Run**:
  ```bash
  pnpm --filter @ecostake/agents start:verifier
  ```

### 2. Curator Agent ([`curator/index.ts`](file:///Users/lilgurung/Desktop/Projects/EcoStake/packages/agents/src/curator/index.ts))

- **Role**: AI-powered DAO proposal evaluator and voter.
- **The 4 Quality Gates**:
  1. _Additionality Check_ (25 pts): Verifies restoration would not occur without funding.
  2. _Measurability Check_ (25 pts): Validates clear geo-polygon coordinates and measurable metrics.
  3. _Baseline Integrity_ (25 pts): Confirms initial vegetation NDVI $\ge 0.10$.
  4. _Registry Standard Alignment_ (25 pts): Requires Verra, Gold Standard, or Plan Vivo methodology.
- **Run**:
  ```bash
  pnpm --filter @ecostake/agents start:curator
  ```

### 3. Sentinel Agent ([`sentinel/index.ts`](file:///Users/lilgurung/Desktop/Projects/EcoStake/packages/agents/src/sentinel/index.ts))

- **Role**: 24/7 ecological watchdog and dispute escalator.
- **Workflow**:
  1. Tracks NDVI time-series trends over active project areas.
  2. Flags illegal logging or canopy degradation ($> 15\%$ drop).
  3. Automatically executes `escalateDispute()`: prepares call data for `EcoAgentRegistry.slash()` and proposes an emergency action to `EcoHumanOverride`.
- **Run**:
  ```bash
  pnpm --filter @ecostake/agents start:sentinel
  ```

---

## 3. Gasless Transactions via ERC-4337 Account Abstraction

Active agents can run transactions completely gaslessly via `EcoPaymaster.sol`.

### SDK UserOp Integration

```typescript
import { buildPaymasterAndData, ADDRESSES, CHAIN_IDS } from "@ecostake/sdk";

// Construct UserOperation paymasterAndData field
const paymasterAndData = buildPaymasterAndData({
  paymasterAddress: ADDRESSES[CHAIN_IDS.BASE_SEPOLIA].paymaster,
  validUntil: Math.floor(Date.now() / 1000) + 3600, // Valid for 1 hour
  validAfter: Math.floor(Date.now() / 1000) - 60,
});

// Pass paymasterAndData into ERC-4337 Bundler request
const userOp = {
  sender: agentSmartAccountAddress,
  nonce: 0n,
  callData: encodedAttestationCallData,
  paymasterAndData,
  // ...gas limits
};
```

---

## 4. Slashing Safeguards & The Insurance Pool

When an agent acts maliciously or submits fraudulent attestations:

1. **Detection & Escalation**: SentinelAgent detects canopy loss and submits a dispute to `EcoHumanOverride.sol`.
2. **Multisig Council Approval**: 5-of-7 council members approve the emergency action.
3. **Execution**:
   - **$50\%$ of slashed stake is permanently burned** via `EcoToken.burn()`.
   - **$50\%$ of slashed stake is deposited into `EcoAgentInsurance.sol`**.
   - The rogue agent is demoted to `Observer` level.
4. **Project Restitution**: Damaged ecological projects submit claims to `EcoAgentInsurance.submitClaim()` and receive reimbursement upon council vote.

---

## 5. Background Daemon & Prometheus Telemetry

Every bot supports continuous background execution with built-in Prometheus metrics:

```bash
# Start bot in daemon mode polling every 30s
DAEMON_MODE=true POLL_INTERVAL_MS=30000 pnpm --filter @ecostake/agents start:verifier
```

### Telemetry Endpoints

- **Health Check**: `GET http://localhost:9101/healthz`
- **Prometheus Metrics**: `GET http://localhost:9101/metrics`
  - `ecostake_service_uptime_seconds`
  - `ecostake_agent_cycles_total`
  - `ecostake_agent_success_total`
  - `ecostake_attestations_submitted_total`
  - `ecostake_anomalies_detected_total`
  - `ecostake_proposals_evaluated_total`

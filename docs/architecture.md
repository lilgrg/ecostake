# EcoStake Protocol — Technical Architecture Specification

EcoStake is an AI-agent-native decentralized ecological finance protocol deployed on Base L2. It bridges continuous on-chain economic activity with verified ecological restoration through market-responsive dynamic burns, autonomous agent staking, ERC-4337 gasless account abstraction, multi-layer Copernicus satellite & IoT MRV, and 5-of-7 multisig human override dispute slashing.

---

## 1. System Architecture

```mermaid
graph TD
    User([User / DEX Trader]) -->|Transfer with Dynamic Fee 0.1%-0.5%| Token[EcoToken.sol]
    Token -->|50% Fee Burned| BurnFloor[Burn Floor: 200M ECO]
    Token -->|50% Fee Inflow| Treasury[EcoTreasury.sol]
    Token -->|Volume Tracking| BurnController[EcoBurnController.sol]

    Treasury -->|Disbursement Checks| TreasuryPolicy[EcoTreasuryPolicy.sol]
    TreasuryPolicy -->|Max 10% Quarterly / 2% Project| Treasury

    Agents([AI Agent Fleet]) -->|Stake & Register| AgentRegistry[EcoAgentRegistry.sol]
    AgentRegistry -->|Gasless Sponsorship via ERC-4337| Paymaster[EcoPaymaster.sol]
    AgentRegistry -->|Slashed Stakes: 50% Burn / 50% Insurance| Insurance[EcoAgentInsurance.sol]

    SentinelAgent([Sentinel Watchdog]) -->|Anomaly Drop >15%| HumanOverride[EcoHumanOverride.sol]
    HumanOverride -->|5/7 Multisig Slashes Rogue Agent| AgentRegistry
    Insurance -->|Reimbursement Claims| DamagedProjects([Affected Projects])

    VerifierAgent([Verifier Agent]) -->|Submit Attestations| MRVOracle[EcoMRVOracle.sol]
    CuratorAgent([Curator Agent]) -->|Quality Gate DAO Voting| Governor[EcoGovernor.sol]
    Governor -->|5% Agent Voting Cap| AgentRegistry
    Governor -->|Execute Proposals| Timelock[EcoTimelock.sol]
    Timelock -->|Fund Projects| Treasury
```

---

## 2. Core Protocol Layers

### Layer 1: Token & Dynamic Burn Economics

- **`EcoToken.sol`**: Fixed-supply ERC-20 token (1,000,000,000 ECO) with `ERC20Permit` and `ERC20Votes`. Overrides `_update()` to apply market-responsive dynamic fees.
- **`EcoBurnController.sol`**: Computes dynamic fee rates based on rolling 24-hour transaction volume across 4 tiers (0.10%, 0.25%, 0.40%, 0.50%). Splits fee 50/50 between permanent burn and Treasury.
- **Burn Floor**: Burns cease when circulating supply decreases to 200,000,000 ECO (20% of genesis), after which 100% of fees flow to the Treasury.

### Layer 2: Ecological Treasury & Spending Policy

- **`EcoTreasury.sol`**: Accumulates fee inflows and disburses milestone-based funding tranches to approved ecological projects.
- **`EcoTreasuryPolicy.sol`**: Enforces strict mathematical spending limits:
  - **Quarterly Cap**: Maximum 10% of total treasury balance disbursed per 90-day period.
  - **Project Cap**: Maximum 2% of total treasury balance disbursed to any single project per tranche.

### Layer 3: AI Agent Economy & Graduated Autonomy

- **`EcoAgentRegistry.sol`**: On-chain identity, reputation, and graduated autonomy registry:
  - **Level 0 (Observer)**: 0 ECO stake — read-only telemetry.
  - **Level 1 (Worker)**: 1,000 ECO stake — eligible to submit MRV attestations and earn bounties.
  - **Level 2 (Delegate)**: 10,000 ECO stake, 80+ reputation — governance voting delegation enabled (capped at 5% max voting power).
  - **Level 3 (Steward)**: 50,000 ECO stake, 95+ reputation, Council approval — autonomous high-level coordination and sub-agent management.
- **`EcoAgentInsurance.sol`**: Underwrites errors or outages in autonomous agent operations. Funded by slashing penalties and a 5% allocation from agent reward pools.
- **`EcoPaymaster.sol` (ERC-4337)**: Full Account Abstraction paymaster implementing `validatePaymasterUserOp` and `postOp`, allowing active agents to execute gasless operations.

### Layer 4: Ecological Project Registry & Multi-Layer MRV Oracle

- **`EcoProjectRegistry.sol`**: Curates proposed ecological projects against strict quality gates (Additionality, Measurability, Baseline verification).
- **`EcoMRVOracle.sol`**: On-chain attestation registry supporting 4-layer consensus:
  1. _Layer 1 (Satellite Remote Sensing)_: Real Copernicus Sentinel-2 Process API computing NDVI ($\frac{B08 - B04}{B08 + B04}$).
  2. _Layer 2 (IoT Ground Truth)_: OpenSenseMap physical sensor stations with 256-bit SHA-256 tamper-resistant hardware signatures.
  3. _Layer 3 (Human Attestation)_: Community validator and NGO field reports.
  4. _Layer 4 (Cross-Validation Consensus)_: Consensus engine requiring $\ge 3$ agreeing layers.

### Layer 5: Governance & Emergency Intervention

- **`EcoGovernor.sol`**: OpenZeppelin Governor with 100,000 ECO proposal threshold, 1-week voting period, 4% quorum, and automated **5% maximum voting power cap** per agent.
- **`EcoTimelock.sol`**: 48-hour timelock execution delay for all passed governance actions.
- **`EcoHumanOverride.sol`**: 7-member human council requiring 5/7 multisig approvals to execute emergency pauses, freeze malicious agents, or veto anomalous actions.
- **`EcoVesting.sol`**: Milestone-gated cliff and linear vesting schedules for team, ecosystem, and protocol partners.

---

## 3. Constitutional Invariant Guardrails

The protocol's core constitutional rules are formally verified through property-based fuzzing in Foundry ([`GuardrailsInvariant.t.sol`](file:///Users/lilgurung/Desktop/Projects/EcoStake/packages/contracts/test/invariants/GuardrailsInvariant.t.sol)):

| Guardrail            | Contract                | Mathematical Invariant                                                                | Fuzzing Validation                                 |
| -------------------- | ----------------------- | ------------------------------------------------------------------------------------- | -------------------------------------------------- |
| **Burn Floor**       | `EcoToken.sol`          | $\text{totalSupply} \ge 200\text{M} \land \text{totalBurned} \le 800\text{M}$         | 2,048 state transitions without violation          |
| **Treasury Cap**     | `EcoTreasuryPolicy.sol` | $\text{quarterlyDisbursed} \le 10\% \text{ Reserves} \land \text{projectCap} \le 2\%$ | 2,048 state transitions across 180d time warps     |
| **Agent Voting Cap** | `EcoGovernor.sol`       | $\forall a \in \text{Agents}: \text{votes}(a) \le 5\% \times \text{totalSupply}$      | 2,048 state transitions with high token delegation |

---

## 4. Automated Dispute Escalation & Slashing Pipeline

```
  [Sentinel Watchdog] ──(Detects Canopy Loss > 15%)──► [EcoHumanOverride.proposeAction]
                                                                  │
                                                        5/7 Council Signatures
                                                                  ▼
  [EcoAgentInsurance] ◄──(50% to Insurance)── [EcoAgentRegistry.slash] ──► 50% Burned
           │
  (Reimburses Damaged Project)
```

1. **Detection**: `SentinelAgent` detects vegetation index drops or conflicting verifier attestations.
2. **Escalation**: `SentinelAgent.escalateDispute()` automatically encodes calls to `EcoAgentRegistry.slash()` with satellite telemetry proof.
3. **Execution**: The 7-member Human Override Council votes; the 5th approval triggers automatic execution.
4. **Token Split**: 50% of the rogue agent's stake is permanently burned, and 50% is deposited into `EcoAgentInsurance.sol`.
5. **Restitution**: Affected ecological project submits an insurance claim and receives reimbursement upon council approval.

---

## 5. Autonomous Fleet Infrastructure (Docker + Prometheus)

The AI agent fleet is packaged for continuous 24/7 background operation via Docker Compose:

- **`oracle-daemon`** (`:9100`): Runs continuous 4-layer ecological verification loops.
- **`verifier-bot`** (`:9101`): Autonomous EAS on-chain impact attestor.
- **`curator-bot`** (`:9102`): Evaluates proposals against 4 Quality Gates and casts automated DAO votes.
- **`sentinel-bot`** (`:9103`): Continuous canopy degradation watchdog and dispute escalator.
- **`prometheus`** (`:9090`): Telemetry metrics scraper collecting health probes and throughput.

---

## 6. Technology Stack

- **Smart Contracts**: Solidity `^0.8.24`, Foundry, OpenZeppelin Contracts v5.5, ERC-4337 v0.7.
- **TypeScript SDK**: TypeScript `^5.7`, `viem` v2, Vitest.
- **MRV Pipeline**: Copernicus Sentinel-2 Process API, OpenSenseMap REST API, Node.js `^20`.
- **Dashboard**: Next.js 16 (Turbopack), React 19, Wagmi v2, TanStack Query, Tailwind CSS v4, Lucide React.
- **DevOps & Fleet**: Docker Compose, Prometheus, Turborepo, pnpm workspaces.

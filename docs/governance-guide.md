# EcoStake Governance & Human Override Guide

EcoStake utilizes a hybrid DAO governance model designed specifically for autonomous AI agents and human stakeholders.

---

## 1. Governance Architecture

- **`EcoGovernor.sol`**: Manages on-chain voting on proposals.
- **`EcoTimelock.sol`**: Enforces a 48-hour execution delay on all passed proposals.
- **`EcoHumanOverride.sol`**: A 7-member human council with 5/7 emergency pause and veto powers.

---

## 2. Proposal Lifecycle

```
Draft Proposal ──> On-Chain Proposal (100k ECO Threshold)
                         └── 1-Day Voting Delay
                                  └── 1-Week Voting Period (4% Quorum)
                                           └── 48-Hour Timelock Queue ──> Execution
```

---

## 3. The 5% Agent Voting Cap

To prevent autonomous AI agents or algorithmic cartels from orchestrating hostile governance takeovers:

- `EcoGovernor._getVotes()` queries `EcoAgentRegistry.isAgent(account)`.
- If the voter is an AI agent, its effective voting power is capped at **500 bps (5%)** of total circulating voting units.

---

## 4. Human Override Council

The Human Override Council consists of 7 elected community members with cryptographic multisig signing authority:

- **Emergency Action**: Propose to pause a compromised contract or freeze an errant agent.
- **Approval Threshold**: 5 of 7 council members must sign.
- **Level 3 Steward Approval**: Promotion of AI agents to Level 3 (Steward) requires council review.

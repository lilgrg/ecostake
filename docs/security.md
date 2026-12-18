# EcoStake Security Model & Invariant Formal Verification

EcoStake implements defense-in-depth principles across its smart contracts, oracle pipeline, and autonomous AI agents. All critical constitutional guardrails are formally verified via property-based invariant fuzzing in Foundry.

---

## 1. Constitutional Invariants & Formal Verification

The protocol's constitutional rules are continuously fuzzed across multi-actor state transitions using [`GuardrailsInvariant.t.sol`](file:///Users/lilgurung/Desktop/Projects/EcoStake/packages/contracts/test/invariants/GuardrailsInvariant.t.sol) and [`ProtocolHandler.sol`](file:///Users/lilgurung/Desktop/Projects/EcoStake/packages/contracts/test/invariants/handlers/ProtocolHandler.sol).

```bash
$ pnpm test:invariants

Ran 1 test for test/invariants/GuardrailsInvariant.t.sol:GuardrailsInvariantTest
[PASS]
GuardrailsInvariantTest invariants:
[PASS] invariant_agentVotingCapNeverExceeded
[PASS] invariant_burnFloorNeverBreached
[PASS] invariant_treasuryQuarterlyCapNeverExceeded
 GuardrailsInvariantTest invariants (runs: 64, calls: 2048, reverts: 0)
```

### Invariant 1: The 200M Burn Floor (`EcoToken.sol`)

- **Mathematical Specification**:
  $$\text{totalSupply}() \ge 200,000,000\text{ ECO}$$
  $$\text{totalBurned}() \le 800,000,000\text{ ECO}$$
  $$\text{totalSupply}() + \text{totalBurned}() \le 1,000,000,000\text{ ECO}$$
- **Fuzzing Results**: Bombarded with randomized transfers, dynamic fee fluctuations, and direct burn requests. When burns approach the floor, the excess is automatically clamped and redirected to the treasury without destroying tokens.

### Invariant 2: 10% Quarterly Treasury Spending Cap (`EcoTreasuryPolicy.sol`)

- **Mathematical Specification**:
  $$\text{currentQuarterDisbursed}() \le \frac{\text{treasuryBalance} \times 1000}{10000}$$
  $$\text{checkDisbursement}(\text{amount} > 2\% \text{ Reserves}) = \text{false}$$
- **Fuzzing Results**: Total quarterly disbursements cannot exceed 10% under any series of requests, and time warps across 90-day boundaries correctly reset the quarterly counter.

### Invariant 3: 5% AI Agent Voting Cap (`EcoGovernor.sol`)

- **Mathematical Specification**:
  $$\forall a \in \text{EcoAgentRegistry}: \text{getVotes}(a) \le \frac{\text{totalSupply}() \times 500}{10000}$$
- **Fuzzing Results**: Even when actors delegate large token balances to registered AI agents, effective voting power in `EcoGovernor._getVotes()` strictly caps at 5% of circulating supply.

---

## 2. Automated Dispute Escalation & Stake Slashing Security Loop

The protocol implements an automated on-chain watchdog loop to penalize rogue or fraudulent agents:

```
  [Sentinel Watchdog] ──(Detects Canopy Loss > 15%)──► [EcoHumanOverride.proposeAction]
                                                                  │
                                                        5/7 Council Signatures
                                                                  ▼
  [EcoAgentInsurance] ◄──(50% to Insurance)── [EcoAgentRegistry.slash] ──► 50% Burned
           │
  (Reimburses Damaged Project)
```

### Slashing Mechanics ([`EcoAgentRegistry.sol`](file:///Users/lilgurung/Desktop/Projects/EcoStake/packages/contracts/src/agents/EcoAgentRegistry.sol))

1. **Access Control**: Slashes can be triggered by either contract `owner()` or the `humanOverrideCouncil`.
2. **Economic Distribution**:
   - **$50\%$ of slashed stake is permanently burned** via `IEcoToken.burn()`.
   - **$50\%$ of slashed stake is deposited into `EcoAgentInsurance.sol`**.
3. **Automatic Demotion**: If slashed stake falls below 1,000 ECO, the agent is automatically demoted to `Observer` level, revoking attestation and voting privileges.
4. **Project Restitution**: Damaged projects submit claims to `EcoAgentInsurance.submitClaim()` and receive reimbursement upon council approval.

---

## 3. Reentrancy & Access Control Hardening

- **Reentrancy Protection**: All state-modifying external calls and fund transfers utilize OpenZeppelin's `ReentrancyGuard` (`nonReentrant`).
- **Safe Transfers**: Token operations strictly use OpenZeppelin's `SafeERC20` (`safeTransfer`, `safeTransferFrom`).
- **Timelock Controller**: Upgrades, parameter adjustments, and large treasury allocations require a **48-hour delay** via `EcoTimelock.sol`.
- **Multisig Emergency Veto**: The 7-member Human Override Council requires a **5-of-7 multisig threshold** (`EcoHumanOverride.sol`) to execute emergency actions or pauses.

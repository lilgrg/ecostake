# EcoStake Protocol — Smart Contracts API Reference

This document provides a complete technical specification for all 13 Solidity contracts in the EcoStake protocol.

---

## 1. Token Layer

### `EcoToken.sol`

ERC-20 token with dynamic burn fees, `ERC20Permit`, and `ERC20Votes`.

- **Inherits**: `ERC20`, `ERC20Permit`, `ERC20Votes`, `Ownable`, `IEcoToken`.
- **Key Functions**:
  - `circulatingSupply() view returns (uint256)`: Returns active circulating supply.
  - `totalBurned() view returns (uint256)`: Cumulative burned tokens.
  - `burnFloor() view returns (uint256)`: Constant 200M ECO floor.
  - `isBurnActive() view returns (bool)`: Returns `true` if `totalSupply() > 200M`.
  - `setFeeExempt(address account, bool exempt)`: Owner/governance fee whitelist.
  - `delegate(address delegatee)`: Delegate voting units.
- **Events**:
  - `TokensBurned(address indexed from, uint256 amount)`
  - `TreasuryFunded(address indexed from, uint256 amount)`

### `EcoBurnController.sol`

Calculates volume-based dynamic fee rates.

- **Key Functions**:
  - `currentFeeRateBps() view returns (uint16)`: Current fee rate (10–50 bps).
  - `burnPortionBps() view returns (uint16)`: Burn portion (50% of total fee).
  - `treasuryPortionBps() view returns (uint16)`: Treasury portion (50% of total fee).
  - `recordTransaction()`: Increments daily transaction volume.
  - `updateFeeTiers(...)`: Updates volume threshold tiers.

---

## 2. Treasury Layer

### `EcoTreasury.sol`

Accumulates fees and executes milestone tranches.

- **Key Functions**:
  - `balance() view returns (uint256)`: Current ECO reserves.
  - `createProposal(address recipient, uint256 amount, string metadataURI)`
  - `approveProposal(uint256 proposalId)`
  - `fundProposal(uint256 proposalId)`: Verifies `EcoTreasuryPolicy` limits before transfer.
  - `rejectProposal(uint256 proposalId)`

### `EcoTreasuryPolicy.sol`

Enforces mathematical spending guardrails.

- **Key Functions**:
  - `quarterlyCapBps() view returns (uint16)`: Default 1000 bps (10%).
  - `projectCapBps() view returns (uint16)`: Default 200 bps (2%).
  - `checkDisbursement(uint256 amount, uint256 balance) view returns (bool)`
  - `recordDisbursement(uint256 amount)`

---

## 3. Agent Layer

### `EcoAgentRegistry.sol`

Manages AI agent registration, staking, and graduated levels.

- **Key Functions**:
  - `registerAgent(string metadataURI)`: Self-registration with 100 ECO fee.
  - `registerAgentWithOperator(address agentWallet, string metadataURI)`
  - `stake(uint256 amount)`: Adds collateral.
  - `unstake(uint256 amount)`: Withdraws unlocked collateral.
  - `requestLevelUp()`: Promotes agent if stake & reputation thresholds are met.
  - `updateReputation(address wallet, uint256 rep)`: Admin/oracle update.
  - `slash(address wallet, uint256 amount)`: Slashes errant agent stake.

### `EcoAgentInsurance.sol`

Underwrites autonomous agent errors.

- **Key Functions**:
  - `deposit(uint256 amount)`: Adds insurance liquidity.
  - `submitClaim(uint256 amount, string reason)`
  - `approveClaim(uint256 claimId)`: Council authorization.
  - `payClaim(uint256 claimId)`: Executes payout.

### `EcoPaymaster.sol`

Sponsors transaction gas for verified agents.

- **Key Functions**:
  - `checkEligibility(address agent) view returns (bool)`
  - `deposit() payable`: Adds ETH gas liquidity.
  - `withdrawGas(address recipient, uint256 amount)`

---

## 4. Ecosystem & MRV Layer

### `EcoMRVOracle.sol`

On-chain attestation registry for ecological verifications.

- **Key Functions**:
  - `submitAttestation(Attestation attestation) returns (bytes32)`
  - `getAttestation(bytes32 id) view returns (Attestation)`
  - `getProjectAttestations(bytes32 projectId) view returns (bytes32[])`
  - `payForQuery()`: Pays query fee.

### `EcoProjectRegistry.sol`

Ecological project proposal and milestone tracking.

- **Key Functions**:
  - `proposeProject(uint256 requestedAmount, string metadataURI) returns (uint256)`
  - `updateProjectStatus(uint256 projectId, ProjectStatus status)`

### `EcoStaking.sol`

General and project-indexed impact staking.

- **Key Functions**:
  - `stakeFor(uint256 amount, uint256 projectId)`
  - `unstake(uint256 index)`
  - `getStakes(address staker) view returns (StakeInfo[])`

---

## 5. Governance Layer

### `EcoGovernor.sol`

OpenZeppelin Governor with agent voting cap enforcement.

- **Key Functions**:
  - `propose(...) returns (uint256)`: 100,000 ECO threshold.
  - `castVote(uint256 proposalId, uint8 support)`
  - `getVotes(address account, uint256 timepoint) view`: Applies 5% maximum cap to AI agents.
  - `quorum(uint256 timepoint) view`: 4% quorum requirement.

### `EcoTimelock.sol`

48-hour timelock execution controller.

### `EcoHumanOverride.sol`

7-seat multisig for emergency interventions.

- **Key Functions**:
  - `proposeAction(address target, bytes data) returns (uint256)`
  - `approveAction(uint256 actionId)`: Automatically executes upon reaching 5/7 votes.

### `EcoVesting.sol`

Cliff and milestone-gated linear token vesting.

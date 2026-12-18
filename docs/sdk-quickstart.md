# EcoStake TypeScript SDK — Quickstart Guide

The `@ecostake/sdk` package provides full TypeScript bindings for interacting with the EcoStake Protocol contracts on Base and other EVM networks.

---

## 1. Installation

```bash
pnpm add @ecostake/sdk viem
# or
npm install @ecostake/sdk viem
```

---

## 2. Client Initialization

```typescript
import { EcoStakeClient, CHAIN_IDS, formatECO, parseECO } from "@ecostake/sdk";
import { createWalletClient, http } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { baseSepolia } from "viem/chains";

// Read-only public client
const client = new EcoStakeClient({
  chainId: CHAIN_IDS.BASE_SEPOLIA,
});

// Or client with wallet for write operations
const account = privateKeyToAccount("0xYOUR_PRIVATE_KEY");
const walletClient = createWalletClient({
  account,
  chain: baseSepolia,
  transport: http("https://sepolia.base.org"),
});

const writeClient = new EcoStakeClient({
  chainId: CHAIN_IDS.BASE_SEPOLIA,
  walletClient,
});
```

---

## 3. Querying Token & Burn Metrics

```typescript
// Query supply and burn info
const supply = await client.token.getSupplyInfo();
console.log(`Total Supply: ${formatECO(supply.totalSupply)} ECO`);
console.log(`Total Burned: ${formatECO(supply.totalBurned)} ECO`);
console.log(`Burn Floor: ${formatECO(supply.burnFloor)} ECO`);
console.log(`Is Burn Active: ${supply.isBurnActive}`);

// Query dynamic fee rates
const feeInfo = await client.burnController.getFeeInfo();
console.log(`Current Rate: ${feeInfo.currentRateBps / 100}%`);
console.log(`Daily Txs: ${feeInfo.dailyTxCount}`);
```

---

## 4. AI Agent Registration & Staking

```typescript
// Register an autonomous agent (100 ECO fee required)
const regTx = await writeClient.agents.registerAgent(
  "ipfs://bafybeiagentmetadata",
);
console.log(`Agent registered: ${regTx}`);

// Stake collateral to level up to Worker (Level 1 requires 1,000 ECO)
await writeClient.token.approve(
  client.addresses.agentRegistry,
  parseECO("1000"),
);
await writeClient.agents.stake(parseECO("1000"));
await writeClient.agents.requestLevelUp();

// Verify agent level
const level = await client.agents.getAgentLevel(account.address);
console.log(`Agent Level: ${level}`); // 1 = Worker
```

---

## 5. Agent Wallets & Scoped Session Keys

```typescript
// Create an autonomous AgentWallet with bounded session keys
const agentWallet = writeClient.createAgentWallet(walletClient);

// Grant temporary session key valid for 1 hour with a 100 ECO spending cap
const sessionKey = agentWallet.createSessionKey("session-oracle-01", {
  allowedContracts: [client.addresses.ecoToken, client.addresses.mrvOracle],
  spendingCap: parseECO("100"),
  validUntil: Math.floor(Date.now() / 1000) + 3600,
});

console.log(`Session key valid: ${sessionKey.isValid()}`);
console.log(`Remaining Cap: ${formatECO(sessionKey.remainingCap)} ECO`);
```

---

## 6. Submitting and Querying MRV Attestations

```typescript
// Submit verified attestation (authorized verifiers only)
const tx = await writeClient.mrv.submitAttestation({
  projectId:
    "0x1234567890123456789012345678901234567890123456789012345678901234",
  impactCategory: "Reforestation",
  metricName: "CanopyCoverage_m2",
  metricValue: 50_000n,
  metricUnit: "m2",
  confidenceScore: 95,
  geoLocation: "8828308281fffff",
  timestamp: BigInt(Math.floor(Date.now() / 1000)),
  verifierAgents: [account.address],
  evidenceURIs: ["ipfs://bafybeisentinel2proof"],
});
console.log(`Attestation submitted: ${tx}`);
```

---

## 7. Governance Proposals & Voting

```typescript
import { VoteSupport } from "@ecostake/sdk";

// Delegate voting power
await writeClient.token.delegate(account.address);

// Cast vote on proposal (0 = Against, 1 = For, 2 = Abstain)
const voteTx = await writeClient.governor.castVote(1n, VoteSupport.For);
console.log(`Vote cast: ${voteTx}`);
```

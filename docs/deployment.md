# EcoStake Deployment Runbook

This guide covers deploying the full suite of 13 EcoStake contracts to local, testnet (Base Sepolia), and mainnet environments.

---

## 1. Prerequisites

- Foundry toolchain (`forge`, `cast`)
- Node.js `^20.0.0` & `pnpm ^9.0.0`
- Base Sepolia RPC & Deployer Private Key with testnet ETH

---

## 2. Environment Configuration

Copy `.env.example` to `.env` and configure keys:

```bash
cp .env.example .env
```

Required variables:

```ini
BASE_SEPOLIA_RPC_URL=https://sepolia.base.org
DEPLOYER_PRIVATE_KEY=0x...
BASESCAN_API_KEY=...
```

---

## 3. Deploying to Base Sepolia Testnet

```bash
cd packages/contracts
forge script script/Deploy.s.sol:Deploy \
  --rpc-url $BASE_SEPOLIA_RPC_URL \
  --broadcast \
  --verify \
  -vvvv
```

---

## 4. Post-Deployment Address Sync

Copy the logged contract addresses to:

1. `packages/sdk/src/utils/constants.ts` (under `ADDRESSES[CHAIN_IDS.BASE_SEPOLIA]`)
2. `deploy/addresses/base-sepolia.json`

Rebuild the SDK:

```bash
pnpm --filter @ecostake/sdk build
```

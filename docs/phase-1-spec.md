# Phase 1 — Genesis & Integration Specification

> **EcoStake Protocol** · Phase 1 Technical Roadmap & System Specification

---

## 1. Executive Summary

Phase 1 marks the transition from foundational smart contract development (Phase 0) into **live execution and integration**. It establishes:

1. **Multi-Environment Contract Deployments** (Anvil Localhost & Base Sepolia L2).
2. **Web3 Application Integration** in `apps/dashboard` (Wagmi + Viem multi-wallet connectivity).
3. **Reactive On-Chain State** powering the governance, treasury, and burn telemetry dashboards.
4. **Autonomous MRV Oracle Daemon** performing continuous multi-layer verification and publishing on-chain attestations.
5. **Interactive Agent Registrations** enabling AI agents and operators to register and stake on-chain.

---

## 2. Architecture & Service Topology

```
                                  ┌────────────────────────┐
                                  │   Base Sepolia / L2    │
                                  │      (or Anvil)        │
                                  └───────────▲────────────┘
                                              │
                       ┌──────────────────────┴──────────────────────┐
                       │ RPC / Smart Contracts                       │
                       │ • EcoToken                                  │
                       │ • EcoBurnController                         │
                       │ • EcoTreasury & EcoTreasuryPolicy           │
                       │ • EcoAgentRegistry & Insurance              │
                       │ • EcoMRVOracle                              │
                       │ • EcoGovernor & Timelock                    │
                       └───────────────▲──────────────▲──────────────┘
                                       │              │
                    Wagmi Contract Calls              │ On-Chain Attestations
                                       │              │
              ┌────────────────────────┴─┐          ┌─┴────────────────────────┐
              │      apps/dashboard      │          │     packages/oracle      │
              │  (Next.js 16 + Wagmi v2) │          │  (MRV Daemon Scheduler)  │
              │ • Live metrics hook      │          │ • Sentinel-2 NDVI        │
              │ • Wallet connection      │          │ • IoT Ground Truth       │
              │ • Agent registration     │          │ • Human Validators       │
              └──────────────────────────┘          └──────────────────────────┘
```

---

## 3. Deployment Runbook

### 3.1 Local Development (Zero-Cost Anvil Testnet)

1. **Start Anvil**:

   ```bash
   anvil --port 8545
   ```

2. **Deploy the 13 Protocol Contracts**:

   ```bash
   cd packages/contracts
   DEPLOYER_PRIVATE_KEY=0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80 \
   forge script script/Deploy.s.sol:Deploy \
     --rpc-url http://127.0.0.1:8545 \
     --broadcast
   ```

3. **Addresses File**:
   Addresses are automatically logged and saved to `deploy/addresses/localhost.json`.

---

### 3.2 Base Sepolia Testnet Deployment

1. **Configure Environment Variables**:
   Copy `.env.example` to `.env`:

   ```ini
   BASE_SEPOLIA_RPC_URL=https://sepolia.base.org
   DEPLOYER_PRIVATE_KEY=0x<YOUR_FUNDED_PRIVATE_KEY>
   BASESCAN_API_KEY=<OPTIONAL_FOR_VERIFICATION>
   ```

2. **Broadcast Deployment**:

   ```bash
   cd packages/contracts
   forge script script/Deploy.s.sol:Deploy \
     --rpc-url $BASE_SEPOLIA_RPC_URL \
     --broadcast \
     --verify \
     -vvvv
   ```

3. **Sync Addresses**:
   Update `deploy/addresses/base-sepolia.json` and `packages/sdk/src/utils/constants.ts` under `ADDRESSES[CHAIN_IDS.BASE_SEPOLIA]`.

4. **Rebuild SDK**:
   ```bash
   pnpm --filter @ecostake/sdk build
   ```

---

## 4. Dashboard Web3 Integration

### 4.1 Wagmi Stack

- **Provider**: `apps/dashboard/src/components/providers/Web3Provider.tsx` provides `<WagmiProvider>` and `<QueryClientProvider>`.
- **Config**: `apps/dashboard/src/lib/wagmi.ts` configures Base Sepolia (84532) and Anvil Localhost (31337) with Injected connector support.
- **Header**: `apps/dashboard/src/components/layout/Header.tsx` includes:
  - Multi-wallet connection/disconnection
  - Truncated address badge (`0x...`)
  - Active chain indicator and switcher (Base Sepolia $\leftrightarrow$ Localhost)
- **Metrics Hook**: `apps/dashboard/src/hooks/useProtocolMetrics.ts` queries:
  - `EcoToken.totalBurned()` & `totalSupply()`
  - `EcoTreasury.balance()`
  - `EcoBurnController.currentFeeRateBps()` & `dailyTransactionCount()`
  - `EcoAgentRegistry.totalAgents()`

---

## 5. MRV Oracle Autonomous Daemon

The background daemon operates continuously in `packages/oracle/src/daemon.ts`:

### 5.1 Verification Pipeline Cycle

1. **Ingestion**:
   - Queries target project metadata and geo-coordinates.
   - Fetches Layer 1 Sentinel-2 remote sensing NDVI.
   - Fetches Layer 2 IoT soil moisture, humidity, and ground truth.
   - Fetches Layer 3 community validator signatures.
2. **Consensus**:
   - Executes `CrossValidator.validate()`. Requires $\ge 3$ agreeing layers.
   - Calculates combined confidence score (0–100%).
3. **On-Chain Broadcasting**:
   - Submits `submitAttestation()` call signed by the Verifier Agent wallet.
   - Records transaction hash and verification logs.

### 5.2 Starting the Daemon

```bash
# Run one cycle (test mode)
RUN_ONCE=true pnpm --filter @ecostake/oracle start:daemon

# Run continuous background daemon (default 15s poll interval)
pnpm --filter @ecostake/oracle start:daemon

# Override parameters
POLL_INTERVAL_MS=60000 BASE_SEPOLIA_RPC_URL=https://sepolia.base.org pnpm --filter @ecostake/oracle start:daemon
```

---

## 6. Verification & Quality Gates

| Verification Check     | Target                        | Status          |
| ---------------------- | ----------------------------- | --------------- |
| Foundry Test Suite     | 80/80 Tests Passing           | ✅ Passing      |
| Local Anvil Deployment | 13/13 Contracts Deployed      | ✅ Successful   |
| SDK Compilation        | Clean Build & Typecheck       | ✅ Successful   |
| Dashboard Compilation  | Next.js 16 Production Build   | ✅ Successful   |
| Oracle Daemon Cycle    | On-Chain Attestation Verified | ✅ Tx Confirmed |

# EcoStake — Base Sepolia Testnet Launch Runbook

> **Target Network**: Base Sepolia (Ethereum Layer-2 Testnet)  
> **Chain ID**: `84532`  
> **Currency**: Sepolia ETH (`ETH`)  
> **Explorer**: [https://sepolia.basescan.org](https://sepolia.basescan.org)

---

## 1. Prerequisites & Faucets

Deploying the entire 13-contract protocol suite consumes approximately **0.026 to 0.035 ETH** in transaction gas on Base Sepolia.

### Faucets for Free Base Sepolia ETH

1. **Coinbase Developer Faucet**:  
   [https://faucet.quicknode.com/base/sepolia](https://faucet.quicknode.com/base/sepolia) (Requires GitHub/Coinbase account, distributes up to 0.05 ETH).
2. **Superchain Faucet**:  
   [https://console.optimism.io/faucet](https://console.optimism.io/faucet) (Connect GitHub/WorldID, select Base Sepolia, gives 0.05 ETH).
3. **Base Official Faucet**:  
   [https://www.base.org/faucets](https://www.base.org/faucets)
4. **Google Cloud Web3 Faucet**:  
   [https://cloud.google.com/application/web3/faucet/ethereum/sepolia](https://cloud.google.com/application/web3/faucet/ethereum/sepolia) (Can bridge from Sepolia to Base Sepolia via [Base Bridge](https://bridge.base.org)).

---

## 2. Environment Configuration

1. Copy `.env.example` to `.env`:

   ```bash
   cp .env.example .env
   ```

2. Configure your credentials in `.env`:
   ```ini
   # Base Sepolia RPC (default public RPC or Alchemy/Infura endpoint)
   BASE_SEPOLIA_RPC_URL=https://sepolia.base.org

   # Deployer Private Key (must hold >= 0.035 Base Sepolia ETH)
   DEPLOYER_PRIVATE_KEY=0xYOUR_HEX_PRIVATE_KEY

   # BaseScan API Key (for contract code verification)
   BASESCAN_API_KEY=YOUR_BASESCAN_API_KEY
   ```
   > [!TIP]
   > You can generate a free BaseScan API key by registering at [https://basescan.org/myapikey](https://basescan.org/myapikey).

---

## 3. Pre-Flight Readiness Verification

Before broadcasting any live transactions, run the automated diagnostic check:

```bash
pnpm preflight:sepolia
```

This verifies:

- ✅ Base Sepolia RPC connectivity and block height.
- ✅ Chain ID matches `84532`.
- ✅ Deployer wallet balance is sufficient ($\ge 0.035$ ETH).
- ✅ BaseScan verification key is configured.

---

## 4. Broadcasting the Deployment

Once `pnpm preflight:sepolia` reports readiness, run the automated deployer:

```bash
pnpm deploy:sepolia
```

### What this command does:

1. Re-validates environment pre-flight checks.
2. Deploys all 13 contracts to Base Sepolia with 48h timelock and council governance.
3. Automatically verifies all contract source code on BaseScan.
4. Executes `pnpm sync:sepolia` to extract contract addresses from the broadcast log.
5. Updates `deploy/addresses/base-sepolia.json` and `@ecostake/sdk/constants.ts`.
6. Rebuilds `@ecostake/sdk` so all dashboard and agent services immediately recognize the testnet contracts.

---

## 5. Post-Deployment Verification

### 5.1 Verify Contracts on BaseScan

Check each deployed contract on the block explorer:

- `EcoToken`: [https://sepolia.basescan.org/token/{address}](https://sepolia.basescan.org)
- `EcoGovernor`: [https://sepolia.basescan.org/address/{address}](https://sepolia.basescan.org)
- `EcoMRVOracle`: [https://sepolia.basescan.org/address/{address}](https://sepolia.basescan.org)

### 5.2 Testnet Dashboard Interaction

1. Start the dashboard:
   ```bash
   pnpm --filter dashboard dev
   ```
2. Open `http://localhost:3000`.
3. In the Header, switch the network dropdown to **Base Sepolia**.
4. Connect MetaMask or Coinbase Wallet.
5. All cards will display live Base Sepolia on-chain data!

### 5.3 Launch the Autonomous MRV Daemon on Testnet

Start the background oracle service targeting Base Sepolia:

```bash
CHAIN_ID=84532 pnpm --filter @ecostake/oracle start:daemon
```

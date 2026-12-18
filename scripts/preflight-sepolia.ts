/**
 * EcoStake — Base Sepolia Pre-Flight Diagnostic Tool
 *
 * Validates RPC connectivity, chain ID, deployer balance, and BaseScan keys
 * before broadcasting live transactions.
 */

import { createPublicClient, formatEther, http } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { baseSepolia } from "viem/chains";
import * as fs from "fs";
import * as path from "path";

// Load .env if present
const envPath = path.resolve(process.cwd(), ".env");
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, "utf-8");
  for (const line of envContent.split("\n")) {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith("#") && trimmed.includes("=")) {
      const [key, ...rest] = trimmed.split("=");
      const val = rest
        .join("=")
        .trim()
        .replace(/^["'](.*)["']$/, "$1");
      if (!process.env[key.trim()]) {
        process.env[key.trim()] = val;
      }
    }
  }
}

async function runPreflight() {
  console.log("=========================================================");
  console.log(" 🔍 EcoStake Base Sepolia Pre-Flight Diagnostic Tool");
  console.log("=========================================================\n");

  const rpcUrl = process.env.BASE_SEPOLIA_RPC_URL || "https://sepolia.base.org";
  const privateKey = process.env.DEPLOYER_PRIVATE_KEY;
  const basescanApiKey = process.env.BASESCAN_API_KEY;

  let hasErrors = false;
  let hasWarnings = false;

  // 1. Check RPC & Chain ID
  console.log(`[1/4] Checking RPC: ${rpcUrl}`);
  try {
    const startTime = Date.now();
    const publicClient = createPublicClient({
      chain: baseSepolia,
      transport: http(rpcUrl),
    });

    const chainId = await publicClient.getChainId();
    const blockNumber = await publicClient.getBlockNumber();
    const latency = Date.now() - startTime;

    if (chainId === 84532) {
      console.log(`  ✅ Connected to Base Sepolia (Chain ID: ${chainId})`);
      console.log(`  ✅ Latest Block: #${blockNumber} (${latency}ms latency)`);
    } else {
      console.error(
        `  ❌ Invalid Chain ID! Expected 84532 (Base Sepolia), received ${chainId}`,
      );
      hasErrors = true;
    }
  } catch (rpcErr) {
    console.error(
      `  ❌ Failed to connect to RPC: ${(rpcErr as Error).message}`,
    );
    hasErrors = true;
  }

  // 2. Check Deployer Private Key & Balance
  console.log(`\n[2/4] Checking Deployer Wallet Configuration`);
  if (!privateKey || privateKey.trim() === "" || privateKey === "0x...") {
    console.error(`  ❌ DEPLOYER_PRIVATE_KEY is missing or empty in .env!`);
    console.log(
      `     Please add: DEPLOYER_PRIVATE_KEY=0x... to your .env file.`,
    );
    hasErrors = true;
  } else {
    try {
      const formattedKey = (
        privateKey.startsWith("0x") ? privateKey : `0x${privateKey}`
      ) as `0x${string}`;
      const account = privateKeyToAccount(formattedKey);
      console.log(`  ✅ Derived Deployer Address: ${account.address}`);

      // Check balance on Base Sepolia
      const publicClient = createPublicClient({
        chain: baseSepolia,
        transport: http(rpcUrl),
      });

      const balance = await publicClient.getBalance({
        address: account.address,
      });
      const balanceEth = Number(formatEther(balance));
      console.log(`  💰 Current Balance: ${balanceEth.toFixed(4)} ETH`);

      const MINIMUM_REQUIRED_ETH = 0.035;
      if (balanceEth >= MINIMUM_REQUIRED_ETH) {
        console.log(
          `  ✅ Balance is sufficient for deploying 13 contracts (>= ${MINIMUM_REQUIRED_ETH} ETH)`,
        );
      } else {
        console.warn(`  ⚠️ Insufficient balance for deployment!`);
        console.warn(
          `     Current: ${balanceEth.toFixed(4)} ETH | Required: ~${MINIMUM_REQUIRED_ETH} ETH`,
        );
        console.log(
          `     Fund your wallet with testnet ETH from one of these faucets:`,
        );
        console.log(
          `       - Coinbase Developer Faucet: https://faucet.quicknode.com/base/sepolia`,
        );
        console.log(
          `       - Superchain Faucet: https://console.optimism.io/faucet`,
        );
        console.log(`       - Base Faucet: https://www.base.org/faucets`);
        hasWarnings = true;
      }
    } catch (keyErr) {
      console.error(
        `  ❌ Invalid private key format: ${(keyErr as Error).message}`,
      );
      hasErrors = true;
    }
  }

  // 3. Check BaseScan API Key
  console.log(`\n[3/4] Checking BaseScan Contract Verification Config`);
  if (!basescanApiKey || basescanApiKey.trim() === "") {
    console.warn(`  ⚠️ BASESCAN_API_KEY is not set.`);
    console.warn(
      `     Contracts will deploy, but auto-verification on BaseScan will be skipped.`,
    );
    console.warn(`     Get a free key at: https://basescan.org/myapikey`);
    hasWarnings = true;
  } else {
    console.log(
      `  ✅ BASESCAN_API_KEY configured (${basescanApiKey.slice(0, 4)}...${basescanApiKey.slice(-4)})`,
    );
  }

  // 4. Summary & Recommendation
  console.log(`\n[4/4] Diagnostic Summary`);
  if (hasErrors) {
    console.error(`\n❌ PRE-FLIGHT CHECK FAILED.`);
    console.error(`Please fix the errors above before running deployment.`);
    process.exit(1);
  } else if (hasWarnings) {
    console.warn(`\n⚠️ PRE-FLIGHT CHECK PASSED WITH WARNINGS.`);
    console.warn(
      `You may proceed once you have funded your wallet with Base Sepolia ETH.`,
    );
  } else {
    console.log(
      `\n✨ ALL PRE-FLIGHT CHECKS PASSED! Ready for Base Sepolia deployment.`,
    );
    console.log(`Run: pnpm deploy:sepolia`);
  }
}

runPreflight().catch((err) => {
  console.error("Fatal preflight error:", err);
  process.exit(1);
});

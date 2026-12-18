/**
 * EcoStake — Automated Deployment Address Synchronizer
 *
 * Parses Foundry broadcast output, updates deploy/addresses/base-sepolia.json,
 * synchronizes @ecostake/sdk constants, and rebuilds the SDK.
 */

import * as fs from "fs";
import * as path from "path";
import { execSync } from "child_process";

const CHAIN_ID = process.argv[2] ? parseInt(process.argv[2]) : 84532;
const BROADCAST_PATH = path.resolve(
  process.cwd(),
  `packages/contracts/broadcast/Deploy.s.sol/${CHAIN_ID}/run-latest.json`,
);

const CONTRACT_KEY_MAP: Record<string, string> = {
  EcoBurnController: "burnController",
  EcoToken: "ecoToken",
  EcoTreasury: "treasury",
  EcoTreasuryPolicy: "treasuryPolicy",
  EcoHumanOverride: "humanOverride",
  EcoAgentInsurance: "insurance",
  EcoAgentRegistry: "agentRegistry",
  EcoPaymaster: "paymaster",
  EcoProjectRegistry: "projectRegistry",
  EcoMRVOracle: "mrvOracle",
  EcoStaking: "staking",
  EcoVesting: "vesting",
  EcoTimelock: "timelock",
  EcoGovernor: "governor",
};

export async function syncDeployment() {
  console.log("=========================================================");
  console.log(` 🔄 Syncing Deployment Addresses for Chain ID: ${CHAIN_ID}`);
  console.log("=========================================================\n");

  let targetPath = BROADCAST_PATH;
  if (!fs.existsSync(targetPath)) {
    const dryRunPath = path.resolve(
      process.cwd(),
      `packages/contracts/broadcast/Deploy.s.sol/${CHAIN_ID}/dry-run/run-latest.json`,
    );
    if (fs.existsSync(dryRunPath)) {
      targetPath = dryRunPath;
      console.log(
        `ℹ️ Live broadcast not found; reading simulated dry-run artifact: ${targetPath}\n`,
      );
    } else {
      console.error(`❌ Broadcast file not found at: ${BROADCAST_PATH}`);
      console.error(`Have you run the deployment script for this chain?`);
      console.error(
        `Example: forge script script/Deploy.s.sol:Deploy --rpc-url https://sepolia.base.org --broadcast`,
      );
      process.exit(1);
    }
  }

  const broadcastData = JSON.parse(fs.readFileSync(targetPath, "utf-8"));
  const transactions = broadcastData.transactions || [];
  const extractedAddresses: Record<string, string> = {};

  for (const tx of transactions) {
    if (
      tx.transactionType === "CREATE" &&
      tx.contractName &&
      tx.contractAddress
    ) {
      const mappedKey = CONTRACT_KEY_MAP[tx.contractName];
      if (mappedKey) {
        extractedAddresses[mappedKey] = tx.contractAddress;
      }
    }
  }

  console.log(
    `Found ${Object.keys(extractedAddresses).length} deployed contracts:`,
  );
  for (const [key, addr] of Object.entries(extractedAddresses)) {
    console.log(
      `  • ${key.padEnd(18)}: ${addr} (https://sepolia.basescan.org/address/${addr})`,
    );
  }

  // 1. Update deploy/addresses/base-sepolia.json
  const addressesFilePath = path.resolve(
    process.cwd(),
    "deploy/addresses/base-sepolia.json",
  );
  const addressConfig = {
    chainId: CHAIN_ID,
    network: "base-sepolia",
    contracts: extractedAddresses,
  };

  fs.writeFileSync(
    addressesFilePath,
    JSON.stringify(addressConfig, null, 2) + "\n",
  );
  console.log(`\n✅ Updated: ${addressesFilePath}`);

  // 2. Update packages/sdk/src/utils/constants.ts
  const sdkConstantsPath = path.resolve(
    process.cwd(),
    "packages/sdk/src/utils/constants.ts",
  );
  if (fs.existsSync(sdkConstantsPath)) {
    let constantsContent = fs.readFileSync(sdkConstantsPath, "utf-8");

    // Replace the [CHAIN_IDS.BASE_SEPOLIA] block
    const baseSepoliaBlockRegex = /\[CHAIN_IDS\.BASE_SEPOLIA\]:\s*\{[\s\S]*?\}/;
    const newBlock = `[CHAIN_IDS.BASE_SEPOLIA]: {
    ecoToken: "${extractedAddresses.ecoToken || "0x0000000000000000000000000000000000000000"}",
    burnController: "${extractedAddresses.burnController || "0x0000000000000000000000000000000000000000"}",
    treasury: "${extractedAddresses.treasury || "0x0000000000000000000000000000000000000000"}",
    treasuryPolicy: "${extractedAddresses.treasuryPolicy || "0x0000000000000000000000000000000000000000"}",
    agentRegistry: "${extractedAddresses.agentRegistry || "0x0000000000000000000000000000000000000000"}",
    agentInsurance: "${extractedAddresses.insurance || "0x0000000000000000000000000000000000000000"}",
    projectRegistry: "${extractedAddresses.projectRegistry || "0x0000000000000000000000000000000000000000"}",
    mrvOracle: "${extractedAddresses.mrvOracle || "0x0000000000000000000000000000000000000000"}",
    staking: "${extractedAddresses.staking || "0x0000000000000000000000000000000000000000"}",
    paymaster: "${extractedAddresses.paymaster || "0x0000000000000000000000000000000000000000"}",
    governor: "${extractedAddresses.governor || "0x0000000000000000000000000000000000000000"}",
    humanOverride: "${extractedAddresses.humanOverride || "0x0000000000000000000000000000000000000000"}",
    vesting: "${extractedAddresses.vesting || "0x0000000000000000000000000000000000000000"}",
  }`;

    constantsContent = constantsContent.replace(
      baseSepoliaBlockRegex,
      newBlock,
    );
    fs.writeFileSync(sdkConstantsPath, constantsContent);
    console.log(`✅ Updated: ${sdkConstantsPath}`);

    // 3. Rebuild SDK
    console.log("\n📦 Rebuilding @ecostake/sdk...");
    try {
      execSync("pnpm --filter @ecostake/sdk build", { stdio: "inherit" });
      console.log("✨ @ecostake/sdk rebuilt successfully!");
    } catch (buildErr) {
      console.error("⚠️ Failed to rebuild SDK:", (buildErr as Error).message);
    }
  }

  console.log("\n🎉 Deployment synchronization complete!");
}

if (import.meta.url === `file://${process.argv[1]}`) {
  syncDeployment().catch((err) => {
    console.error("Fatal sync error:", err);
    process.exit(1);
  });
}

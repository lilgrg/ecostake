/**
 * EcoStake MRV Oracle Daemon
 *
 * Autonomous background service that continuously verifies ecological restoration projects
 * using multi-layer consensus (Sentinel-2 NDVI, IoT ground truth, human attestations)
 * and publishes on-chain EAS attestations.
 */

import { MRVOracleService } from "./index";
import { OracleTelemetryServer } from "./telemetry";
import { EcoStakeClient, CHAIN_IDS, ADDRESSES } from "@ecostake/sdk";
import { createWalletClient, http } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { localhost, baseSepolia } from "viem/chains";

interface MonitoredProject {
  id: string;
  name: string;
  location: string;
  category: string;
}

const MONITORED_PROJECTS: MonitoredProject[] = [
  {
    id: "0x616d617a6f6e2d7265666f726573740000000000000000000000000000000001",
    name: "Amazon Basin Reforestation Corridor",
    location: "-3.4653,-62.2159",
    category: "Reforestation",
  },
  {
    id: "0x6b656e79612d6d616e67726f7665000000000000000000000000000000000002",
    name: "Kenya Gazi Bay Mangrove Conservation",
    location: "-4.4231,39.5089",
    category: "Blue Carbon",
  },
  {
    id: "0x73636f746c616e642d706561746c616e64000000000000000000000000000003",
    name: "Scottish Highlands Peatland Restoration",
    location: "57.3229,-4.4244",
    category: "Peatland Restoration",
  },
];

export async function runDaemon() {
  console.log("=========================================================");
  console.log(" 🌿 EcoStake MRV Oracle Autonomous Daemon Service");
  console.log(" Multi-Layer Ecological Verification Engine");
  console.log("=========================================================\n");

  const rpcUrl = process.env.BASE_SEPOLIA_RPC_URL || "http://127.0.0.1:8545";
  const chainId = process.env.CHAIN_ID
    ? parseInt(process.env.CHAIN_ID)
    : CHAIN_IDS.LOCALHOST;
  const privateKey =
    process.env.ORACLE_PRIVATE_KEY ||
    "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80";
  const pollIntervalMs = process.env.POLL_INTERVAL_MS
    ? parseInt(process.env.POLL_INTERVAL_MS)
    : 15_000;
  const port = process.env.PORT ? parseInt(process.env.PORT) : 9100;

  const telemetry = new OracleTelemetryServer("oracle-daemon", port);
  await telemetry.start();

  console.log(
    `[Config] Target Chain: ${chainId === CHAIN_IDS.LOCALHOST ? "Anvil Localhost (31337)" : "Base Sepolia (84532)"}`,
  );
  console.log(`[Config] RPC URL: ${rpcUrl}`);
  console.log(`[Config] Poll Interval: ${pollIntervalMs / 1000}s`);
  console.log(`[Config] Monitored Projects: ${MONITORED_PROJECTS.length}\n`);

  let client: EcoStakeClient | undefined;

  try {
    const chain = chainId === CHAIN_IDS.BASE_SEPOLIA ? baseSepolia : localhost;
    const account = privateKeyToAccount(privateKey as `0x${string}`);
    const walletClient = createWalletClient({
      account,
      chain,
      transport: http(rpcUrl),
    });

    client = new EcoStakeClient({
      chainId,
      rpcUrl,
      walletClient,
      addresses: ADDRESSES[chainId] ?? ADDRESSES[CHAIN_IDS.LOCALHOST],
    });

    console.log(`[Auth] Verifier Agent Wallet Initialized: ${account.address}`);
  } catch (err) {
    console.warn(
      `[Auth] Running in off-chain simulation mode (no signer configured): ${(err as Error).message}`,
    );
  }

  const oracleService = new MRVOracleService(client);
  let cycle = 1;
  let isRunning = true;

  const shutdown = () => {
    console.log("\n[Daemon] Gracefully shutting down MRV Oracle daemon...");
    isRunning = false;
    process.exit(0);
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);

  while (isRunning) {
    console.log(
      `\n--- Verification Cycle #${cycle} [${new Date().toISOString()}] ---`,
    );

    for (const project of MONITORED_PROJECTS) {
      try {
        console.log(
          `\n🔍 Verifying: ${project.name} (${project.id.slice(0, 10)}...)`,
        );
        const report = await oracleService.verifyProject(
          project.id,
          project.location,
        );

        console.log(
          `   Consensus Valid: ${report.validationResult.isValid ? "✅ YES" : "❌ NO"}`,
        );
        console.log(
          `   Confidence Score: ${report.validationResult.confidenceScore}%`,
        );
        console.log(
          `   Layers in Agreement: ${report.validationResult.layersAgreeing}/${report.validationResult.layersTotal}`,
        );

        if (report.txHash) {
          console.log(`   🚀 On-Chain Attestation Tx: ${report.txHash}`);
        }
        telemetry.recordCycle(true, Boolean(report.txHash));
      } catch (projectError) {
        telemetry.recordCycle(false);
        console.error(
          `   ⚠️ Verification failed for ${project.id}:`,
          (projectError as Error).message,
        );
      }
    }

    cycle++;
    console.log(
      `\n[Daemon] Cycle complete. Sleeping for ${pollIntervalMs / 1000}s...`,
    );

    // If RUN_ONCE environment variable is set, terminate after one cycle (useful for tests/CI)
    if (process.env.RUN_ONCE === "true") {
      break;
    }

    await new Promise((resolve) => setTimeout(resolve, pollIntervalMs));
  }
}

// Execute daemon when run directly
if (import.meta.url === `file://${process.argv[1]}`) {
  runDaemon().catch((err) => {
    console.error("[Daemon Fatal Error]", err);
    process.exit(1);
  });
}

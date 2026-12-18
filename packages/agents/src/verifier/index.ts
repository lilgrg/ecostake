/**
 * Reference Verifier Agent
 *
 * Responsibilities:
 *  - Continuously monitors assigned ecological restoration sites.
 *  - Ingests Sentinel-2 NDVI satellite bands, ground-truth IoT sensor data, and community attestations.
 *  - Executes multi-layer cross-validation consensus.
 *  - Generates cryptographic EAS-compatible impact attestations and submits them on-chain.
 */

import { MRVOracleService } from "@ecostake/oracle";
import {
  EcoStakeClient,
  CHAIN_IDS,
  ADDRESSES,
  type ImpactAttestation,
} from "@ecostake/sdk";
import { createWalletClient, http, type Hash } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { localhost, baseSepolia } from "viem/chains";

export interface VerifierConfig {
  agentName: string;
  privateKey: `0x${string}`;
  rpcUrl?: string;
  chainId?: number;
}

export class VerifierAgent {
  public readonly name: string;
  public readonly client: EcoStakeClient;
  public readonly oracle: MRVOracleService;
  public readonly accountAddress: `0x${string}`;

  constructor(config: VerifierConfig) {
    this.name = config.agentName;
    const chainId = config.chainId ?? CHAIN_IDS.LOCALHOST;
    const rpcUrl =
      config.rpcUrl ??
      (chainId === CHAIN_IDS.BASE_SEPOLIA
        ? "https://sepolia.base.org"
        : "http://127.0.0.1:8545");
    const account = privateKeyToAccount(config.privateKey);
    this.accountAddress = account.address;

    const chain = chainId === CHAIN_IDS.BASE_SEPOLIA ? baseSepolia : localhost;
    const walletClient = createWalletClient({
      account,
      chain,
      transport: http(rpcUrl),
    });

    this.client = new EcoStakeClient({
      chainId,
      rpcUrl,
      walletClient,
      addresses: ADDRESSES[chainId] ?? ADDRESSES[CHAIN_IDS.LOCALHOST],
    });

    this.oracle = new MRVOracleService(this.client);
  }

  /**
   * Run verification on an ecological project
   */
  async verifyProject(
    projectId: string,
    geoLocation: string,
  ): Promise<{
    isValid: boolean;
    confidenceScore: number;
    txHash?: Hash;
  }> {
    console.log(
      `[VerifierAgent:${this.name}] Beginning verification for project: ${projectId} at ${geoLocation}`,
    );
    const report = await this.oracle.verifyProject(projectId, geoLocation);

    console.log(
      `[VerifierAgent:${this.name}] Consensus Valid: ${report.validationResult.isValid}, Confidence: ${report.validationResult.confidenceScore}%`,
    );
    if (report.txHash) {
      console.log(
        `[VerifierAgent:${this.name}] On-chain attestation broadcasted: ${report.txHash}`,
      );
    }

    return {
      isValid: report.validationResult.isValid,
      confidenceScore: report.validationResult.confidenceScore,
      txHash: report.txHash,
    };
  }
}

import { TelemetryServer } from "../telemetry";

// CLI / Background Daemon runner
if (import.meta.url === `file://${process.argv[1]}`) {
  const verifier = new VerifierAgent({
    agentName: "Amazon-Canopy-Verifier",
    privateKey:
      (process.env.VERIFIER_PRIVATE_KEY as `0x${string}`) ||
      "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80",
    chainId: process.env.CHAIN_ID
      ? parseInt(process.env.CHAIN_ID)
      : CHAIN_IDS.LOCALHOST,
  });

  const port = process.env.PORT ? parseInt(process.env.PORT) : 9101;
  const telemetry = new TelemetryServer("verifier-bot", port);
  const pollIntervalMs = process.env.POLL_INTERVAL_MS
    ? parseInt(process.env.POLL_INTERVAL_MS)
    : 30_000;
  const runOnce = process.env.RUN_ONCE === "true";

  console.log(
    `[Verifier] Initializing autonomous bot: ${verifier.name} (${verifier.accountAddress})`,
  );

  async function start() {
    await telemetry.start();

    async function executeCycle() {
      try {
        console.log(
          `\n[Verifier] Starting attestation cycle at ${new Date().toISOString()}`,
        );
        const result = await verifier.verifyProject(
          "0x616d617a6f6e2d7265666f726573740000000000000000000000000000000001",
          "-3.4653,-62.2159",
        );
        telemetry.recordCycle(true);
        if (result.txHash) {
          telemetry.incrementCounter("attestations_submitted_total");
        }
        console.log("[Verifier] Cycle completed successfully.");
      } catch (err) {
        telemetry.recordCycle(false);
        console.error("[Verifier] Error during verification cycle:", err);
      }
    }

    await executeCycle();

    if (!runOnce) {
      console.log(
        `[Verifier] Daemon mode active. Polling every ${pollIntervalMs / 1000}s...`,
      );
      setInterval(executeCycle, pollIntervalMs);
    }
  }

  start().catch(console.error);
}

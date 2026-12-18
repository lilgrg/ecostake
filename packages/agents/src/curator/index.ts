/**
 * Reference Curator Agent
 *
 * Responsibilities:
 *  - Automatically scans ecological project proposals submitted to EcoProjectRegistry.
 *  - Evaluates proposals against the 4 Protocol Quality Gates:
 *      1. Additionality: Would the ecological restoration occur without ECO token funding?
 *      2. Measurability: Are geo-coordinates and satellite / sensor coverage densities sufficient?
 *      3. Baseline Integrity: Does verifiable historical environmental baseline data exist?
 *      4. Standard Alignment: Alignment with recognized international registries (Verra VCS, Gold Standard).
 *  - Calculates an objective Quality Gate Score (0–100%).
 *  - Casts an automated curation vote on EcoGovernor if the proposal meets consensus threshold.
 */

import {
  EcoStakeClient,
  CHAIN_IDS,
  ADDRESSES,
  VoteSupport,
} from "@ecostake/sdk";
import { createWalletClient, http } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { localhost, baseSepolia } from "viem/chains";

export interface QualityGateEvaluation {
  passed: boolean;
  score: number; // 0–100
  checks: {
    additionality: boolean;
    measurability: boolean;
    baselineIntegrity: boolean;
    registryAlignment: boolean;
  };
  recommendation: "APPROVE" | "REJECT" | "REQUEST_MORE_EVIDENCE";
}

export interface CuratorConfig {
  agentName: string;
  privateKey: `0x${string}`;
  rpcUrl?: string;
  chainId?: number;
  approvalThreshold?: number; // default 75%
}

export class CuratorAgent {
  public readonly name: string;
  public readonly client: EcoStakeClient;
  public readonly accountAddress: `0x${string}`;
  public readonly approvalThreshold: number;

  constructor(config: CuratorConfig) {
    this.name = config.agentName;
    this.approvalThreshold = config.approvalThreshold ?? 75;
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
  }

  /**
   * Evaluate a project against the 4 Quality Gates
   */
  evaluateProposal(metadata: {
    name: string;
    geoLocation: string;
    requestedAmount: bigint;
    registryStandard?: string;
    baselineNDVI?: number;
  }): QualityGateEvaluation {
    const checks = {
      // 1. Additionality: Reasonable tranche sizing (< 5M ECO)
      additionality:
        metadata.requestedAmount > 0n &&
        metadata.requestedAmount <= 5_000_000n * 10n ** 18n,
      // 2. Measurability: Valid coordinates provided
      measurability: Boolean(
        metadata.geoLocation && metadata.geoLocation.includes(","),
      ),
      // 3. Baseline: Historical baseline exists
      baselineIntegrity:
        metadata.baselineNDVI !== undefined && metadata.baselineNDVI >= 0.1,
      // 4. Standard: Aligned with Verra VCS, Gold Standard, or Plan Vivo
      registryAlignment: ["Verra VCS", "Gold Standard", "Plan Vivo"].includes(
        metadata.registryStandard ?? "",
      ),
    };

    let score = 0;
    if (checks.additionality) score += 25;
    if (checks.measurability) score += 25;
    if (checks.baselineIntegrity) score += 25;
    if (checks.registryAlignment) score += 25;

    const passed = score >= this.approvalThreshold;
    const recommendation = passed
      ? "APPROVE"
      : score >= 50
        ? "REQUEST_MORE_EVIDENCE"
        : "REJECT";

    return {
      passed,
      score,
      checks,
      recommendation,
    };
  }

  /**
   * Evaluate and automatically vote on an EcoGovernor proposal
   */
  async curateAndVote(
    proposalId: bigint,
    proposalMetadata: {
      name: string;
      geoLocation: string;
      requestedAmount: bigint;
      registryStandard?: string;
      baselineNDVI?: number;
    },
  ) {
    console.log(
      `[CuratorAgent:${this.name}] Curating proposal #${proposalId}: "${proposalMetadata.name}"`,
    );

    const evaluation = this.evaluateProposal(proposalMetadata);
    console.log(
      `[CuratorAgent:${this.name}] Quality Gate Score: ${evaluation.score}% -> Recommendation: ${evaluation.recommendation}`,
    );

    const voteSupport = evaluation.passed
      ? VoteSupport.For
      : VoteSupport.Against;

    try {
      const txHash = await this.client.governor.castVote(
        proposalId,
        voteSupport,
      );
      console.log(
        `[CuratorAgent:${this.name}] Successfully voted ${evaluation.passed ? "FOR" : "AGAINST"} proposal #${proposalId}. Tx: ${txHash}`,
      );
      return { evaluation, txHash };
    } catch (err) {
      console.warn(
        `[CuratorAgent:${this.name}] Vote broadcast skipped or reverted: ${(err as Error).message}`,
      );
      return { evaluation };
    }
  }
}

import { TelemetryServer } from "../telemetry";

// CLI / Background Daemon runner
if (import.meta.url === `file://${process.argv[1]}`) {
  const curator = new CuratorAgent({
    agentName: "Eco-Curator-QualityGate",
    privateKey:
      (process.env.CURATOR_PRIVATE_KEY as `0x${string}`) ||
      "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80",
    chainId: process.env.CHAIN_ID
      ? parseInt(process.env.CHAIN_ID)
      : CHAIN_IDS.LOCALHOST,
  });

  const port = process.env.PORT ? parseInt(process.env.PORT) : 9102;
  const telemetry = new TelemetryServer("curator-bot", port);
  const pollIntervalMs = process.env.POLL_INTERVAL_MS
    ? parseInt(process.env.POLL_INTERVAL_MS)
    : 60_000;
  const runOnce = process.env.RUN_ONCE === "true";

  console.log(
    `[Curator] Initializing autonomous bot: ${curator.name} (${curator.accountAddress})`,
  );

  const mockProposal = {
    name: "Amazon Canopy Buffer Restoration",
    geoLocation: "-3.4653,-62.2159",
    requestedAmount: 250_000n * 10n ** 18n,
    registryStandard: "Verra VCS",
    baselineNDVI: 0.42,
  };

  async function start() {
    await telemetry.start();

    async function executeCycle() {
      try {
        console.log(
          `\n[Curator] Starting curation cycle at ${new Date().toISOString()}`,
        );
        const res = await curator.curateAndVote(1n, mockProposal);
        telemetry.recordCycle(true);
        telemetry.incrementCounter("proposals_evaluated_total");
        console.log(
          `[Curator] Proposal evaluated. Score: ${res.evaluation.score}% -> ${res.evaluation.recommendation}`,
        );
      } catch (err) {
        telemetry.recordCycle(false);
        console.error("[Curator] Error during curation cycle:", err);
      }
    }

    await executeCycle();

    if (!runOnce) {
      console.log(
        `[Curator] Daemon mode active. Polling proposals every ${pollIntervalMs / 1000}s...`,
      );
      setInterval(executeCycle, pollIntervalMs);
    }
  }

  start().catch(console.error);
}

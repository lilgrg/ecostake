/**
 * Reference Sentinel Agent
 *
 * Responsibilities:
 *  - Serves as an autonomous ecological watchdog for funded restoration sites.
 *  - Continuously monitors satellite vegetation index (NDVI) time-series trends.
 *  - Detects anomalies such as illegal logging, canopy degradation, or vegetation drops (> 15% decline).
 *  - Emits telemetry alerts and flags fraudulent attestations for agent stake slashing.
 */

import { Sentinel2Adapter } from "@ecostake/oracle";
import {
  EcoStakeClient,
  CHAIN_IDS,
  ADDRESSES,
  EcoAgentRegistryABI,
} from "@ecostake/sdk";
import { createWalletClient, http, encodeFunctionData } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { localhost, baseSepolia } from "viem/chains";

export interface AnomalyReport {
  projectId: string;
  hasAnomaly: boolean;
  baselineNDVI: number;
  currentNDVI: number;
  changePercent: number;
  alertLevel: "NORMAL" | "WARNING" | "CRITICAL";
  auditRecommended: boolean;
}

export interface SentinelConfig {
  agentName: string;
  privateKey: `0x${string}`;
  rpcUrl?: string;
  chainId?: number;
  degradationThresholdPercent?: number; // default 15%
}

export class SentinelAgent {
  public readonly name: string;
  public readonly client: EcoStakeClient;
  public readonly accountAddress: `0x${string}`;
  public readonly sentinel2: Sentinel2Adapter;
  public readonly degradationThresholdPercent: number;

  constructor(config: SentinelConfig) {
    this.name = config.agentName;
    this.degradationThresholdPercent = config.degradationThresholdPercent ?? 15;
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

    this.sentinel2 = new Sentinel2Adapter();
  }

  /**
   * Monitor a project location and detect degradation anomalies
   */
  async monitorLocation(
    projectId: string,
    geoLocation: string,
    baselineNDVI: number,
  ): Promise<AnomalyReport> {
    console.log(
      `[SentinelAgent:${this.name}] Scanning satellite imagery for project: ${projectId} (${geoLocation})`,
    );

    const satelliteData = await this.sentinel2.fetchNDVI(geoLocation);
    const currentNDVI = satelliteData?.ndvi ?? baselineNDVI;

    // Calculate percent change relative to baseline
    const changePercent =
      baselineNDVI > 0
        ? ((currentNDVI - baselineNDVI) / baselineNDVI) * 100
        : 0;
    const isDegradation = changePercent < -this.degradationThresholdPercent;

    let alertLevel: "NORMAL" | "WARNING" | "CRITICAL" = "NORMAL";
    if (changePercent < -25) {
      alertLevel = "CRITICAL";
    } else if (isDegradation) {
      alertLevel = "WARNING";
    }

    const report: AnomalyReport = {
      projectId,
      hasAnomaly: isDegradation,
      baselineNDVI,
      currentNDVI,
      changePercent,
      alertLevel,
      auditRecommended: isDegradation,
    };

    console.log(
      `[SentinelAgent:${this.name}] NDVI: ${currentNDVI.toFixed(3)} vs Baseline: ${baselineNDVI.toFixed(3)} (${changePercent >= 0 ? "+" : ""}${changePercent.toFixed(1)}%) -> [${alertLevel}]`,
    );

    if (report.hasAnomaly) {
      console.warn(
        `🚨 [Sentinel Alert] Potential ecological degradation detected on ${projectId}! Audit recommended.`,
      );
    }

    return report;
  }

  /**
   * Escalate an automated dispute against a rogue or negligent agent
   */
  async escalateDispute(
    projectId: string,
    rogueAgentAddress: `0x${string}`,
    slashAmount: bigint,
    reason: string,
  ): Promise<{
    slashData: `0x${string}`;
    reason: string;
    targetRegistry: `0x${string}`;
  }> {
    console.log(
      `[SentinelAgent:${this.name}] Escalating dispute on project ${projectId} against agent ${rogueAgentAddress}: "${reason}"`,
    );

    const targetRegistry = this.client.addresses.agentRegistry;
    const slashData = encodeFunctionData({
      abi: EcoAgentRegistryABI,
      functionName: "slash",
      args: [rogueAgentAddress, slashAmount],
    });

    console.log(
      `[SentinelAgent:${this.name}] Encoded emergency slash payload for Human Override Council: ${slashData}`,
    );

    return {
      slashData,
      reason,
      targetRegistry,
    };
  }
}

import { TelemetryServer } from "../telemetry";

// CLI / Background Daemon runner
if (import.meta.url === `file://${process.argv[1]}`) {
  const sentinel = new SentinelAgent({
    agentName: "Amazon-Sentinel-Watchdog",
    privateKey:
      (process.env.SENTINEL_PRIVATE_KEY as `0x${string}`) ||
      "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80",
    chainId: process.env.CHAIN_ID
      ? parseInt(process.env.CHAIN_ID)
      : CHAIN_IDS.LOCALHOST,
  });

  const port = process.env.PORT ? parseInt(process.env.PORT) : 9103;
  const telemetry = new TelemetryServer("sentinel-bot", port);
  const pollIntervalMs = process.env.POLL_INTERVAL_MS
    ? parseInt(process.env.POLL_INTERVAL_MS)
    : 45_000;
  const runOnce = process.env.RUN_ONCE === "true";

  console.log(
    `[Sentinel] Initializing autonomous bot: ${sentinel.name} (${sentinel.accountAddress})`,
  );

  async function start() {
    await telemetry.start();

    async function executeCycle() {
      try {
        console.log(
          `\n[Sentinel] Starting canopy monitoring scan at ${new Date().toISOString()}`,
        );
        const report = await sentinel.monitorLocation(
          "ECO-PROJ-AMAZON-01",
          "-3.4653,-62.2159",
          0.72,
        );
        telemetry.recordCycle(true);
        if (report.hasAnomaly) {
          telemetry.incrementCounter("anomalies_detected_total");
        }
        console.log(
          `[Sentinel] Scan finished. Status: [${report.alertLevel}] (NDVI: ${report.currentNDVI.toFixed(3)})`,
        );
      } catch (err) {
        telemetry.recordCycle(false);
        console.error("[Sentinel] Error during scan cycle:", err);
      }
    }

    await executeCycle();

    if (!runOnce) {
      console.log(
        `[Sentinel] Daemon mode active. Polling canopy telemetry every ${pollIntervalMs / 1000}s...`,
      );
      setInterval(executeCycle, pollIntervalMs);
    }
  }

  start().catch(console.error);
}

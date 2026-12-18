import { describe, it, expect } from "vitest";
import { CuratorAgent } from "../src/curator";
import { SentinelAgent } from "../src/sentinel";
import { VerifierAgent } from "../src/verifier";

const TEST_PRIVATE_KEY =
  "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80";

describe("Reference AI Agents Suite", () => {
  describe("CuratorAgent Quality Gates", () => {
    const curator = new CuratorAgent({
      agentName: "TestCurator",
      privateKey: TEST_PRIVATE_KEY,
    });

    it("approves proposals meeting all 4 quality gates", () => {
      const evaluation = curator.evaluateProposal({
        name: "Amazon Agroforestry Buffer",
        geoLocation: "-3.4653,-62.2159",
        requestedAmount: 150_000n * 10n ** 18n,
        registryStandard: "Verra VCS",
        baselineNDVI: 0.55,
      });

      expect(evaluation.score).toBe(100);
      expect(evaluation.passed).toBe(true);
      expect(evaluation.recommendation).toBe("APPROVE");
      expect(evaluation.checks.additionality).toBe(true);
      expect(evaluation.checks.measurability).toBe(true);
      expect(evaluation.checks.baselineIntegrity).toBe(true);
      expect(evaluation.checks.registryAlignment).toBe(true);
    });

    it("rejects or requests evidence for proposals failing additionality or standard alignment", () => {
      const evaluation = curator.evaluateProposal({
        name: "Unverified Reforestation",
        geoLocation: "0,0",
        requestedAmount: 10_000_000n * 10n ** 18n, // Exceeds 5M cap
        registryStandard: "Unrecognized Registry",
        baselineNDVI: 0.05, // Below 0.1
      });

      expect(evaluation.score).toBeLessThan(75);
      expect(evaluation.passed).toBe(false);
      expect(evaluation.recommendation).not.toBe("APPROVE");
    });
  });

  describe("SentinelAgent Anomaly Detection", () => {
    const sentinel = new SentinelAgent({
      agentName: "TestSentinel",
      privateKey: TEST_PRIVATE_KEY,
      degradationThresholdPercent: 15,
    });

    it("flags critical anomalies when NDVI suffers severe drop", async () => {
      // Mock severe drop by testing with an unrealistically high baseline
      const report = await sentinel.monitorLocation(
        "PROJ-DEGRADED",
        "-3.4653,-62.2159",
        0.98, // Very high baseline compared to mock NDVI ~0.65-0.75
      );

      expect(report.changePercent).toBeLessThan(-15);
      expect(report.hasAnomaly).toBe(true);
      expect(report.auditRecommended).toBe(true);
      expect(["WARNING", "CRITICAL"]).toContain(report.alertLevel);
    });

    it("encodes emergency slash payload for automated dispute escalation", async () => {
      const rogue = "0x70997970C51812dc3A010C7d01b50e0d17dc79C8";
      const dispute = await sentinel.escalateDispute(
        "PROJ-01",
        rogue,
        1000n * 10n ** 18n,
        "Confirmed deforestation and false attestation",
      );

      expect(dispute.slashData).toMatch(/^0x[a-f0-9]+$/);
      expect(dispute.reason).toBe(
        "Confirmed deforestation and false attestation",
      );
      expect(dispute.targetRegistry).toBeDefined();
    });
  });

  describe("VerifierAgent Initialization", () => {
    it("initializes client and oracle service with valid wallet address", () => {
      const verifier = new VerifierAgent({
        agentName: "TestVerifier",
        privateKey: TEST_PRIVATE_KEY,
      });

      expect(verifier.name).toBe("TestVerifier");
      expect(verifier.accountAddress).toBe(
        "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266",
      );
      expect(verifier.client).toBeDefined();
      expect(verifier.oracle).toBeDefined();
    });
  });
});

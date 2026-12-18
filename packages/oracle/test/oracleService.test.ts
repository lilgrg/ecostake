import { describe, it, expect } from "vitest";
import { MRVOracleService } from "../src/index";

describe("MRVOracleService", () => {
  it("runs full verification pipeline and generates report", async () => {
    const service = new MRVOracleService();
    const report = await service.verifyProject(
      "proj-amazon-01",
      "8828308281fffff",
    );

    expect(report.projectId).toBe("proj-amazon-01");
    expect(report.geoLocation).toBe("8828308281fffff");
    expect(report.validationResult).toBeDefined();
    expect(report.validationResult.confidenceScore).toBeGreaterThan(0);
    expect(report.attestation).toBeDefined();
    expect(report.attestation?.impactCategory).toBe("reforestation");
  });
});

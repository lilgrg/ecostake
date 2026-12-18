import { describe, it, expect } from "vitest";
import { CrossValidator } from "../src/pipeline/crossValidator";

describe("CrossValidator", () => {
  const validator = new CrossValidator();

  it("validates when all 3 available layers agree (>= 3 threshold)", () => {
    const result = validator.validate({
      satellite: {
        ndvi: 0.75,
        canopyCoverage: 8000,
        landUseChange: "vegetation_increase",
        timestamp: new Date(),
        tileId: "tile-1",
      },
      iot: [
        {
          sensorId: "s-1",
          type: "soil_moisture",
          value: 45,
          unit: "percent",
          timestamp: new Date(),
          signature: "0xsig",
        },
      ],
      human: [
        {
          attestorAddress: "0x123",
          projectId: "p-1",
          evidenceType: "photo",
          evidenceURI: "ipfs://photo1",
          geoLocation: "geo1",
          timestamp: new Date(),
          notes: "Good progress",
        },
      ],
    });

    expect(result.isValid).toBe(true);
    expect(result.layersAgreeing).toBe(3);
    expect(result.confidenceScore).toBe(100); // 3 of 3 available layers = 100%
  });

  it("rejects when satellite indicates deforestation", () => {
    const result = validator.validate({
      satellite: {
        ndvi: 0.1,
        canopyCoverage: 100,
        landUseChange: "deforestation",
        timestamp: new Date(),
        tileId: "tile-2",
      },
      iot: [],
      human: [],
    });

    expect(result.isValid).toBe(false);
    expect(result.details.satelliteValid).toBe(false);
  });
});

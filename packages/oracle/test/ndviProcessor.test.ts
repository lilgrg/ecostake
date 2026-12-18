import { describe, it, expect } from "vitest";
import { NDVIProcessor } from "../src/pipeline/ndviProcessor";

describe("NDVIProcessor", () => {
  const processor = new NDVIProcessor();

  it("calculates dense vegetation NDVI correctly", () => {
    // NIR = 0.8, Red = 0.2 -> NDVI = (0.8 - 0.2) / (0.8 + 0.2) = 0.6
    const result = processor.calculate(0.8, 0.2);
    expect(result.ndvi).toBe(0.6);
    expect(result.classification).toBe("dense");
  });

  it("classifies barren land when NDVI is low", () => {
    // NIR = 0.1, Red = 0.1 -> NDVI = 0.0
    const result = processor.calculate(0.1, 0.1);
    expect(result.ndvi).toBe(0.0);
    expect(result.classification).toBe("barren");
  });

  it("handles zero sum edge case safely", () => {
    const result = processor.calculate(0, 0);
    expect(result.ndvi).toBe(0);
    expect(result.classification).toBe("barren");
  });
});

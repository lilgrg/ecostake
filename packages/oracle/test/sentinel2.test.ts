import { describe, it, expect } from "vitest";
import { Sentinel2Adapter } from "../src/adapters/sentinel2";

describe("Sentinel2Adapter (Copernicus / Sentinel Hub)", () => {
  const adapter = new Sentinel2Adapter();

  it("parses coordinates to a valid EPSG:4326 bounding box", () => {
    const bbox = adapter.parseCoordinatesToBoundingBox(
      "-3.4653,-62.2159",
      0.05,
    );

    expect(bbox.minLat).toBeCloseTo(-3.5153, 4);
    expect(bbox.maxLat).toBeCloseTo(-3.4153, 4);
    expect(bbox.minLon).toBeCloseTo(-62.2659, 4);
    expect(bbox.maxLon).toBeCloseTo(-62.1659, 4);
    expect(bbox.minLat).toBeLessThan(bbox.maxLat);
    expect(bbox.minLon).toBeLessThan(bbox.maxLon);
  });

  it("generates standard NDVI Evalscript with B04 and B08 bands", () => {
    const evalscript = adapter.getNDVIEvalscript();

    expect(evalscript).toContain("B04");
    expect(evalscript).toContain("B08");
    expect(evalscript).toContain(
      "(sample.B08 - sample.B04) / (sample.B08 + sample.B04)",
    );
  });

  it("fetches satellite data with graceful deterministic fallback", async () => {
    const data = await adapter.fetchNDVI("-3.4653,-62.2159");

    expect(data).toBeDefined();
    expect(data?.ndvi).toBeGreaterThanOrEqual(0.6);
    expect(data?.ndvi).toBeLessThanOrEqual(0.95);
    expect(data?.canopyCoverage).toBeGreaterThan(0);
    expect(data?.tileId).toContain("sentinel2");
  });
});

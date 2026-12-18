import { describe, it, expect } from "vitest";
import { IoTAdapter } from "../src/adapters/iot";

describe("IoTAdapter (OpenSenseMap Ground Truth)", () => {
  const adapter = new IoTAdapter();

  it("generates 256-bit cryptographic tamper-resistant signatures", () => {
    const sig = adapter.generateReadingSignature(
      "sensor-test-01",
      42.5,
      "2026-09-03T12:00:00Z",
    );

    expect(sig).toMatch(/^0x[a-f0-9]{64}$/);
  });

  it("produces identical signatures for identical inputs (deterministic)", () => {
    const sig1 = adapter.generateReadingSignature(
      "sensor-test-01",
      42.5,
      "2026-09-03T12:00:00Z",
    );
    const sig2 = adapter.generateReadingSignature(
      "sensor-test-01",
      42.5,
      "2026-09-03T12:00:00Z",
    );

    expect(sig1).toBe(sig2);
  });

  it("fetches sensor telemetry with valid types and hardware signatures", async () => {
    const readings = await adapter.fetchSensorData(
      "proj-amazon-01",
      "-3.4653,-62.2159",
    );

    expect(readings.length).toBeGreaterThan(0);
    for (const r of readings) {
      expect([
        "soil_moisture",
        "air_quality",
        "water_quality",
        "biodiversity_acoustics",
      ]).toContain(r.type);
      expect(typeof r.value).toBe("number");
      expect(r.signature).toMatch(/^0x[a-f0-9]{64}$/);
      expect(r.timestamp).toBeInstanceOf(Date);
    }
  }, 10000);
});

import { describe, it, expect, afterAll, beforeAll } from "vitest";
import { TelemetryServer } from "../src/telemetry";

describe("TelemetryServer (Prometheus & Health Probe)", () => {
  const TEST_PORT = 9898;
  const telemetry = new TelemetryServer("test-agent", TEST_PORT);

  beforeAll(async () => {
    await telemetry.start();
  });

  afterAll(async () => {
    await telemetry.stop();
  });

  it("serves healthz probe in JSON format", async () => {
    const res = await fetch(`http://localhost:${TEST_PORT}/healthz`);
    expect(res.status).toBe(200);

    const json = (await res.json()) as {
      status: string;
      service: string;
      uptimeSeconds: number;
    };
    expect(json.status).toBe("healthy");
    expect(json.service).toBe("test-agent");
    expect(typeof json.uptimeSeconds).toBe("number");
  });

  it("records metrics and exposes valid Prometheus text format", async () => {
    telemetry.recordCycle(true);
    telemetry.recordCycle(false);
    telemetry.incrementCounter("custom_events_total", 5);

    const res = await fetch(`http://localhost:${TEST_PORT}/metrics`);
    expect(res.status).toBe(200);

    const text = await res.text();
    expect(text).toContain(
      'ecostake_service_uptime_seconds{service="test-agent"}',
    );
    expect(text).toContain(
      'ecostake_agent_cycles_total{service="test-agent"} 2',
    );
    expect(text).toContain(
      'ecostake_agent_success_total{service="test-agent"} 1',
    );
    expect(text).toContain(
      'ecostake_agent_errors_total{service="test-agent"} 1',
    );
    expect(text).toContain(
      'ecostake_custom_events_total{service="test-agent"} 5',
    );
  });
});

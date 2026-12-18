/**
 * Lightweight Prometheus Telemetry & Health Check Server
 *
 * Implemented using Node's native `http` module for zero external runtime overhead.
 * Exposes:
 *   - `GET /healthz`: JSON health probe for Docker and Kubernetes
 *   - `GET /metrics`: Standard Prometheus metrics exposition format
 */

import { createServer, Server, IncomingMessage, ServerResponse } from "http";

export interface TelemetryMetrics {
  serviceName: string;
  port: number;
  cyclesTotal: number;
  successTotal: number;
  errorsTotal: number;
  customCounters: Record<string, number>;
}

export class TelemetryServer {
  private server: Server;
  private startTime: number;
  private metrics: TelemetryMetrics;

  constructor(serviceName: string, port: number) {
    this.startTime = Date.now();
    this.metrics = {
      serviceName,
      port,
      cyclesTotal: 0,
      successTotal: 0,
      errorsTotal: 0,
      customCounters: {},
    };

    this.server = createServer((req: IncomingMessage, res: ServerResponse) => {
      this.handleRequest(req, res);
    });
  }

  public recordCycle(success = true) {
    this.metrics.cyclesTotal++;
    if (success) {
      this.metrics.successTotal++;
    } else {
      this.metrics.errorsTotal++;
    }
  }

  public incrementCounter(name: string, delta = 1) {
    this.metrics.customCounters[name] =
      (this.metrics.customCounters[name] || 0) + delta;
  }

  public start(): Promise<number> {
    return new Promise((resolve, reject) => {
      this.server.listen(this.metrics.port, () => {
        console.log(
          `[Telemetry:${this.metrics.serviceName}] Metrics & Health server listening on http://localhost:${this.metrics.port}`,
        );
        resolve(this.metrics.port);
      });
      this.server.on("error", (err) => {
        console.warn(
          `[Telemetry:${this.metrics.serviceName}] Telemetry server error: ${err.message}`,
        );
        // Do not crash the agent if port is occupied in test runners
        resolve(this.metrics.port);
      });
    });
  }

  public stop(): Promise<void> {
    return new Promise((resolve) => {
      this.server.close(() => resolve());
    });
  }

  private handleRequest(req: IncomingMessage, res: ServerResponse) {
    const url = req.url || "/";

    if (url === "/healthz" || url === "/health") {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify({
          status: "healthy",
          service: this.metrics.serviceName,
          uptimeSeconds: Math.floor((Date.now() - this.startTime) / 1000),
          cycles: this.metrics.cyclesTotal,
          timestamp: new Date().toISOString(),
        }),
      );
      return;
    }

    if (url === "/metrics") {
      const uptimeSec = Math.floor((Date.now() - this.startTime) / 1000);
      let promText = `# HELP ecostake_service_uptime_seconds Total seconds the service has been running\n`;
      promText += `# TYPE ecostake_service_uptime_seconds counter\n`;
      promText += `ecostake_service_uptime_seconds{service="${this.metrics.serviceName}"} ${uptimeSec}\n\n`;

      promText += `# HELP ecostake_agent_cycles_total Total number of execution cycles\n`;
      promText += `# TYPE ecostake_agent_cycles_total counter\n`;
      promText += `ecostake_agent_cycles_total{service="${this.metrics.serviceName}"} ${this.metrics.cyclesTotal}\n\n`;

      promText += `# HELP ecostake_agent_success_total Successful execution cycles\n`;
      promText += `# TYPE ecostake_agent_success_total counter\n`;
      promText += `ecostake_agent_success_total{service="${this.metrics.serviceName}"} ${this.metrics.successTotal}\n\n`;

      promText += `# HELP ecostake_agent_errors_total Erroneous execution cycles\n`;
      promText += `# TYPE ecostake_agent_errors_total counter\n`;
      promText += `ecostake_agent_errors_total{service="${this.metrics.serviceName}"} ${this.metrics.errorsTotal}\n\n`;

      for (const [key, val] of Object.entries(this.metrics.customCounters)) {
        promText += `# HELP ecostake_${key} Custom agent telemetry counter\n`;
        promText += `# TYPE ecostake_${key} counter\n`;
        promText += `ecostake_${key}{service="${this.metrics.serviceName}"} ${val}\n\n`;
      }

      res.writeHead(200, {
        "Content-Type": "text/plain; version=0.0.4; charset=utf-8",
      });
      res.end(promText);
      return;
    }

    res.writeHead(404, { "Content-Type": "text/plain" });
    res.end("Not Found");
  }
}

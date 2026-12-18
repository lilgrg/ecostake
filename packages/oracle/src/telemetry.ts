/**
 * Lightweight Prometheus Telemetry & Health Check Server for MRV Oracle Daemon
 */

import { createServer, Server, IncomingMessage, ServerResponse } from "http";

export class OracleTelemetryServer {
  private server: Server;
  private startTime: number;
  private cyclesTotal = 0;
  private successTotal = 0;
  private errorsTotal = 0;
  private attestationsTotal = 0;
  private serviceName: string;
  private port: number;

  constructor(serviceName = "oracle-daemon", port = 9100) {
    this.serviceName = serviceName;
    this.port = port;
    this.startTime = Date.now();

    this.server = createServer((req: IncomingMessage, res: ServerResponse) => {
      this.handleRequest(req, res);
    });
  }

  public recordCycle(success = true, attested = false) {
    this.cyclesTotal++;
    if (success) this.successTotal++;
    else this.errorsTotal++;
    if (attested) this.attestationsTotal++;
  }

  public start(): Promise<number> {
    return new Promise((resolve) => {
      this.server.listen(this.port, () => {
        console.log(
          `[Telemetry:${this.serviceName}] Listening on http://localhost:${this.port}`,
        );
        resolve(this.port);
      });
      this.server.on("error", (err) => {
        console.warn(
          `[Telemetry:${this.serviceName}] Port busy or error: ${err.message}`,
        );
        resolve(this.port);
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
          service: this.serviceName,
          uptimeSeconds: Math.floor((Date.now() - this.startTime) / 1000),
          cycles: this.cyclesTotal,
          attestations: this.attestationsTotal,
          timestamp: new Date().toISOString(),
        }),
      );
      return;
    }

    if (url === "/metrics") {
      const uptimeSec = Math.floor((Date.now() - this.startTime) / 1000);
      let prom = `# HELP ecostake_service_uptime_seconds Total uptime in seconds\n`;
      prom += `# TYPE ecostake_service_uptime_seconds counter\n`;
      prom += `ecostake_service_uptime_seconds{service="${this.serviceName}"} ${uptimeSec}\n\n`;

      prom += `# HELP ecostake_oracle_cycles_total Total oracle verification cycles\n`;
      prom += `# TYPE ecostake_oracle_cycles_total counter\n`;
      prom += `ecostake_oracle_cycles_total{service="${this.serviceName}"} ${this.cyclesTotal}\n\n`;

      prom += `# HELP ecostake_oracle_success_total Successful verification cycles\n`;
      prom += `# TYPE ecostake_oracle_success_total counter\n`;
      prom += `ecostake_oracle_success_total{service="${this.serviceName}"} ${this.successTotal}\n\n`;

      prom += `# HELP ecostake_oracle_attestations_total On-chain attestations submitted\n`;
      prom += `# TYPE ecostake_oracle_attestations_total counter\n`;
      prom += `ecostake_oracle_attestations_total{service="${this.serviceName}"} ${this.attestationsTotal}\n\n`;

      res.writeHead(200, {
        "Content-Type": "text/plain; version=0.0.4; charset=utf-8",
      });
      res.end(prom);
      return;
    }

    res.writeHead(404, { "Content-Type": "text/plain" });
    res.end("Not Found");
  }
}

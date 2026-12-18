# Multi-Layer MRV Pipeline Specification

The EcoStake MRV (Measurement, Reporting, and Verification) system provides verifiable ground-truth ecological proof before protocol funds are disbursed. It runs an autonomous, multi-layer consensus engine that cross-validates satellite imagery, open physical IoT sensors, and human auditor evidence.

---

## 1. The 4-Layer Verification Pipeline

```
  Layer 1: Remote Sensing (Copernicus Sentinel-2 Process API)
      │
  Layer 2: Ground Truth (OpenSenseMap IoT Sensors + SHA-256 Signatures)
      │
  Layer 3: Human Attestation (Local Community & Certified Field Auditors)
      │
  Layer 4: Cross-Validation Consensus Engine (Requires ≥ 3 Layers Agreeing)
      │
  On-Chain Submission ──► EcoMRVOracle.sol (EAS Attestation)
```

---

## 2. Layer Technical Specifications

### Layer 1: Copernicus Sentinel-2 Satellite Process API ([`sentinel2.ts`](file:///Users/lilgurung/Desktop/Projects/EcoStake/packages/oracle/src/adapters/sentinel2.ts))

- **Constellation**: European Space Agency (ESA) Sentinel-2 multi-spectral satellite imagery.
- **Authentication**: OAuth2 Client Credentials flow with automatic token caching and expiry tracking against `https://services.sentinel-hub.com/oauth/token`.
- **Bounding Box Geometry**: Dynamic conversion from project coordinates (lat/lng or H3 indices) into standard EPSG:4326 bounding boxes.
- **Evalscript Pixel Computation**: Formulates custom JavaScript evalscripts targeting `sentinel-2-l2a` with cloud coverage filters ($< 20\%$):
  ```javascript
  //VERSION=3
  function setup() {
    return {
      input: ["B04", "B08", "dataMask"],
      output: { id: "default", bands: 2, sampleType: "FLOAT32" },
    };
  }

  function evaluatePixel(sample) {
    let ndvi = (sample.B08 - sample.B04) / (sample.B08 + sample.B04);
    return [ndvi, sample.dataMask];
  }
  ```
- **Fallback**: Automatically falls back to deterministic local mock telemetry when offline or when API keys are unconfigured.

### Layer 2: OpenSenseMap Ground-Truth IoT Sensors ([`iot.ts`](file:///Users/lilgurung/Desktop/Projects/EcoStake/packages/oracle/src/adapters/iot.ts))

- **Network**: Connects to the world's largest open environmental sensor network (`https://api.opensensemap.org/boxes`) within radial distance of restoration coordinates.
- **Sensor Modalities**: Ingests real physical station readings for:
  - Soil moisture
  - Ambient humidity & temperature
  - Air quality (AQI, PM10, PM2.5)
- **Hardware Cryptographic Proofs**: Generates tamper-resistant 256-bit SHA-256 signatures over sensor payloads:
  $$\text{signature} = \text{SHA256}(\text{sensorId} : \text{value} : \text{timestamp} : \text{ecostake-hardware-proof})$$

### Layer 3: Human Validator Attestations ([`human.ts`](file:///Users/lilgurung/Desktop/Projects/EcoStake/packages/oracle/src/adapters/human.ts))

- **Validators**: Local community validators and NGO field personnel.
- **Evidence**: Timestamped and geotagged field reports pinned to IPFS.

### Layer 4: Cross-Validation Consensus Engine ([`crossValidator.ts`](file:///Users/lilgurung/Desktop/Projects/EcoStake/packages/oracle/src/pipeline/crossValidator.ts))

- **Consensus Rule**: Requires agreement from at least 3 layers for an attestation to be considered valid.
- **Confidence Scoring**: Computes aggregate confidence score ($0\% \text{ to } 100\%$).
- **Anomaly Detection**: Evaluates percentage change against baseline NDVI; flags anomalies $> 15\%$ for audit and slashing escalation.

---

## 3. Autonomous MRV Oracle Daemon ([`daemon.ts`](file:///Users/lilgurung/Desktop/Projects/EcoStake/packages/oracle/src/daemon.ts))

The daemon runs continuously in the background to monitor active projects:

```bash
# Run one verification cycle (useful for CI/testing)
RUN_ONCE=true pnpm --filter @ecostake/oracle start:daemon

# Run continuous background daemon with 15s poll interval
pnpm --filter @ecostake/oracle start:daemon
```

### Telemetry & Prometheus Integration

- Exposes port `9100`:
  - **`GET /healthz`**: Process liveness probe returning JSON health status.
  - **`GET /metrics`**: Prometheus text metrics exposing:
    - `ecostake_service_uptime_seconds`
    - `ecostake_oracle_cycles_total`
    - `ecostake_oracle_success_total`
    - `ecostake_oracle_attestations_total`

---

## 4. On-Chain EAS Attestation Data Schema

Attestations are published on-chain to `EcoMRVOracle.sol` using standard EAS-compatible structures:

```solidity
struct Attestation {
    bytes32 projectId;
    string impactCategory;
    string metricName;
    uint256 metricValue;
    string metricUnit;
    uint8 confidenceScore;
    string geoLocation;
    uint256 timestamp;
    address[] verifierAgents;
    string[] evidenceURIs;
}
```

/**
 * Attestation Builder — Constructs EAS-compatible attestation data for on-chain submission
 */

export interface AttestationInput {
  projectId: string;
  geoLocation: string;
  confidenceScore: number;
  isValid: boolean;
  layersAgreeing: number;
  layersTotal: number;
  details: {
    satelliteValid: boolean;
    iotValid: boolean;
    humanValid: boolean;
  };
}

export interface BuiltAttestation {
  projectId: string;
  impactCategory: string;
  metricName: string;
  metricValue: number;
  metricUnit: string;
  confidenceScore: number;
  geoLocation: string;
  timestamp: number;
  verificationMethods: string[];
  evidenceURIs: string[];
}

export class AttestationBuilder {
  /**
   * Build an EAS-compatible attestation from validation results
   */
  build(input: AttestationInput): BuiltAttestation {
    const methods: string[] = [];
    if (input.details.satelliteValid) methods.push("sentinel2_satellite");
    if (input.details.iotValid) methods.push("iot_sensors");
    if (input.details.humanValid) methods.push("human_attestation");

    return {
      projectId: input.projectId,
      impactCategory: "reforestation", // TODO: Determine from project metadata
      metricName: "verification_score",
      metricValue: input.confidenceScore,
      metricUnit: "percent",
      confidenceScore: input.confidenceScore,
      geoLocation: input.geoLocation,
      timestamp: Math.floor(Date.now() / 1000),
      verificationMethods: methods,
      evidenceURIs: [], // TODO: Aggregate from each layer's evidence
    };
  }
}

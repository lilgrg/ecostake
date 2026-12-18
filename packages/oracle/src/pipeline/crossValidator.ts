/**
 * Cross-Validator — Aggregates all MRV layers and determines consensus
 * Requires ≥ 3 of 4 layers to agree for valid attestation
 */

import type { SatelliteData } from "../adapters/sentinel2";
import type { SensorReading } from "../adapters/iot";
import type { HumanAttestation } from "../adapters/human";

export interface ValidationInput {
  satellite: SatelliteData | null;
  iot: SensorReading[];
  human: HumanAttestation[];
}

export interface ValidationResult {
  isValid: boolean;
  confidenceScore: number; // 0–100
  layersAgreeing: number;
  layersTotal: number;
  details: {
    satelliteValid: boolean;
    iotValid: boolean;
    humanValid: boolean;
  };
}

export class CrossValidator {
  private readonly MIN_LAYERS = 3;
  private readonly NDVI_THRESHOLD = 0.3;
  private readonly MIN_HUMAN_ATTESTATIONS = 1;
  private readonly MIN_SENSOR_READINGS = 1;

  /**
   * Validate ecological data across all layers
   */
  validate(input: ValidationInput): ValidationResult {
    let layersAvailable = 0;
    let layersAgreeing = 0;

    // Layer 1: Satellite
    const satelliteValid = this.validateSatellite(input.satellite);
    if (input.satellite) {
      layersAvailable++;
      if (satelliteValid) layersAgreeing++;
    }

    // Layer 2: IoT
    const iotValid = this.validateIoT(input.iot);
    if (input.iot.length > 0) {
      layersAvailable++;
      if (iotValid) layersAgreeing++;
    }

    // Layer 3: Human
    const humanValid = this.validateHuman(input.human);
    if (input.human.length > 0) {
      layersAvailable++;
      if (humanValid) layersAgreeing++;
    }

    // Confidence score (0–100) based on proportion of available layers agreeing
    const confidenceScore =
      layersAvailable > 0
        ? Math.round((layersAgreeing / layersAvailable) * 100)
        : 0;

    return {
      isValid: layersAgreeing >= this.MIN_LAYERS,
      confidenceScore,
      layersAgreeing,
      layersTotal: layersAvailable,
      details: {
        satelliteValid,
        iotValid,
        humanValid,
      },
    };
  }

  private validateSatellite(data: SatelliteData | null): boolean {
    if (!data) return false;
    return (
      data.ndvi >= this.NDVI_THRESHOLD && data.landUseChange !== "deforestation"
    );
  }

  private validateIoT(readings: SensorReading[]): boolean {
    return readings.length >= this.MIN_SENSOR_READINGS;
  }

  private validateHuman(attestations: HumanAttestation[]): boolean {
    return attestations.length >= this.MIN_HUMAN_ATTESTATIONS;
  }
}

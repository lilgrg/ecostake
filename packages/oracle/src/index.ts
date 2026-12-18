/**
 * EcoStake MRV Oracle Service
 *
 * Multi-layer verification pipeline:
 *   Layer 1: Remote Sensing (Sentinel-2 satellite imagery)
 *   Layer 2: Ground Truth (IoT sensors)
 *   Layer 3: Human Attestation (community validators)
 *   Layer 4: Cross-Validation (consensus across layers)
 */

import { Sentinel2Adapter } from "./adapters/sentinel2";
import { IoTAdapter } from "./adapters/iot";
import { HumanAttestationAdapter } from "./adapters/human";
import {
  CrossValidator,
  type ValidationResult,
} from "./pipeline/crossValidator";
import {
  AttestationBuilder,
  type BuiltAttestation,
} from "./pipeline/attestationBuilder";
import { EcoStakeClient, type ImpactAttestation } from "@ecostake/sdk";
import type { Hash } from "viem";

export interface VerificationReport {
  projectId: string;
  geoLocation: string;
  validationResult: ValidationResult;
  attestation?: BuiltAttestation;
  txHash?: Hash;
}

export class MRVOracleService {
  public readonly sentinel2: Sentinel2Adapter;
  public readonly iot: IoTAdapter;
  public readonly human: HumanAttestationAdapter;
  public readonly crossValidator: CrossValidator;
  public readonly attestationBuilder: AttestationBuilder;

  private client?: EcoStakeClient;

  constructor(client?: EcoStakeClient) {
    this.sentinel2 = new Sentinel2Adapter();
    this.iot = new IoTAdapter();
    this.human = new HumanAttestationAdapter();
    this.crossValidator = new CrossValidator();
    this.attestationBuilder = new AttestationBuilder();
    this.client = client;
  }

  /**
   * Run the full 4-layer MRV pipeline for an ecological project
   */
  async verifyProject(
    projectId: string,
    geoLocation: string,
  ): Promise<VerificationReport> {
    console.log(
      `[MRV] Starting verification for project ${projectId} at ${geoLocation}`,
    );

    // Layer 1: Remote Sensing
    const satelliteData = await this.sentinel2.fetchNDVI(geoLocation);
    console.log(
      `[MRV] Layer 1 (Satellite): NDVI = ${satelliteData?.ndvi ?? "N/A"}`,
    );

    // Layer 2: Ground Truth
    const sensorData = await this.iot.fetchSensorData(projectId, geoLocation);
    console.log(`[MRV] Layer 2 (IoT): ${sensorData.length} sensor readings`);

    // Layer 3: Human Attestation
    const humanData = await this.human.fetchAttestations(projectId);
    console.log(`[MRV] Layer 3 (Human): ${humanData.length} attestations`);

    // Layer 4: Cross-Validation
    const validationResult = this.crossValidator.validate({
      satellite: satelliteData,
      iot: sensorData,
      human: humanData,
    });
    console.log(
      `[MRV] Layer 4 (Cross-Validation): confidence = ${validationResult.confidenceScore}%, valid = ${validationResult.isValid}`,
    );

    let attestation: BuiltAttestation | undefined;
    let txHash: Hash | undefined;

    if (validationResult.isValid) {
      attestation = this.attestationBuilder.build({
        projectId,
        geoLocation,
        ...validationResult,
      });

      if (this.client && this.client.walletClient) {
        try {
          const onchainAttestation: ImpactAttestation = {
            projectId: projectId as `0x${string}`,
            impactCategory: attestation.impactCategory,
            metricName: attestation.metricName,
            metricValue: BigInt(attestation.metricValue),
            metricUnit: attestation.metricUnit,
            confidenceScore: attestation.confidenceScore,
            geoLocation: attestation.geoLocation,
            timestamp: BigInt(attestation.timestamp),
            verifierAgents: [
              this.client.walletClient.account?.address ??
                "0x0000000000000000000000000000000000000000",
            ],
            evidenceURIs: attestation.evidenceURIs,
          };
          txHash = await this.client.mrv.submitAttestation(onchainAttestation);
          console.log(`[MRV] On-chain attestation submitted! Tx: ${txHash}`);
        } catch (err) {
          console.error(`[MRV] Failed to submit on-chain attestation:`, err);
        }
      }
    }

    return {
      projectId,
      geoLocation,
      validationResult,
      attestation,
      txHash,
    };
  }
}

export * from "./adapters/sentinel2";
export * from "./adapters/iot";
export * from "./adapters/human";
export * from "./pipeline/crossValidator";
export * from "./pipeline/attestationBuilder";
export * from "./pipeline/ndviProcessor";

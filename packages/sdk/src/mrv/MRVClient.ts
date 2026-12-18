import type { PublicClient, WalletClient, Address, Hash } from "viem";
import { EcoMRVOracleABI } from "../contracts/abis";
import type { ImpactAttestation } from "../types";

/**
 * MRVClient — Submit and query on-chain ecological impact attestations
 */
export class MRVClient {
  constructor(
    private readonly publicClient: PublicClient,
    private readonly address: Address,
    private readonly walletClient?: WalletClient,
  ) {}

  /** Get query fee for fetching attestations */
  async queryFee(): Promise<bigint> {
    return this.publicClient.readContract({
      address: this.address,
      abi: EcoMRVOracleABI,
      functionName: "queryFee",
    });
  }

  /** Check if address is an authorized verifier */
  async isAuthorizedVerifier(verifier: Address): Promise<boolean> {
    return this.publicClient.readContract({
      address: this.address,
      abi: EcoMRVOracleABI,
      functionName: "authorizedVerifiers",
      args: [verifier],
    });
  }

  /** Get attestation by ID */
  async getAttestation(
    attestationId: `0x${string}`,
  ): Promise<ImpactAttestation> {
    const data = await this.publicClient.readContract({
      address: this.address,
      abi: EcoMRVOracleABI,
      functionName: "getAttestation",
      args: [attestationId],
    });

    return {
      projectId: data.projectId,
      impactCategory: data.impactCategory,
      metricName: data.metricName,
      metricValue: data.metricValue,
      metricUnit: data.metricUnit,
      confidenceScore: data.confidenceScore,
      geoLocation: data.geoLocation,
      timestamp: data.timestamp,
      verifierAgents: data.verifierAgents as `0x${string}`[],
      evidenceURIs: data.evidenceURIs as string[],
    };
  }

  /** Get all attestation IDs for a project */
  async getProjectAttestations(
    projectId: `0x${string}`,
  ): Promise<`0x${string}`[]> {
    const list = await this.publicClient.readContract({
      address: this.address,
      abi: EcoMRVOracleABI,
      functionName: "getProjectAttestations",
      args: [projectId],
    });
    return list as `0x${string}`[];
  }

  /** Submit a verified attestation (authorized verifier agents only) */
  async submitAttestation(attestation: ImpactAttestation): Promise<Hash> {
    if (!this.walletClient || !this.walletClient.account) {
      throw new Error(
        "WalletClient with account required for write operations",
      );
    }
    return this.walletClient.writeContract({
      address: this.address,
      abi: EcoMRVOracleABI,
      functionName: "submitAttestation",
      args: [
        {
          projectId: attestation.projectId,
          impactCategory: attestation.impactCategory,
          metricName: attestation.metricName,
          metricValue: attestation.metricValue,
          metricUnit: attestation.metricUnit,
          confidenceScore: attestation.confidenceScore,
          geoLocation: attestation.geoLocation,
          timestamp: attestation.timestamp,
          verifierAgents: attestation.verifierAgents,
          evidenceURIs: attestation.evidenceURIs,
        },
      ],
      account: this.walletClient.account,
      chain: this.walletClient.chain,
    });
  }

  /** Pay query fee in ECO (requires walletClient) */
  async payForQuery(): Promise<Hash> {
    if (!this.walletClient || !this.walletClient.account) {
      throw new Error(
        "WalletClient with account required for write operations",
      );
    }
    return this.walletClient.writeContract({
      address: this.address,
      abi: EcoMRVOracleABI,
      functionName: "payForQuery",
      account: this.walletClient.account,
      chain: this.walletClient.chain,
    });
  }
}

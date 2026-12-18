/**
 * Shared TypeScript types for the EcoStake SDK
 */

/** Agent autonomy levels */
export enum AgentLevel {
  Observer = 0,
  Worker = 1,
  Delegate = 2,
  Steward = 3,
}

/** Agent data as returned from the registry */
export interface Agent {
  wallet: `0x${string}`;
  operator: `0x${string}`;
  level: AgentLevel;
  stakedAmount: bigint;
  reputation: bigint;
  registeredAt: bigint;
  active: boolean;
  metadataURI: string;
}

/** Ecological project lifecycle */
export enum ProjectStatus {
  Proposed = 0,
  UnderReview = 1,
  Approved = 2,
  Funded = 3,
  Active = 4,
  Completed = 5,
  Failed = 6,
  Rejected = 7,
}

/** Project data */
export interface Project {
  id: bigint;
  proposer: `0x${string}`;
  metadataURI: string;
  status: ProjectStatus;
  requestedAmount: bigint;
  fundedAmount: bigint;
  createdAt: bigint;
}

/** Treasury funding proposal */
export interface FundingProposal {
  id: bigint;
  proposer: `0x${string}`;
  recipient: `0x${string}`;
  amount: bigint;
  metadataURI: string;
  status: ProposalStatus;
  createdAt: bigint;
  fundedAt: bigint;
}

export enum ProposalStatus {
  Pending = 0,
  Approved = 1,
  Rejected = 2,
  Funded = 3,
  Completed = 4,
  Failed = 5,
}

/** MRV Impact Attestation */
export interface ImpactAttestation {
  projectId: `0x${string}`;
  impactCategory: string;
  metricName: string;
  metricValue: bigint;
  metricUnit: string;
  confidenceScore: number;
  geoLocation: string;
  timestamp: bigint;
  verifierAgents: `0x${string}`[];
  evidenceURIs: string[];
}

/** Fee tier configuration */
export interface FeeTier {
  minDailyTxCount: bigint;
  maxDailyTxCount: bigint;
  feeRateBps: number;
}

/** Token supply info */
export interface SupplyInfo {
  totalSupply: bigint;
  totalBurned: bigint;
  burnFloor: bigint;
  isBurnActive: boolean;
  circulatingSupply: bigint;
}

/** Dynamic fee info */
export interface FeeInfo {
  currentRateBps: number;
  burnPortionBps: number;
  treasuryPortionBps: number;
  dailyTxCount: bigint;
}

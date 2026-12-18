/**
 * @ecostake/sdk — EcoStake Protocol TypeScript SDK
 *
 * Main entry point. Re-exports all modules for convenient access.
 */

export { EcoStakeClient, type EcoStakeClientConfig } from "./client";
export { EcoTokenModule } from "./token/EcoToken";
export { BurnControllerModule } from "./token/BurnController";
export { AgentWallet, type AgentWalletConfig } from "./agents/AgentWallet";
export { SessionKey, type SessionKeyPermissions } from "./agents/SessionKey";
export { AgentRegistryModule } from "./agents/AgentRegistry";
export {
  GovernorModule,
  VoteSupport,
  ProposalState,
} from "./governance/Governor";
export { TreasuryModule } from "./treasury/Treasury";
export { MRVClient } from "./mrv/MRVClient";
export {
  DataMarketplace,
  type EnvironmentalDataset,
} from "./mrv/DataMarketplace";
export * from "./contracts/abis";
export type * from "./types";
export {
  ADDRESSES,
  CHAIN_CONFIG,
  CHAIN_IDS,
  TOKEN,
  FEE_TIERS,
  AGENT_LEVELS,
} from "./utils/constants";
export {
  formatECO,
  parseECO,
  calculateFee,
  bpsToPercent,
} from "./utils/helpers";
export {
  buildPaymasterAndData,
  ENTRY_POINT_ADDRESSES,
  type UserOperationData,
} from "./utils/userOp";

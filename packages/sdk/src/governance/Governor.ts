import type { PublicClient, WalletClient, Address, Hash } from "viem";
import { EcoGovernorABI } from "../contracts/abis";

export enum VoteSupport {
  Against = 0,
  For = 1,
  Abstain = 2,
}

export enum ProposalState {
  Pending = 0,
  Active = 1,
  Canceled = 2,
  Defeated = 3,
  Succeeded = 4,
  Queued = 5,
  Expired = 6,
  Executed = 7,
}

/**
 * Governor module — Proposal creation, voting, delegation, and state inspection
 */
export class GovernorModule {
  constructor(
    private readonly publicClient: PublicClient,
    private readonly address: Address,
    private readonly walletClient?: WalletClient,
  ) {}

  /** Proposal threshold in ECO */
  async proposalThreshold(): Promise<bigint> {
    return this.publicClient.readContract({
      address: this.address,
      abi: EcoGovernorABI,
      functionName: "proposalThreshold",
    });
  }

  /** Voting delay in clock units */
  async votingDelay(): Promise<bigint> {
    return this.publicClient.readContract({
      address: this.address,
      abi: EcoGovernorABI,
      functionName: "votingDelay",
    });
  }

  /** Voting period in clock units */
  async votingPeriod(): Promise<bigint> {
    return this.publicClient.readContract({
      address: this.address,
      abi: EcoGovernorABI,
      functionName: "votingPeriod",
    });
  }

  /** Quorum needed for timepoint */
  async quorum(timepoint: bigint): Promise<bigint> {
    return this.publicClient.readContract({
      address: this.address,
      abi: EcoGovernorABI,
      functionName: "quorum",
      args: [timepoint],
    });
  }

  /** Get state of proposal */
  async state(proposalId: bigint): Promise<ProposalState> {
    const s = await this.publicClient.readContract({
      address: this.address,
      abi: EcoGovernorABI,
      functionName: "state",
      args: [proposalId],
    });
    return s as ProposalState;
  }

  /** Get voting power of account at timepoint (enforces 5% agent cap) */
  async getVotes(account: Address, timepoint: bigint): Promise<bigint> {
    return this.publicClient.readContract({
      address: this.address,
      abi: EcoGovernorABI,
      functionName: "getVotes",
      args: [account, timepoint],
    });
  }

  /** Create governance proposal (requires walletClient) */
  async propose(
    targets: Address[],
    values: bigint[],
    calldatas: `0x${string}`[],
    description: string,
  ): Promise<Hash> {
    if (!this.walletClient || !this.walletClient.account) {
      throw new Error(
        "WalletClient with account required for write operations",
      );
    }
    return this.walletClient.writeContract({
      address: this.address,
      abi: EcoGovernorABI,
      functionName: "propose",
      args: [targets, values, calldatas, description],
      account: this.walletClient.account,
      chain: this.walletClient.chain,
    });
  }

  /** Cast vote on proposal (requires walletClient) */
  async castVote(proposalId: bigint, support: VoteSupport): Promise<Hash> {
    if (!this.walletClient || !this.walletClient.account) {
      throw new Error(
        "WalletClient with account required for write operations",
      );
    }
    return this.walletClient.writeContract({
      address: this.address,
      abi: EcoGovernorABI,
      functionName: "castVote",
      args: [proposalId, support],
      account: this.walletClient.account,
      chain: this.walletClient.chain,
    });
  }

  /** Cast vote with reason (requires walletClient) */
  async castVoteWithReason(
    proposalId: bigint,
    support: VoteSupport,
    reason: string,
  ): Promise<Hash> {
    if (!this.walletClient || !this.walletClient.account) {
      throw new Error(
        "WalletClient with account required for write operations",
      );
    }
    return this.walletClient.writeContract({
      address: this.address,
      abi: EcoGovernorABI,
      functionName: "castVoteWithReason",
      args: [proposalId, support, reason],
      account: this.walletClient.account,
      chain: this.walletClient.chain,
    });
  }
}

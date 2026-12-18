import type { PublicClient, WalletClient, Address, Hash } from "viem";
import { EcoTreasuryABI, EcoTreasuryPolicyABI } from "../contracts/abis";
import { type FundingProposal, ProposalStatus } from "../types";

/**
 * Treasury module — Ecological treasury tracking, proposal creation, and policy limits
 */
export class TreasuryModule {
  constructor(
    private readonly publicClient: PublicClient,
    private readonly address: Address,
    private readonly policyAddress?: Address,
    private readonly walletClient?: WalletClient,
  ) {}

  /** Get total ECO balance in the treasury */
  async balance(): Promise<bigint> {
    return this.publicClient.readContract({
      address: this.address,
      abi: EcoTreasuryABI,
      functionName: "balance",
    });
  }

  /** Get total ECO received historically */
  async totalReceived(): Promise<bigint> {
    return this.publicClient.readContract({
      address: this.address,
      abi: EcoTreasuryABI,
      functionName: "totalReceived",
    });
  }

  /** Get total ECO disbursed historically */
  async totalDisbursed(): Promise<bigint> {
    return this.publicClient.readContract({
      address: this.address,
      abi: EcoTreasuryABI,
      functionName: "totalDisbursed",
    });
  }

  /** Get proposal by ID */
  async getProposal(proposalId: bigint): Promise<FundingProposal> {
    const data = await this.publicClient.readContract({
      address: this.address,
      abi: EcoTreasuryABI,
      functionName: "getProposal",
      args: [proposalId],
    });

    return {
      id: data.id,
      proposer: data.proposer,
      recipient: data.recipient,
      amount: data.amount,
      metadataURI: data.metadataURI,
      status: data.status as ProposalStatus,
      createdAt: data.createdAt,
      fundedAt: data.fundedAt,
    };
  }

  /** Check current quarter disbursed amount if policy address is configured */
  async getCurrentQuarterDisbursed(): Promise<bigint> {
    if (!this.policyAddress) {
      return 0n;
    }
    return this.publicClient.readContract({
      address: this.policyAddress,
      abi: EcoTreasuryPolicyABI,
      functionName: "currentQuarterDisbursed",
    });
  }

  /** Check if a proposed disbursement is within quarterly and project caps */
  async checkDisbursement(amount: bigint): Promise<boolean> {
    if (!this.policyAddress) {
      return true;
    }
    const currentBalance = await this.balance();
    return this.publicClient.readContract({
      address: this.policyAddress,
      abi: EcoTreasuryPolicyABI,
      functionName: "checkDisbursement",
      args: [amount, currentBalance],
    });
  }

  /** Create funding proposal (owner/governance only) */
  async createProposal(
    recipient: Address,
    amount: bigint,
    metadataURI: string,
  ): Promise<Hash> {
    if (!this.walletClient || !this.walletClient.account) {
      throw new Error(
        "WalletClient with account required for write operations",
      );
    }
    return this.walletClient.writeContract({
      address: this.address,
      abi: EcoTreasuryABI,
      functionName: "createProposal",
      args: [recipient, amount, metadataURI],
      account: this.walletClient.account,
      chain: this.walletClient.chain,
    });
  }

  /** Fund approved proposal (owner/governance only) */
  async fundProposal(proposalId: bigint): Promise<Hash> {
    if (!this.walletClient || !this.walletClient.account) {
      throw new Error(
        "WalletClient with account required for write operations",
      );
    }
    return this.walletClient.writeContract({
      address: this.address,
      abi: EcoTreasuryABI,
      functionName: "fundProposal",
      args: [proposalId],
      account: this.walletClient.account,
      chain: this.walletClient.chain,
    });
  }
}

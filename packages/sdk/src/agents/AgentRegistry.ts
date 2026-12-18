import type { PublicClient, WalletClient, Address, Hash } from "viem";
import { EcoAgentRegistryABI } from "../contracts/abis";
import { type Agent, AgentLevel } from "../types";

/**
 * AgentRegistry module — Agent registration, staking, reputation, and level progression
 */
export class AgentRegistryModule {
  constructor(
    private readonly publicClient: PublicClient,
    private readonly address: Address,
    private readonly walletClient?: WalletClient,
  ) {}

  /** Check if address is a registered and active agent */
  async isAgent(wallet: Address): Promise<boolean> {
    return this.publicClient.readContract({
      address: this.address,
      abi: EcoAgentRegistryABI,
      functionName: "isAgent",
      args: [wallet],
    });
  }

  /** Get agent autonomy level (0 = Observer, 1 = Worker, 2 = Delegate, 3 = Steward) */
  async getAgentLevel(wallet: Address): Promise<AgentLevel> {
    const level = await this.publicClient.readContract({
      address: this.address,
      abi: EcoAgentRegistryABI,
      functionName: "getAgentLevel",
      args: [wallet],
    });
    return level as AgentLevel;
  }

  /** Get full agent profile */
  async getAgent(wallet: Address): Promise<Agent> {
    const data = await this.publicClient.readContract({
      address: this.address,
      abi: EcoAgentRegistryABI,
      functionName: "getAgent",
      args: [wallet],
    });

    return {
      wallet: data.wallet,
      operator: data.operator,
      level: data.level as AgentLevel,
      stakedAmount: data.stakedAmount,
      reputation: data.reputation,
      registeredAt: data.registeredAt,
      active: data.active,
      metadataURI: data.metadataURI,
    };
  }

  /** Get total registered agents count */
  async totalAgents(): Promise<bigint> {
    return this.publicClient.readContract({
      address: this.address,
      abi: EcoAgentRegistryABI,
      functionName: "totalAgents",
    });
  }

  /** Get registration fee */
  async registrationFee(): Promise<bigint> {
    return this.publicClient.readContract({
      address: this.address,
      abi: EcoAgentRegistryABI,
      functionName: "registrationFee",
    });
  }

  /** Register an agent directly (requires walletClient) */
  async registerAgent(metadataURI: string): Promise<Hash> {
    if (!this.walletClient || !this.walletClient.account) {
      throw new Error(
        "WalletClient with account required for write operations",
      );
    }
    return this.walletClient.writeContract({
      address: this.address,
      abi: EcoAgentRegistryABI,
      functionName: "registerAgent",
      args: [metadataURI],
      account: this.walletClient.account,
      chain: this.walletClient.chain,
    });
  }

  /** Register an agent with an operator address (requires walletClient) */
  async registerAgentWithOperator(
    agentWallet: Address,
    metadataURI: string,
  ): Promise<Hash> {
    if (!this.walletClient || !this.walletClient.account) {
      throw new Error(
        "WalletClient with account required for write operations",
      );
    }
    return this.walletClient.writeContract({
      address: this.address,
      abi: EcoAgentRegistryABI,
      functionName: "registerAgentWithOperator",
      args: [agentWallet, metadataURI],
      account: this.walletClient.account,
      chain: this.walletClient.chain,
    });
  }

  /** Stake ECO collateral (requires walletClient) */
  async stake(amount: bigint): Promise<Hash> {
    if (!this.walletClient || !this.walletClient.account) {
      throw new Error(
        "WalletClient with account required for write operations",
      );
    }
    return this.walletClient.writeContract({
      address: this.address,
      abi: EcoAgentRegistryABI,
      functionName: "stake",
      args: [amount],
      account: this.walletClient.account,
      chain: this.walletClient.chain,
    });
  }

  /** Unstake ECO collateral (requires walletClient) */
  async unstake(amount: bigint): Promise<Hash> {
    if (!this.walletClient || !this.walletClient.account) {
      throw new Error(
        "WalletClient with account required for write operations",
      );
    }
    return this.walletClient.writeContract({
      address: this.address,
      abi: EcoAgentRegistryABI,
      functionName: "unstake",
      args: [amount],
      account: this.walletClient.account,
      chain: this.walletClient.chain,
    });
  }

  /** Request level upgrade based on stake and reputation (requires walletClient) */
  async requestLevelUp(): Promise<Hash> {
    if (!this.walletClient || !this.walletClient.account) {
      throw new Error(
        "WalletClient with account required for write operations",
      );
    }
    return this.walletClient.writeContract({
      address: this.address,
      abi: EcoAgentRegistryABI,
      functionName: "requestLevelUp",
      account: this.walletClient.account,
      chain: this.walletClient.chain,
    });
  }
}

import type { PublicClient, WalletClient, Address, Hash } from "viem";
import { EcoTokenABI } from "../contracts/abis";
import type { SupplyInfo } from "../types";

/**
 * EcoToken module — Token operations (transfer, approve, burn info, supply queries, delegation)
 */
export class EcoTokenModule {
  constructor(
    private readonly publicClient: PublicClient,
    private readonly address: Address,
    private readonly walletClient?: WalletClient,
  ) {}

  /** Get token balance of an address */
  async balanceOf(account: Address): Promise<bigint> {
    return this.publicClient.readContract({
      address: this.address,
      abi: EcoTokenABI,
      functionName: "balanceOf",
      args: [account],
    });
  }

  /** Get total token supply */
  async totalSupply(): Promise<bigint> {
    return this.publicClient.readContract({
      address: this.address,
      abi: EcoTokenABI,
      functionName: "totalSupply",
    });
  }

  /** Get total burned tokens */
  async totalBurned(): Promise<bigint> {
    return this.publicClient.readContract({
      address: this.address,
      abi: EcoTokenABI,
      functionName: "totalBurned",
    });
  }

  /** Get burn floor (200M ECO) */
  async burnFloor(): Promise<bigint> {
    return this.publicClient.readContract({
      address: this.address,
      abi: EcoTokenABI,
      functionName: "burnFloor",
    });
  }

  /** Check if burns are active */
  async isBurnActive(): Promise<boolean> {
    return this.publicClient.readContract({
      address: this.address,
      abi: EcoTokenABI,
      functionName: "isBurnActive",
    });
  }

  /** Get circulating supply */
  async circulatingSupply(): Promise<bigint> {
    return this.publicClient.readContract({
      address: this.address,
      abi: EcoTokenABI,
      functionName: "circulatingSupply",
    });
  }

  /** Get comprehensive supply info */
  async getSupplyInfo(): Promise<SupplyInfo> {
    const [
      totalSupply,
      totalBurned,
      burnFloor,
      isBurnActive,
      circulatingSupply,
    ] = await Promise.all([
      this.totalSupply(),
      this.totalBurned(),
      this.burnFloor(),
      this.isBurnActive(),
      this.circulatingSupply(),
    ]);

    return {
      totalSupply,
      totalBurned,
      burnFloor,
      isBurnActive,
      circulatingSupply,
    };
  }

  /** Get voting power of an account */
  async getVotes(account: Address): Promise<bigint> {
    return this.publicClient.readContract({
      address: this.address,
      abi: EcoTokenABI,
      functionName: "getVotes",
      args: [account],
    });
  }

  /** Transfer tokens (requires walletClient) */
  async transfer(to: Address, amount: bigint): Promise<Hash> {
    if (!this.walletClient || !this.walletClient.account) {
      throw new Error(
        "WalletClient with account required for write operations",
      );
    }
    return this.walletClient.writeContract({
      address: this.address,
      abi: EcoTokenABI,
      functionName: "transfer",
      args: [to, amount],
      account: this.walletClient.account,
      chain: this.walletClient.chain,
    });
  }

  /** Approve spender (requires walletClient) */
  async approve(spender: Address, amount: bigint): Promise<Hash> {
    if (!this.walletClient || !this.walletClient.account) {
      throw new Error(
        "WalletClient with account required for write operations",
      );
    }
    return this.walletClient.writeContract({
      address: this.address,
      abi: EcoTokenABI,
      functionName: "approve",
      args: [spender, amount],
      account: this.walletClient.account,
      chain: this.walletClient.chain,
    });
  }

  /** Delegate voting power (requires walletClient) */
  async delegate(delegatee: Address): Promise<Hash> {
    if (!this.walletClient || !this.walletClient.account) {
      throw new Error(
        "WalletClient with account required for write operations",
      );
    }
    return this.walletClient.writeContract({
      address: this.address,
      abi: EcoTokenABI,
      functionName: "delegate",
      args: [delegatee],
      account: this.walletClient.account,
      chain: this.walletClient.chain,
    });
  }
}

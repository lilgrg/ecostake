import type { PublicClient, WalletClient, Address, Hash } from "viem";
import { EcoBurnControllerABI } from "../contracts/abis";
import type { FeeInfo, FeeTier } from "../types";

/**
 * BurnController module — Dynamic fee rate queries, volume tracking, and tier configurations
 */
export class BurnControllerModule {
  constructor(
    private readonly publicClient: PublicClient,
    private readonly address: Address,
    private readonly walletClient?: WalletClient,
  ) {}

  /** Get current fee rate in basis points (e.g. 25 = 0.25%) */
  async currentFeeRateBps(): Promise<number> {
    const rate = await this.publicClient.readContract({
      address: this.address,
      abi: EcoBurnControllerABI,
      functionName: "currentFeeRateBps",
    });
    return Number(rate);
  }

  /** Get daily transaction count */
  async dailyTransactionCount(): Promise<bigint> {
    return this.publicClient.readContract({
      address: this.address,
      abi: EcoBurnControllerABI,
      functionName: "dailyTransactionCount",
    });
  }

  /** Get burn portion in basis points */
  async burnPortionBps(): Promise<number> {
    const bps = await this.publicClient.readContract({
      address: this.address,
      abi: EcoBurnControllerABI,
      functionName: "burnPortionBps",
    });
    return Number(bps);
  }

  /** Get treasury portion in basis points */
  async treasuryPortionBps(): Promise<number> {
    const bps = await this.publicClient.readContract({
      address: this.address,
      abi: EcoBurnControllerABI,
      functionName: "treasuryPortionBps",
    });
    return Number(bps);
  }

  /** Get comprehensive fee info */
  async getFeeInfo(): Promise<FeeInfo> {
    const [currentRateBps, burnPortionBps, treasuryPortionBps, dailyTxCount] =
      await Promise.all([
        this.currentFeeRateBps(),
        this.burnPortionBps(),
        this.treasuryPortionBps(),
        this.dailyTransactionCount(),
      ]);

    return {
      currentRateBps,
      burnPortionBps,
      treasuryPortionBps,
      dailyTxCount,
    };
  }

  /** Get total fee tiers count */
  async feeTierCount(): Promise<number> {
    const count = await this.publicClient.readContract({
      address: this.address,
      abi: EcoBurnControllerABI,
      functionName: "feeTierCount",
    });
    return Number(count);
  }

  /** Get fee tier at index */
  async getFeeTier(index: number): Promise<FeeTier> {
    const tier = await this.publicClient.readContract({
      address: this.address,
      abi: EcoBurnControllerABI,
      functionName: "getFeeTier",
      args: [BigInt(index)],
    });

    return {
      minDailyTxCount: tier.minDailyTxCount,
      maxDailyTxCount: tier.maxDailyTxCount,
      feeRateBps: tier.feeRateBps,
    };
  }
}

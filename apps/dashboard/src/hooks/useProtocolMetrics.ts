"use client";

import { useChainId, useReadContracts } from "wagmi";
import { formatUnits } from "viem";
import {
  ADDRESSES,
  CHAIN_IDS,
  EcoTokenABI,
  EcoTreasuryABI,
  EcoBurnControllerABI,
  EcoAgentRegistryABI,
} from "@ecostake/sdk";

export interface ProtocolMetrics {
  totalBurned: string;
  totalBurnedRaw: bigint;
  percentBurned: string;
  treasuryBalance: string;
  treasuryBalanceRaw: bigint;
  activeAgents: number;
  currentFeeBps: number;
  currentFeePercent: string;
  dailyTxCount: number;
  isLive: boolean;
  isLoading: boolean;
}

export function useProtocolMetrics(): ProtocolMetrics {
  const chainId = useChainId();

  // Get addresses for active chain or fallback to local
  const currentAddresses = ADDRESSES[chainId] ?? ADDRESSES[CHAIN_IDS.LOCALHOST];
  const hasValidAddresses =
    currentAddresses &&
    currentAddresses.ecoToken !== "0x0000000000000000000000000000000000000000";

  const { data, isLoading, isSuccess } = useReadContracts({
    contracts: hasValidAddresses
      ? [
          {
            address: currentAddresses.ecoToken,
            abi: EcoTokenABI,
            functionName: "totalBurned",
          },
          {
            address: currentAddresses.ecoToken,
            abi: EcoTokenABI,
            functionName: "totalSupply",
          },
          {
            address: currentAddresses.treasury,
            abi: EcoTreasuryABI,
            functionName: "balance",
          },
          {
            address: currentAddresses.burnController,
            abi: EcoBurnControllerABI,
            functionName: "currentFeeRateBps",
          },
          {
            address: currentAddresses.burnController,
            abi: EcoBurnControllerABI,
            functionName: "dailyTransactionCount",
          },
          {
            address: currentAddresses.agentRegistry,
            abi: EcoAgentRegistryABI,
            functionName: "totalAgents",
          },
        ]
      : [],
    query: {
      enabled: Boolean(hasValidAddresses),
      refetchInterval: 6_000,
    },
  });

  const totalBurnedBigInt =
    (data?.[0]?.result as bigint) ?? 12_450_000n * 10n ** 18n;
  const totalSupplyBigInt =
    (data?.[1]?.result as bigint) ?? 1_000_000_000n * 10n ** 18n;
  const treasuryBalanceBigInt =
    (data?.[2]?.result as bigint) ?? 4_210_000n * 10n ** 18n;
  const currentFeeBps = Number((data?.[3]?.result as number) ?? 25);
  const dailyTxCount = Number((data?.[4]?.result as bigint) ?? 42_850n);
  const activeAgents = Number((data?.[5]?.result as bigint) ?? 142n);

  const formatEco = (val: bigint) => {
    const num = Number(formatUnits(val, 18));
    return new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(
      num,
    );
  };

  const burnedFraction =
    Number(
      totalSupplyBigInt > 0n
        ? (totalBurnedBigInt * 10000n) / (totalSupplyBigInt + totalBurnedBigInt)
        : 124n,
    ) / 100;

  return {
    totalBurned: `${formatEco(totalBurnedBigInt)} ECO`,
    totalBurnedRaw: totalBurnedBigInt,
    percentBurned: `${burnedFraction.toFixed(2)}%`,
    treasuryBalance: `${formatEco(treasuryBalanceBigInt)} ECO`,
    treasuryBalanceRaw: treasuryBalanceBigInt,
    activeAgents,
    currentFeeBps,
    currentFeePercent: `${(currentFeeBps / 100).toFixed(2)}%`,
    dailyTxCount,
    isLive: isSuccess && Boolean(hasValidAddresses),
    isLoading,
  };
}

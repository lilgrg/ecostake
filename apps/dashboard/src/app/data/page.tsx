"use client";

import { useState } from "react";
import {
  useAccount,
  useChainId,
  useReadContract,
  useWriteContract,
  useWaitForTransactionReceipt,
} from "wagmi";
import {
  Database,
  ShieldCheck,
  Download,
  Search,
  CheckCircle2,
  Layers,
  Coins,
  Loader2,
  AlertCircle,
  Sparkles,
} from "lucide-react";
import {
  ADDRESSES,
  CHAIN_IDS,
  EcoMRVOracleABI,
  EcoTokenABI,
} from "@ecostake/sdk";
import { formatUnits, parseUnits } from "viem";

export default function DataMarketplacePage() {
  const { address, isConnected } = useAccount();
  const chainId = useChainId();
  const currentAddresses = ADDRESSES[chainId] ?? ADDRESSES[CHAIN_IDS.LOCALHOST];
  const [searchTerm, setSearchTerm] = useState("");
  const [purchasedId, setPurchasedId] = useState<string | null>(null);

  // Read query credits
  const { data: credits, refetch: refetchCredits } = useReadContract({
    address: currentAddresses?.mrvOracle,
    abi: EcoMRVOracleABI,
    functionName: "queryCredits",
    args: address ? [address] : undefined,
    query: { enabled: Boolean(address && currentAddresses?.mrvOracle) },
  });

  // Read query fee
  const { data: queryFeeRaw } = useReadContract({
    address: currentAddresses?.mrvOracle,
    abi: EcoMRVOracleABI,
    functionName: "queryFee",
    query: { enabled: Boolean(currentAddresses?.mrvOracle) },
  });

  // Write contract hook to buy credit
  const {
    data: buyTxHash,
    isPending: isBuying,
    error: buyError,
    writeContract: buyCreditContract,
  } = useWriteContract();
  const { isLoading: isBuyConfirming, isSuccess: isBuySuccess } =
    useWaitForTransactionReceipt({
      hash: buyTxHash,
    });

  const handleBuyCredit = () => {
    if (!currentAddresses?.mrvOracle) return;
    buyCreditContract({
      address: currentAddresses.mrvOracle,
      abi: EcoMRVOracleABI,
      functionName: "payForQuery",
    });
  };

  const queryCreditsCount = credits ? Number(credits as bigint) : 0;
  const feeFormatted = queryFeeRaw
    ? formatUnits(queryFeeRaw as bigint, 18)
    : "1";

  const datasets = [
    {
      id: "ds-amazon-ndvi-2026",
      title: "Amazon Basin High-Resolution Canopy NDVI Time-Series",
      category: "Satellite (Sentinel-2)",
      location: "Pará, Brazil (H3: 8828308281fffff)",
      price: "1 Query Credit",
      size: "1.2 GB",
      verified: true,
      confidence: 96,
      provider: "0x89c...231a (Sentinel Agent)",
    },
    {
      id: "ds-indonesia-peatland",
      title:
        "Indonesian Peatland Multi-Depth Soil Moisture & Water Table Telemetry",
      category: "IoT Ground Truth",
      location: "Riau, Sumatra",
      price: "1 Query Credit",
      size: "450 MB",
      verified: true,
      confidence: 94,
      provider: "0x7c1...04e9 (Peatland Verifier)",
    },
    {
      id: "ds-costarica-bioacoustics",
      title:
        "Costa Rica Rainforest Bioacoustic Canopy Soundscapes & Bird Density",
      category: "Bioacoustics",
      location: "Osa Peninsula, Costa Rica",
      price: "1 Query Credit",
      size: "8.4 GB",
      verified: true,
      confidence: 98,
      provider: "0x91d...f201 (Acoustic Sentinel)",
    },
  ];

  const filtered = datasets.filter(
    (d) =>
      d.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      d.location.toLowerCase().includes(searchTerm.toLowerCase()) ||
      d.category.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-white flex items-center gap-3">
            <Database className="w-7 h-7 text-emerald-400" /> MRV Ecological
            Data Marketplace
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Browse and access tamper-resistant environmental datasets and
            on-chain EAS attestations.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {/* Query Credits Pill */}
          <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 rounded-xl px-4 py-2 text-xs">
            <Coins className="w-4 h-4 text-amber-400" />
            <span className="text-slate-400">Your Credits:</span>
            <span className="font-mono font-bold text-white">
              {queryCreditsCount}
            </span>
          </div>

          <button
            onClick={handleBuyCredit}
            disabled={!isConnected || isBuying || isBuyConfirming}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-slate-950 font-bold text-xs transition-all shadow-lg shadow-emerald-500/20 disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
          >
            {isBuying || isBuyConfirming ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Purchasing...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5" />
                <span>Buy Query Credit ({feeFormatted} ECO)</span>
              </>
            )}
          </button>
        </div>
      </div>

      {buyError && (
        <div className="p-3.5 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center gap-2 text-red-400 text-xs">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span className="truncate">{buyError.message}</span>
        </div>
      )}

      {isBuySuccess && (
        <div className="p-3.5 bg-emerald-500/10 border border-emerald-500/20 rounded-xl flex items-center gap-2 text-emerald-400 text-xs">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>Query credit purchased successfully on-chain!</span>
        </div>
      )}

      {/* Search Filter Bar */}
      <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-slate-300">
        <Search className="w-4 h-4 text-slate-400" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search by H3 geo-index, region, or sensor category..."
          className="bg-transparent border-none outline-none text-slate-100 placeholder:text-slate-500 w-full"
        />
      </div>

      {/* Datasets Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filtered.map((d) => (
          <div
            key={d.id}
            className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-4 flex flex-col justify-between hover:border-slate-700 transition-all shadow-sm"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-md bg-teal-500/10 text-teal-300 border border-teal-500/20">
                  {d.category}
                </span>
                <span className="text-[11px] font-mono text-emerald-400 font-bold bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                  {d.confidence}% Confidence
                </span>
              </div>

              <h3 className="text-base font-bold text-white leading-snug">
                {d.title}
              </h3>
              <p className="text-xs text-slate-400">{d.location}</p>

              <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800 space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-400">Payload Size:</span>
                  <span className="font-mono text-slate-200">{d.size}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Cost:</span>
                  <span className="font-mono font-bold text-emerald-400">
                    {d.price}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Attesting Agent:</span>
                  <span className="font-mono text-slate-400 text-[11px] truncate max-w-[160px]">
                    {d.provider}
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-800 flex items-center justify-between text-xs">
              <div className="flex items-center gap-1.5 text-emerald-400 text-[11px]">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>On-Chain Verified</span>
              </div>
              <button
                onClick={() => setPurchasedId(d.id)}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-750 text-slate-200 font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>
                  {purchasedId === d.id ? "Access Granted" : "Access Data"}
                </span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

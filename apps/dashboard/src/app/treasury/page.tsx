"use client";

import { useChainId, useReadContracts } from "wagmi";
import { formatUnits } from "viem";
import {
  Vault,
  ShieldCheck,
  ArrowDownRight,
  ArrowUpRight,
  AlertTriangle,
  PieChart,
  Activity,
  CheckCircle2,
} from "lucide-react";
import {
  ADDRESSES,
  CHAIN_IDS,
  EcoTreasuryABI,
  EcoTreasuryPolicyABI,
} from "@ecostake/sdk";

export default function TreasuryPage() {
  const chainId = useChainId();
  const currentAddresses = ADDRESSES[chainId] ?? ADDRESSES[CHAIN_IDS.LOCALHOST];
  const hasValidAddresses = Boolean(
    currentAddresses?.treasury && currentAddresses?.treasuryPolicy,
  );

  const { data, isSuccess } = useReadContracts({
    contracts: hasValidAddresses
      ? [
          {
            address: currentAddresses.treasury,
            abi: EcoTreasuryABI,
            functionName: "balance",
          },
          {
            address: currentAddresses.treasury,
            abi: EcoTreasuryABI,
            functionName: "totalReceived",
          },
          {
            address: currentAddresses.treasury,
            abi: EcoTreasuryABI,
            functionName: "totalDisbursed",
          },
          {
            address: currentAddresses.treasuryPolicy,
            abi: EcoTreasuryPolicyABI,
            functionName: "currentQuarterDisbursed",
          },
          {
            address: currentAddresses.treasuryPolicy,
            abi: EcoTreasuryPolicyABI,
            functionName: "quarterlyCapBps",
          },
          {
            address: currentAddresses.treasuryPolicy,
            abi: EcoTreasuryPolicyABI,
            functionName: "projectCapBps",
          },
        ]
      : [],
    query: {
      enabled: hasValidAddresses,
      refetchInterval: 10_000,
    },
  });

  const rawBalance = (data?.[0]?.result as bigint) ?? 4_210_000n * 10n ** 18n;
  const rawReceived = (data?.[1]?.result as bigint) ?? 4_360_000n * 10n ** 18n;
  const rawDisbursed = (data?.[2]?.result as bigint) ?? 150_000n * 10n ** 18n;
  const rawQuarterDisbursed =
    (data?.[3]?.result as bigint) ?? 150_000n * 10n ** 18n;
  const quarterlyCapBps = Number((data?.[4]?.result as number) ?? 1000); // 10%
  const projectCapBps = Number((data?.[5]?.result as number) ?? 200); // 2%

  const formatEco = (val: bigint) => {
    const num = Number(formatUnits(val, 18));
    return new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(
      num,
    );
  };

  const quarterlyCapAmount = (rawBalance * BigInt(quarterlyCapBps)) / 10000n;
  const singleProjectCapAmount = (rawBalance * BigInt(projectCapBps)) / 10000n;
  const quarterSpentPercent =
    quarterlyCapAmount > 0n
      ? Math.min(
          100,
          (Number(rawQuarterDisbursed) / Number(quarterlyCapAmount)) * 100,
        )
      : 35.6;

  const disbursements = [
    {
      id: "DISB-001",
      recipient: "Amazon Canopy Buffer (0x4a9...b812)",
      amount: "100,000 ECO",
      date: "Aug 28, 2026",
      status: "Funded",
      milestone: "Tranche 1: Baseline Satellite Attestation",
    },
    {
      id: "DISB-002",
      recipient: "Pacific Cleanup Interceptor (0x12d...77e4)",
      amount: "50,000 ECO",
      date: "Aug 15, 2026",
      status: "Funded",
      milestone: "Tranche 1: Sensor Deployment",
    },
  ];

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-white flex items-center gap-3">
            <Vault className="w-7 h-7 text-emerald-400" /> Ecological Treasury
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Accumulates transaction fees in real time and disburses funding to
            verified projects under strict constitutional caps.
          </p>
        </div>
        {isSuccess && (
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-mono w-fit">
            <Activity className="w-3.5 h-3.5 animate-pulse" /> Policy Guardrails
            Active
          </div>
        )}
      </div>

      {/* Spending Policy Guardrails Tracker */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-4">
          <span className="text-xs text-slate-400 font-medium uppercase tracking-wider block">
            Treasury Reserves
          </span>
          <p className="text-3xl font-extrabold font-mono text-white">
            {formatEco(rawBalance)} ECO
          </p>
          <div className="pt-2 border-t border-slate-800 text-xs text-slate-400 space-y-1">
            <div className="flex justify-between">
              <span>Historical Inflow (Fees):</span>
              <span className="font-mono text-emerald-400 font-semibold">
                +{formatEco(rawReceived)} ECO
              </span>
            </div>
            <div className="flex justify-between">
              <span>Historical Disbursements:</span>
              <span className="font-mono text-slate-300 font-semibold">
                -{formatEco(rawDisbursed)} ECO
              </span>
            </div>
          </div>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400 font-medium uppercase tracking-wider">
              Quarterly Spending Cap
            </span>
            <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded">
              Max {quarterlyCapBps / 100}% ({formatEco(quarterlyCapAmount)} ECO)
            </span>
          </div>

          <div>
            <div className="flex justify-between text-xs text-slate-300 font-mono mb-1.5">
              <span>Disbursed This Quarter</span>
              <span>
                {formatEco(rawQuarterDisbursed)} /{" "}
                {formatEco(quarterlyCapAmount)} ECO (
                {quarterSpentPercent.toFixed(1)}%)
              </span>
            </div>
            <div className="h-3 w-full bg-slate-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-500 rounded-full transition-all"
                style={{ width: `${quarterSpentPercent}%` }}
              />
            </div>
          </div>
          <p className="text-[11px] text-slate-400">
            Quarterly reset enforced automatically by EcoTreasuryPolicy.sol.
          </p>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs text-slate-400 font-medium uppercase tracking-wider">
              Single-Project Cap
            </span>
            <span className="text-xs font-mono font-bold text-teal-400 bg-teal-500/10 px-2 py-0.5 rounded">
              Max {projectCapBps / 100}% ({formatEco(singleProjectCapAmount)}{" "}
              ECO)
            </span>
          </div>
          <p className="text-xs text-slate-300 leading-relaxed">
            No individual project proposal can receive more than{" "}
            {projectCapBps / 100}% of the treasury balance in a single tranche
            without an explicit DAO override.
          </p>
          <div className="flex items-center gap-2 text-xs text-teal-400 font-medium">
            <ShieldCheck className="w-4 h-4" /> Enforced by
            EcoTreasuryPolicy.sol
          </div>
        </div>
      </div>

      {/* Disbursements Ledger */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-4">
        <h2 className="text-lg font-bold text-white">Disbursement Ledger</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 uppercase text-[10px] tracking-wider">
                <th className="pb-3">ID</th>
                <th className="pb-3">Recipient Project</th>
                <th className="pb-3">Milestone Verified</th>
                <th className="pb-3">Amount</th>
                <th className="pb-3">Date</th>
                <th className="pb-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {disbursements.map((d) => (
                <tr
                  key={d.id}
                  className="hover:bg-slate-850/50 transition-colors"
                >
                  <td className="py-3.5 font-mono text-slate-400">{d.id}</td>
                  <td className="py-3.5 font-medium text-slate-200">
                    {d.recipient}
                  </td>
                  <td className="py-3.5 text-slate-400">{d.milestone}</td>
                  <td className="py-3.5 font-mono font-bold text-emerald-400">
                    {d.amount}
                  </td>
                  <td className="py-3.5 text-slate-400">{d.date}</td>
                  <td className="py-3.5">
                    <span className="px-2.5 py-1 rounded-md bg-emerald-500/10 text-emerald-400 font-semibold border border-emerald-500/20">
                      {d.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

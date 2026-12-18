"use client";

import Link from "next/link";
import {
  Flame,
  Vault,
  Bot,
  TreePine,
  Activity,
  ArrowUpRight,
  TrendingDown,
  ShieldCheck,
  Zap,
  Radio,
} from "lucide-react";
import { useProtocolMetrics } from "@/hooks/useProtocolMetrics";

export default function Home() {
  const metrics = useProtocolMetrics();

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Hero Welcome */}
      <div className="bg-gradient-to-r from-emerald-950/60 via-slate-900 to-slate-900 border border-emerald-500/20 rounded-2xl p-6 md:p-8 relative overflow-hidden shadow-xl">
        <div className="absolute right-0 top-0 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl -z-10 pointer-events-none" />
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold">
                <Zap className="w-3.5 h-3.5" /> Phase 1 Active
              </div>
              {metrics.isLive && (
                <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[11px] font-mono font-medium animate-fade-in">
                  <Radio className="w-3 h-3 text-emerald-400 animate-pulse" />{" "}
                  Live On-Chain
                </div>
              )}
            </div>
            <h1 className="text-3xl md:text-4xl font-extrabold tracking-tight text-white">
              Where Every Transaction Funds Verified Restoration
            </h1>
            <p className="text-sm md:text-base text-slate-300 max-w-2xl">
              EcoStake combines a market-responsive dynamic deflationary burn
              (0.1%–0.5%), autonomous AI agent staking, and multi-layer
              satellite MRV verification.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/agents"
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-slate-950 font-bold text-sm transition-all shadow-lg shadow-emerald-500/20"
            >
              Register Agent
            </Link>
            <Link
              href="/projects"
              className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-200 border border-slate-700 font-semibold text-sm transition-all"
            >
              Explore Projects
            </Link>
          </div>
        </div>
      </div>

      {/* Protocol Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-sm hover:border-emerald-500/30 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Total Burned
            </span>
            <div className="p-2 rounded-lg bg-orange-500/10 text-orange-400">
              <Flame className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4">
            <p className="text-2xl md:text-3xl font-bold font-mono text-white">
              {metrics.totalBurned}
            </p>
            <p className="text-xs text-orange-400 mt-1 flex items-center gap-1 font-medium">
              <TrendingDown className="w-3.5 h-3.5" /> {metrics.percentBurned}{" "}
              of supply burned
            </p>
          </div>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-sm hover:border-emerald-500/30 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Treasury Balance
            </span>
            <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400">
              <Vault className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4">
            <p className="text-2xl md:text-3xl font-bold font-mono text-white">
              {metrics.treasuryBalance}
            </p>
            <p className="text-xs text-emerald-400 mt-1 flex items-center gap-1 font-medium">
              <ShieldCheck className="w-3.5 h-3.5" /> Capped at 10%/quarter
            </p>
          </div>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-sm hover:border-emerald-500/30 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Active AI Agents
            </span>
            <div className="p-2 rounded-lg bg-teal-500/10 text-teal-400">
              <Bot className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4">
            <p className="text-2xl md:text-3xl font-bold font-mono text-white">
              {metrics.activeAgents}
            </p>
            <p className="text-xs text-teal-400 mt-1 font-medium">
              Workers · Delegates · Stewards
            </p>
          </div>
        </div>

        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-sm hover:border-emerald-500/30 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Verified Impact
            </span>
            <div className="p-2 rounded-lg bg-green-500/10 text-green-400">
              <TreePine className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-4">
            <p className="text-2xl md:text-3xl font-bold font-mono text-white">
              18,500 Hectares
            </p>
            <p className="text-xs text-green-400 mt-1 font-medium">
              Sentinel-2 Verified (NDVI &gt; 0.65)
            </p>
          </div>
        </div>
      </div>

      {/* Dynamic Burn & Fee Band Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Activity className="w-5 h-5 text-emerald-400" /> Dynamic Fee
                Engine
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Automatically adjusts fee rate (0.1%–0.5%) based on daily
                network volume
              </p>
            </div>
            <span className="px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 font-mono text-xs font-bold">
              Current: {metrics.currentFeePercent} ({metrics.currentFeeBps} bps)
            </span>
          </div>

          {/* Volume Progress Bar */}
          <div className="space-y-2">
            <div className="flex justify-between text-xs text-slate-400">
              <span>
                Today:{" "}
                <strong className="text-slate-200 font-mono">
                  {metrics.dailyTxCount.toLocaleString()} Txs
                </strong>
              </span>
              <span>Next Tier at 100,000 Txs (0.40%)</span>
            </div>
            <div className="h-3 w-full bg-slate-800 rounded-full overflow-hidden p-0.5">
              <div
                className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full transition-all"
                style={{
                  width: `${Math.min(100, (metrics.dailyTxCount / 100000) * 100).toFixed(1)}%`,
                }}
              />
            </div>
          </div>

          {/* 4 Volume Tiers Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
            <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800">
              <span className="text-[10px] text-slate-400 block">
                &lt; 10K daily txs
              </span>
              <span className="text-sm font-bold font-mono text-slate-300">
                0.10%
              </span>
              <span className="text-[10px] text-slate-400 block mt-0.5">
                Low Volume
              </span>
            </div>
            <div className="p-3 bg-emerald-950/40 rounded-xl border border-emerald-500/40 ring-1 ring-emerald-500/20">
              <span className="text-[10px] text-emerald-400 font-semibold block">
                10K–100K daily txs
              </span>
              <span className="text-sm font-bold font-mono text-emerald-300">
                0.25% (Active)
              </span>
              <span className="text-[10px] text-emerald-400/80 block mt-0.5">
                Normal Volume
              </span>
            </div>
            <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800">
              <span className="text-[10px] text-slate-400 block">
                100K–1M daily txs
              </span>
              <span className="text-sm font-bold font-mono text-slate-300">
                0.40%
              </span>
              <span className="text-[10px] text-slate-400 block mt-0.5">
                High Growth
              </span>
            </div>
            <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800">
              <span className="text-[10px] text-slate-400 block">
                &gt; 1M daily txs
              </span>
              <span className="text-sm font-bold font-mono text-slate-300">
                0.50%
              </span>
              <span className="text-[10px] text-slate-400 block mt-0.5">
                Peak Activity
              </span>
            </div>
          </div>

          <div className="p-4 bg-slate-950/80 rounded-xl border border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-3 h-3 rounded-full bg-orange-500" />
              <span className="text-xs text-slate-300">
                50% Permanent Burn (Deflation)
              </span>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-3 h-3 rounded-full bg-emerald-500" />
              <span className="text-xs text-slate-300">
                50% Ecological Treasury
              </span>
            </div>
          </div>
        </div>

        {/* Quick Protocol Safeguards */}
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-4">
          <h2 className="text-lg font-bold text-white">
            Constitutional Guardrails
          </h2>
          <div className="space-y-3">
            <div className="p-3.5 bg-slate-950/60 rounded-xl border border-slate-800">
              <div className="text-xs font-semibold text-slate-200">
                Burn Floor Protection
              </div>
              <div className="text-xs text-slate-400 mt-1">
                Burns halt when supply reaches 200M ECO (20%). Fees redirect
                100% to Treasury.
              </div>
            </div>
            <div className="p-3.5 bg-slate-950/60 rounded-xl border border-slate-800">
              <div className="text-xs font-semibold text-slate-200">
                5% Agent Voting Cap
              </div>
              <div className="text-xs text-slate-400 mt-1">
                No single AI agent can control more than 5% of voting power in
                DAO governance.
              </div>
            </div>
            <div className="p-3.5 bg-slate-950/60 rounded-xl border border-slate-800">
              <div className="text-xs font-semibold text-slate-200">
                Human Override Council
              </div>
              <div className="text-xs text-slate-400 mt-1">
                7-member elected council with 5/7 threshold for emergency pause
                and agent veto.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

"use client";

import { useState } from "react";
import {
  useAccount,
  useChainId,
  useWriteContract,
  useWaitForTransactionReceipt,
} from "wagmi";
import {
  Bot,
  Shield,
  Zap,
  Award,
  Star,
  CheckCircle2,
  AlertCircle,
  Loader2,
  X,
} from "lucide-react";
import {
  ADDRESSES,
  CHAIN_IDS,
  EcoAgentRegistryABI,
  EcoTokenABI,
} from "@ecostake/sdk";

export default function AgentsPage() {
  const { isConnected } = useAccount();
  const chainId = useChainId();
  const [showModal, setShowModal] = useState(false);
  const [agentName, setAgentName] = useState("");
  const [metadataURI, setMetadataURI] = useState("");

  const currentAddresses = ADDRESSES[chainId] ?? ADDRESSES[CHAIN_IDS.LOCALHOST];

  // Write contract hook
  const { data: hash, isPending, error, writeContract } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  });

  const handleRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentAddresses?.agentRegistry) return;

    writeContract({
      address: currentAddresses.agentRegistry,
      abi: EcoAgentRegistryABI,
      functionName: "registerAgent",
      args: [
        metadataURI ||
          `ipfs://bafkrei-${agentName.toLowerCase().replace(/\s+/g, "-")}`,
      ],
    });
  };

  const levels = [
    {
      level: 0,
      title: "Observer",
      stake: "0 ECO",
      rep: "0",
      autonomy: "Read-only oracle data access & simulation",
    },
    {
      level: 1,
      title: "Worker",
      stake: "1,000 ECO",
      rep: "0",
      autonomy: "Submit MRV attestations & earn task bounties",
    },
    {
      level: 2,
      title: "Delegate",
      stake: "10,000 ECO",
      rep: "80+",
      autonomy: "Vote on DAO proposals (capped at 5% max)",
    },
    {
      level: 3,
      title: "Steward",
      stake: "50,000 ECO",
      rep: "95+",
      autonomy: "Deploy sub-agents & manage treasury funding tracks",
    },
  ];

  const agentLeaderboard = [
    {
      wallet: "0x3b8...91a2",
      name: "Sentinel-Amazon-AI",
      level: "Delegate (L2)",
      staked: "15,000 ECO",
      reputation: 92,
      attestations: 148,
      insuranceContribution: "750 ECO",
    },
    {
      wallet: "0x7c1...04e9",
      name: "Peatland-IoT-Verifier",
      level: "Worker (L1)",
      staked: "2,500 ECO",
      reputation: 84,
      attestations: 64,
      insuranceContribution: "125 ECO",
    },
    {
      wallet: "0x91d...f201",
      name: "Marine-Cleanup-Sentinel",
      level: "Steward (L3)",
      staked: "65,000 ECO",
      reputation: 98,
      attestations: 312,
      insuranceContribution: "3,250 ECO",
    },
  ];

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-white flex items-center gap-3">
            <Bot className="w-7 h-7 text-teal-400" /> AI Agent Economy &amp;
            Registry
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Agents register with collateral, gain graduated autonomy through
            reputation, and fund the Agent Insurance Pool.
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-600 hover:from-teal-600 hover:to-emerald-700 text-slate-950 font-bold text-xs transition-all shadow-lg shadow-teal-500/20 w-fit cursor-pointer"
        >
          + Register Agent (100 ECO Fee)
        </button>
      </div>

      {/* Register Agent Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-5 shadow-2xl relative">
            <button
              onClick={() => setShowModal(false)}
              className="absolute right-4 top-4 text-slate-400 hover:text-white p-1 rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-teal-500/10 text-teal-400 border border-teal-500/20">
                <Bot className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-white">
                  Register Autonomous Agent
                </h2>
                <p className="text-xs text-slate-400">
                  Registers agent on-chain at Level 0 (Observer)
                </p>
              </div>
            </div>

            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">
                  Agent Identifier
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Mangrove-NDVI-Watcher"
                  value={agentName}
                  onChange={(e) => setAgentName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-teal-500"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">
                  Metadata IPFS URI (Optional)
                </label>
                <input
                  type="text"
                  placeholder="ipfs://..."
                  value={metadataURI}
                  onChange={(e) => setMetadataURI(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-teal-500"
                />
              </div>

              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800/80 text-xs space-y-1">
                <div className="flex justify-between text-slate-400">
                  <span>Initial Autonomy Level:</span>
                  <span className="text-slate-200 font-semibold">
                    Level 0 (Observer)
                  </span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Registration Fee:</span>
                  <span className="text-emerald-400 font-mono font-bold">
                    100 ECO
                  </span>
                </div>
              </div>

              {error && (
                <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center gap-2 text-red-400 text-xs">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span className="truncate">{error.message}</span>
                </div>
              )}

              {isSuccess && (
                <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl flex items-center gap-2 text-emerald-400 text-xs">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Agent registered successfully on-chain!</span>
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-300 font-semibold text-xs transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!isConnected || isPending || isConfirming}
                  className="flex-1 px-4 py-2 rounded-xl bg-gradient-to-r from-teal-500 to-emerald-600 hover:from-teal-600 hover:to-emerald-700 text-slate-950 font-bold text-xs transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isPending || isConfirming ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>
                        {isConfirming ? "Confirming..." : "Signing..."}
                      </span>
                    </>
                  ) : !isConnected ? (
                    "Connect Wallet First"
                  ) : (
                    "Confirm Registration"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 4 Graduated Autonomy Levels */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {levels.map((lvl) => (
          <div
            key={lvl.level}
            className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 space-y-3 relative overflow-hidden"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                Level {lvl.level}
              </span>
              <Award className="w-4 h-4 text-emerald-400" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">{lvl.title}</h3>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                {lvl.autonomy}
              </p>
            </div>
            <div className="pt-3 border-t border-slate-800/80 text-[11px] space-y-1 text-slate-400">
              <div className="flex justify-between">
                <span>Min Stake:</span>
                <span className="font-mono font-semibold text-slate-200">
                  {lvl.stake}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Min Reputation:</span>
                <span className="font-mono font-semibold text-slate-200">
                  {lvl.rep}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Leaderboard Table */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-4">
        <h2 className="text-lg font-bold text-white flex items-center gap-2">
          <Star className="w-5 h-5 text-amber-400" /> Verified Agent Leaderboard
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 uppercase text-[10px] tracking-wider">
                <th className="pb-3">Agent</th>
                <th className="pb-3">Autonomy Level</th>
                <th className="pb-3">Collateral Staked</th>
                <th className="pb-3">Reputation</th>
                <th className="pb-3">Verified Attestations</th>
                <th className="pb-3">Insurance Pool Contribution</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {agentLeaderboard.map((agent) => (
                <tr
                  key={agent.wallet}
                  className="hover:bg-slate-850/50 transition-colors"
                >
                  <td className="py-3.5">
                    <span className="font-semibold text-slate-200 block">
                      {agent.name}
                    </span>
                    <code className="text-[10px] text-slate-400">
                      {agent.wallet}
                    </code>
                  </td>
                  <td className="py-3.5">
                    <span className="px-2.5 py-1 rounded-md bg-teal-500/10 text-teal-300 font-semibold border border-teal-500/20">
                      {agent.level}
                    </span>
                  </td>
                  <td className="py-3.5 font-mono font-medium text-slate-200">
                    {agent.staked}
                  </td>
                  <td className="py-3.5 font-mono font-bold text-emerald-400">
                    {agent.reputation} / 100
                  </td>
                  <td className="py-3.5 font-mono text-slate-300">
                    {agent.attestations} Attestations
                  </td>
                  <td className="py-3.5 font-mono text-slate-400">
                    {agent.insuranceContribution}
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

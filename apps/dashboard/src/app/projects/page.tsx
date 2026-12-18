"use client";

import { useState } from "react";
import {
  useAccount,
  useChainId,
  useWriteContract,
  useWaitForTransactionReceipt,
} from "wagmi";
import {
  TreePine,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  ShieldCheck,
  MapPin,
  PlusCircle,
  Loader2,
  X,
} from "lucide-react";
import { ADDRESSES, CHAIN_IDS, EcoProjectRegistryABI } from "@ecostake/sdk";
import { parseUnits } from "viem";

export default function ProjectsPage() {
  const { isConnected } = useAccount();
  const chainId = useChainId();
  const currentAddresses = ADDRESSES[chainId] ?? ADDRESSES[CHAIN_IDS.LOCALHOST];

  const [showModal, setShowModal] = useState(false);
  const [projectName, setProjectName] = useState("");
  const [category, setCategory] = useState("Reforestation");
  const [location, setLocation] = useState("");
  const [requestedAmount, setRequestedAmount] = useState("100000");

  const { data: txHash, isPending, error, writeContract } = useWriteContract();
  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash: txHash,
  });

  const handlePropose = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentAddresses?.projectRegistry) return;

    const parsedAmount = parseUnits(requestedAmount, 18);
    const metadataURI = `ipfs://bafkrei-${projectName.toLowerCase().replace(/\s+/g, "-")}`;

    writeContract({
      address: currentAddresses.projectRegistry,
      abi: EcoProjectRegistryABI,
      functionName: "proposeProject",
      args: [parsedAmount, metadataURI],
    });
  };

  const projects = [
    {
      id: 1,
      name: "Amazon Canopy Buffer Restoration",
      category: "Reforestation",
      location: "Pará, Brazil (H3: 8828308281fffff)",
      requestedAmount: "250,000 ECO",
      fundedAmount: "250,000 ECO",
      status: "Active",
      ndviScore: 0.74,
      treesPlanted: "45,000 Trees",
      verifiers: 3,
      qualityGates: {
        additionality: true,
        measurability: true,
        thirdPartyBaseline: true,
        registryAlignment: "Verra VCS",
      },
    },
    {
      id: 2,
      name: "Pacific Marine Debris Interceptor #4",
      category: "Ocean Cleanup",
      location: "Costa Rica Coastal Waters",
      requestedAmount: "180,000 ECO",
      fundedAmount: "180,000 ECO",
      status: "Active",
      ndviScore: null,
      treesPlanted: "12,400 kg Plastic Removed",
      verifiers: 4,
      qualityGates: {
        additionality: true,
        measurability: true,
        thirdPartyBaseline: true,
        registryAlignment: "Gold Standard",
      },
    },
    {
      id: 3,
      name: "Sumatra Peatland Rewetting & Fire Prevention",
      category: "Peatland Restoration",
      location: "Riau, Indonesia",
      requestedAmount: "300,000 ECO",
      fundedAmount: "0 ECO",
      status: "Under Review",
      ndviScore: 0.62,
      treesPlanted: "3,200 Hectares Monitored",
      verifiers: 2,
      qualityGates: {
        additionality: true,
        measurability: true,
        thirdPartyBaseline: true,
        registryAlignment: "Verra VCS",
      },
    },
  ];

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-white flex items-center gap-3">
            <TreePine className="w-7 h-7 text-emerald-400" /> Ecological Project
            Registry
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Projects undergo rigorous 4-gate verification before receiving
            milestone-based disbursements from the Treasury.
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-slate-950 font-bold text-xs transition-all shadow-lg shadow-emerald-500/20 w-fit flex items-center gap-1.5 cursor-pointer"
        >
          <PlusCircle className="w-4 h-4" /> Propose Ecological Project
        </button>
      </div>

      {/* Projects Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {projects.map((p) => (
          <div
            key={p.id}
            className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-5 flex flex-col justify-between hover:border-slate-700 transition-all shadow-sm"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                  {p.category}
                </span>
                <span
                  className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                    p.status === "Active"
                      ? "bg-emerald-500/20 text-emerald-300"
                      : "bg-amber-500/20 text-amber-300"
                  }`}
                >
                  {p.status}
                </span>
              </div>

              <h3 className="text-lg font-bold text-white leading-snug">
                {p.name}
              </h3>

              <div className="flex items-center gap-1.5 text-xs text-slate-400">
                <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span className="truncate">{p.location}</span>
              </div>

              {/* Metrics */}
              <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800 space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-400">Impact Metric:</span>
                  <span className="font-semibold text-slate-200">
                    {p.treesPlanted}
                  </span>
                </div>
                {p.ndviScore !== null && (
                  <div className="flex justify-between">
                    <span className="text-slate-400">Sentinel-2 NDVI:</span>
                    <span className="font-mono font-bold text-emerald-400">
                      {p.ndviScore} (&gt; 0.65 Target)
                    </span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-slate-400">Active Verifiers:</span>
                  <span className="font-mono text-slate-300">
                    {p.verifiers} Independent AI Agents
                  </span>
                </div>
              </div>

              {/* Quality Gates Badge */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                  Quality Gates Passed
                </span>
                <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                  <div className="flex items-center gap-1 text-emerald-400 bg-emerald-500/5 px-2 py-1 rounded border border-emerald-500/10">
                    <CheckCircle2 className="w-3 h-3" /> Additionality
                  </div>
                  <div className="flex items-center gap-1 text-emerald-400 bg-emerald-500/5 px-2 py-1 rounded border border-emerald-500/10">
                    <CheckCircle2 className="w-3 h-3" /> Measurability
                  </div>
                  <div className="flex items-center gap-1 text-emerald-400 bg-emerald-500/5 px-2 py-1 rounded border border-emerald-500/10">
                    <CheckCircle2 className="w-3 h-3" /> 3rd-Party Baseline
                  </div>
                  <div className="flex items-center gap-1 text-emerald-400 bg-emerald-500/5 px-2 py-1 rounded border border-emerald-500/10">
                    <CheckCircle2 className="w-3 h-3" />{" "}
                    {p.qualityGates.registryAlignment}
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-800 flex items-center justify-between text-xs">
              <div>
                <span className="text-slate-400 block text-[10px]">
                  Funding Progress
                </span>
                <span className="font-mono font-bold text-emerald-400">
                  {p.fundedAmount}
                </span>
              </div>
              <button className="flex items-center gap-1 text-slate-300 hover:text-white font-semibold transition-colors">
                View Data <ExternalLink className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Propose Project Modal */}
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
              <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                <TreePine className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-white">
                  Propose Ecological Project
                </h2>
                <p className="text-xs text-slate-400">
                  Registers project for MRV multi-layer audit
                </p>
              </div>
            </div>

            <form onSubmit={handlePropose} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">
                  Project Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Borneo Peat Swamp Rehabilitation"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="Reforestation">Reforestation</option>
                    <option value="Peatland Restoration">Peatland</option>
                    <option value="Blue Carbon">Blue Carbon</option>
                    <option value="Ocean Cleanup">Ocean Cleanup</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-300 block mb-1">
                    Requested Tranche
                  </label>
                  <input
                    type="number"
                    required
                    placeholder="100000"
                    value={requestedAmount}
                    onChange={(e) => setRequestedAmount(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">
                  Geo Location (Lat, Lon or H3)
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. -1.2863, 116.9015"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 text-xs space-y-1">
                <div className="flex justify-between text-slate-400">
                  <span>Proposal Fee:</span>
                  <span className="font-mono text-emerald-400 font-bold">
                    50 ECO
                  </span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Quality Gate Compliance:</span>
                  <span className="text-slate-200 font-semibold">
                    Self-Attested (4 Gates)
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
                  <span>Project proposed successfully on-chain!</span>
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-300 font-semibold text-xs transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!isConnected || isPending || isConfirming}
                  className="flex-1 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-slate-950 font-bold text-xs transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  {isPending || isConfirming ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>
                        {isConfirming ? "Broadcasting..." : "Signing..."}
                      </span>
                    </>
                  ) : !isConnected ? (
                    "Connect Wallet First"
                  ) : (
                    "Submit Proposal"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

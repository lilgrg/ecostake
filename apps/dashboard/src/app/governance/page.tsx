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
  Vote,
  CheckCircle2,
  XCircle,
  Clock,
  ShieldAlert,
  Users,
  PlusCircle,
  AlertCircle,
  Loader2,
  X,
  ShieldCheck,
  Flame,
  Scale,
} from "lucide-react";
import {
  ADDRESSES,
  CHAIN_IDS,
  EcoGovernorABI,
  EcoTokenABI,
  EcoAgentRegistryABI,
  EcoHumanOverrideABI,
} from "@ecostake/sdk";
import { formatUnits, parseUnits } from "viem";

export default function GovernancePage() {
  const [activeTab, setActiveTab] = useState<"proposals" | "council">(
    "proposals",
  );
  const [showProposeModal, setShowProposeModal] = useState(false);
  const [proposalTitle, setProposalTitle] = useState("");
  const [proposalDesc, setProposalDesc] = useState("");
  const [votedProposalId, setVotedProposalId] = useState<string | null>(null);

  const { address, isConnected } = useAccount();
  const chainId = useChainId();
  const currentAddresses = ADDRESSES[chainId] ?? ADDRESSES[CHAIN_IDS.LOCALHOST];

  // User Voting Power
  const { data: userVotes } = useReadContract({
    address: currentAddresses?.ecoToken,
    abi: EcoTokenABI,
    functionName: "getVotes",
    args: address ? [address] : undefined,
    query: { enabled: Boolean(address && currentAddresses?.ecoToken) },
  });

  // Agent Status
  const { data: isAgent } = useReadContract({
    address: currentAddresses?.agentRegistry,
    abi: EcoAgentRegistryABI,
    functionName: "isAgent",
    args: address ? [address] : undefined,
    query: { enabled: Boolean(address && currentAddresses?.agentRegistry) },
  });

  // Write contract hook for voting
  const {
    data: voteTxHash,
    isPending: isVoting,
    error: voteError,
    writeContract: castVoteContract,
  } = useWriteContract();
  const { isLoading: isVoteConfirming, isSuccess: isVoteSuccess } =
    useWaitForTransactionReceipt({ hash: voteTxHash });

  // Write contract hook for proposing
  const {
    data: proposeTxHash,
    isPending: isProposing,
    error: proposeError,
    writeContract: proposeContract,
  } = useWriteContract();
  const { isLoading: isProposeConfirming, isSuccess: isProposeSuccess } =
    useWaitForTransactionReceipt({ hash: proposeTxHash });

  // Write contract hook for approving human override emergency action (Dispute Slashing)
  const {
    data: approveTxHash,
    isPending: isApproving,
    error: approveError,
    writeContract: approveOverrideContract,
  } = useWriteContract();
  const { isLoading: isApproveConfirming, isSuccess: isApproveSuccess } =
    useWaitForTransactionReceipt({ hash: approveTxHash });

  const handleApproveDispute = (actionId: bigint) => {
    if (!currentAddresses?.humanOverride) return;
    approveOverrideContract({
      address: currentAddresses.humanOverride,
      abi: EcoHumanOverrideABI,
      functionName: "approveAction",
      args: [actionId],
    });
  };

  const handleVote = (proposalNumericId: bigint, support: number) => {
    if (!currentAddresses?.governor) return;
    setVotedProposalId(proposalNumericId.toString());

    castVoteContract({
      address: currentAddresses.governor,
      abi: EcoGovernorABI,
      functionName: "castVote",
      args: [proposalNumericId, support],
    });
  };

  const handleCreateProposal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentAddresses?.governor || !currentAddresses?.treasury) return;

    proposeContract({
      address: currentAddresses.governor,
      abi: EcoGovernorABI,
      functionName: "propose",
      args: [
        [currentAddresses.treasury],
        [0n],
        ["0x"],
        `# ${proposalTitle}\n\n${proposalDesc}`,
      ],
    });
  };

  const proposals = [
    {
      numericId: 1n,
      id: "ECO-DAO-001",
      title: "Fund Brazilian Peatland & Mangrove Restoration Tranche #1",
      proposer: "0x4a9...b812",
      status: "Active",
      category: "Treasury Disbursement",
      requestedAmount: "150,000 ECO",
      forVotes: 4_850_000n,
      againstVotes: 120_000n,
      quorumBps: 400,
      endTime: "3 days remaining",
    },
    {
      numericId: 2n,
      id: "ECO-DAO-002",
      title: "Approve Sentinel-2 + Landsat 9 Multi-Sensor Ingestion Schema",
      proposer: "0x89c...231a",
      status: "Succeeded",
      category: "MRV Protocol Upgrade",
      requestedAmount: "0 ECO",
      forVotes: 8_200_000n,
      againstVotes: 50_000n,
      quorumBps: 400,
      endTime: "Queued in Timelock (48h)",
    },
  ];

  const councilMembers = [
    {
      seat: 1,
      role: "Conservation Biology",
      address: "0x89d...110b",
      term: "2026–2027",
    },
    {
      seat: 2,
      role: "Environmental Satellite Data",
      address: "0x51c...fa21",
      term: "2026–2027",
    },
    {
      seat: 3,
      role: "Carbon Markets & MRV",
      address: "0x23a...9834",
      term: "2026–2027",
    },
    {
      seat: 4,
      role: "Smart Contract Security",
      address: "0x77e...4412",
      term: "2026–2027",
    },
    {
      seat: 5,
      role: "Indigenous Community Lead",
      address: "0x99a...6752",
      term: "2026–2027",
    },
    {
      seat: 6,
      role: "Decentralized Governance",
      address: "0x12d...ff31",
      term: "2026–2027",
    },
    {
      seat: 7,
      role: "Ecosystem Builder Delegate",
      address: "0x44b...cc29",
      term: "2026–2027",
    },
  ];

  const votesFormatted = userVotes
    ? Number(formatUnits(userVotes as bigint, 18)).toLocaleString()
    : "0";

  return (
    <div className="space-y-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-white flex items-center gap-3">
            <Vote className="w-7 h-7 text-emerald-400" /> EcoDAO Governance
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Agent-compatible token voting with 5% maximum voting caps and a
            7-seat Human Override Council.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowProposeModal(true)}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-slate-950 transition-all flex items-center gap-1.5 shadow-lg shadow-emerald-500/20 cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" /> New Proposal
          </button>
          <button
            onClick={() => setActiveTab("proposals")}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
              activeTab === "proposals"
                ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                : "bg-slate-900 text-slate-400 border border-slate-800"
            }`}
          >
            Proposals
          </button>
          <button
            onClick={() => setActiveTab("council")}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
              activeTab === "council"
                ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                : "bg-slate-900 text-slate-400 border border-slate-800"
            }`}
          >
            Human Override Council
          </button>
        </div>
      </div>

      {/* Governance Stats Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5">
          <span className="text-xs text-slate-400 font-medium">
            Your Voting Power
          </span>
          <p className="text-xl font-bold font-mono text-white mt-1">
            {votesFormatted} ECO
          </p>
          <div className="flex items-center gap-1.5 mt-0.5">
            {isAgent ? (
              <span className="text-[11px] text-teal-400 flex items-center gap-1">
                <ShieldAlert className="w-3 h-3 inline" /> Agent Cap Active (5%
                max)
              </span>
            ) : (
              <span className="text-[11px] text-emerald-400 flex items-center gap-1">
                <ShieldCheck className="w-3 h-3 inline" /> Human Voter
              </span>
            )}
          </div>
        </div>
        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5">
          <span className="text-xs text-slate-400 font-medium">
            Proposal Threshold
          </span>
          <p className="text-xl font-bold font-mono text-slate-100 mt-1">
            100,000 ECO
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            0.01% of token supply
          </p>
        </div>
        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5">
          <span className="text-xs text-slate-400 font-medium">
            Quorum Requirement
          </span>
          <p className="text-xl font-bold font-mono text-emerald-400 mt-1">
            40,000,000 ECO (4%)
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            4% of circulating supply
          </p>
        </div>
        <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-5">
          <span className="text-xs text-slate-400 font-medium">
            Execution Delay
          </span>
          <p className="text-xl font-bold font-mono text-teal-400 mt-1">
            48 Hours
          </p>
          <p className="text-[11px] text-slate-400 mt-0.5">
            TimelockController delay
          </p>
        </div>
      </div>

      {/* Main Content */}
      {activeTab === "proposals" ? (
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-white">
            Active &amp; Recent Proposals
          </h2>

          {voteError && (
            <div className="p-3.5 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center gap-2 text-red-400 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span className="truncate">{voteError.message}</span>
            </div>
          )}

          {isVoteSuccess && (
            <div className="p-3.5 bg-emerald-500/10 border border-emerald-500/20 rounded-xl flex items-center gap-2 text-emerald-400 text-xs">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Vote cast successfully on-chain!</span>
            </div>
          )}

          <div className="space-y-4">
            {proposals.map((p) => {
              const totalVotes = Number(p.forVotes + p.againstVotes);
              const forPercent =
                totalVotes > 0 ? (Number(p.forVotes) / totalVotes) * 100 : 0;
              const isThisVoting =
                isVoting && votedProposalId === p.numericId.toString();
              return (
                <div
                  key={p.id}
                  className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-4 hover:border-slate-700 transition-all"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-md">
                        {p.id}
                      </span>
                      <span className="text-xs text-slate-400">
                        {p.category}
                      </span>
                    </div>
                    <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300 w-fit">
                      {p.status} · {p.endTime}
                    </span>
                  </div>

                  <h3 className="text-lg font-bold text-white">{p.title}</h3>

                  {/* Voting Progress */}
                  <div className="space-y-2">
                    <div className="flex justify-between text-xs text-slate-400">
                      <span className="flex items-center gap-1.5 text-emerald-400 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5" /> For:{" "}
                        {forPercent.toFixed(1)}% (
                        {(Number(p.forVotes) / 1e6).toFixed(2)}M)
                      </span>
                      <span className="flex items-center gap-1.5 text-rose-400 font-medium">
                        <XCircle className="w-3.5 h-3.5" /> Against:{" "}
                        {(100 - forPercent).toFixed(1)}% (
                        {(Number(p.againstVotes) / 1e6).toFixed(2)}M)
                      </span>
                    </div>
                    <div className="h-2.5 w-full bg-slate-800 rounded-full overflow-hidden flex">
                      <div
                        className="bg-emerald-500 h-full transition-all"
                        style={{ width: `${forPercent}%` }}
                      />
                      <div
                        className="bg-rose-500 h-full transition-all"
                        style={{ width: `${100 - forPercent}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-800 text-xs">
                    <span className="text-slate-400">
                      Proposer:{" "}
                      <code className="text-slate-300">{p.proposer}</code>
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleVote(p.numericId, 1)}
                        disabled={
                          !isConnected || isThisVoting || isVoteConfirming
                        }
                        className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold transition-colors disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
                      >
                        {isThisVoting ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : null}
                        Vote For
                      </button>
                      <button
                        onClick={() => handleVote(p.numericId, 0)}
                        disabled={
                          !isConnected || isThisVoting || isVoteConfirming
                        }
                        className="px-4 py-1.5 rounded-lg bg-rose-600/80 hover:bg-rose-700 text-white font-semibold transition-colors disabled:opacity-50 flex items-center gap-1.5 cursor-pointer"
                      >
                        Vote Against
                      </button>
                      <button
                        onClick={() => handleVote(p.numericId, 2)}
                        disabled={
                          !isConnected || isThisVoting || isVoteConfirming
                        }
                        className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-750 text-slate-300 transition-colors disabled:opacity-50 cursor-pointer"
                      >
                        Abstain
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* Human Override Council Tab */
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
            <div>
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Users className="w-5 h-5 text-teal-400" /> 7-Seat Human
                Override Council
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                5-of-7 multisig authorization required for emergency pauses,
                rogue agent vetoes, and Level 3 upgrades.
              </p>
            </div>
            <span className="px-3 py-1 rounded-full bg-teal-500/20 text-teal-300 font-mono text-xs font-semibold w-fit">
              Threshold: 5/7 Required
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {councilMembers.map((member) => (
              <div
                key={member.seat}
                className="p-4 bg-slate-950/60 rounded-xl border border-slate-800 space-y-2"
              >
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-emerald-400 font-mono">
                    Seat #{member.seat}
                  </span>
                  <span className="text-[10px] text-slate-400">
                    {member.term}
                  </span>
                </div>
                <div className="text-sm font-semibold text-slate-200">
                  {member.role}
                </div>
                <code className="text-[11px] text-slate-400 block truncate">
                  {member.address}
                </code>
              </div>
            ))}
          </div>

          {/* Active Disputes & Emergency Slashing Queue */}
          <div className="pt-6 border-t border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Scale className="w-4 h-4 text-amber-400" /> Active Slashing
                  Disputes &amp; Emergency Actions
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Automated anomaly detections escalated by SentinelAgent
                  awaiting 5/7 council authorization.
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20 text-xs font-mono font-bold">
                1 Pending Action
              </span>
            </div>

            {approveError && (
              <div className="p-3.5 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center gap-2 text-red-400 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span className="truncate">{approveError.message}</span>
              </div>
            )}

            {isApproveSuccess && (
              <div className="p-3.5 bg-emerald-500/10 border border-emerald-500/20 rounded-xl flex items-center gap-2 text-emerald-400 text-xs">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>
                  Council approval submitted! Action executes automatically upon
                  5th signature.
                </span>
              </div>
            )}

            <div className="p-5 bg-slate-950/80 rounded-xl border border-slate-800 space-y-4 hover:border-slate-700 transition-all">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-xs font-bold text-amber-400 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded">
                    DISPUTE #1
                  </span>
                  <span className="text-xs text-rose-400 font-semibold flex items-center gap-1">
                    <ShieldAlert className="w-3.5 h-3.5" /> Rogue Verifier
                    Slashing
                  </span>
                </div>
                <span className="px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 text-xs font-mono font-bold w-fit">
                  Approvals: 4 / 5 Required
                </span>
              </div>

              <div className="text-xs text-slate-300 space-y-1">
                <div>
                  <span className="text-slate-400">Target Agent:</span>{" "}
                  <code className="text-slate-200">
                    0x70997970C51812dc3A010C7d01b50e0d17dc79C8
                  </code>
                </div>
                <div>
                  <span className="text-slate-400">Escalation Reason:</span>{" "}
                  <span className="text-slate-200">
                    Sentinel-2 detected -31.2% canopy loss; fraudulent baseline
                    attestation submitted.
                  </span>
                </div>
                <div className="flex items-center gap-3 pt-1 text-[11px] text-slate-400">
                  <span className="flex items-center gap-1 text-rose-400">
                    <Flame className="w-3.5 h-3.5" /> Slash: 1,000 ECO (500
                    Burned)
                  </span>
                  <span className="flex items-center gap-1 text-emerald-400">
                    <ShieldCheck className="w-3.5 h-3.5" /> 500 ECO to Insurance
                    Pool
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-slate-800 text-xs">
                <span className="text-slate-400 text-[11px]">
                  Council multisig target: EcoAgentRegistry.slash
                </span>
                <button
                  onClick={() => handleApproveDispute(1n)}
                  disabled={!isConnected || isApproving || isApproveConfirming}
                  className="px-4 py-1.5 rounded-lg bg-gradient-to-r from-amber-500 to-rose-600 hover:from-amber-600 hover:to-rose-700 text-slate-950 font-bold transition-all disabled:opacity-50 flex items-center gap-1.5 cursor-pointer shadow-sm"
                >
                  {isApproving || isApproveConfirming ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>
                        {isApproveConfirming ? "Confirming..." : "Signing..."}
                      </span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Approve &amp; Execute Slash (5th Vote)</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Propose Modal */}
      {showProposeModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 space-y-5 shadow-2xl relative">
            <button
              onClick={() => setShowProposeModal(false)}
              className="absolute right-4 top-4 text-slate-400 hover:text-white p-1 rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                <Vote className="w-6 h-6" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-white">
                  Create Governance Proposal
                </h2>
                <p className="text-xs text-slate-400">
                  Requires minimum 100,000 ECO voting power
                </p>
              </div>
            </div>

            <form onSubmit={handleCreateProposal} className="space-y-4">
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">
                  Proposal Title
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Fund Tranche 2 of Peatland Restoration"
                  value={proposalTitle}
                  onChange={(e) => setProposalTitle(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">
                  Proposal Summary &amp; Scope
                </label>
                <textarea
                  required
                  rows={3}
                  placeholder="Detailed description of the proposal objectives, budget requirements, and milestones..."
                  value={proposalDesc}
                  onChange={(e) => setProposalDesc(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              {proposeError && (
                <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center gap-2 text-red-400 text-xs">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span className="truncate">{proposeError.message}</span>
                </div>
              )}

              {isProposeSuccess && (
                <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl flex items-center gap-2 text-emerald-400 text-xs">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Proposal submitted successfully on-chain!</span>
                </div>
              )}

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowProposeModal(false)}
                  className="flex-1 px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-750 text-slate-300 font-semibold text-xs transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!isConnected || isProposing || isProposeConfirming}
                  className="flex-1 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-slate-950 font-bold text-xs transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                >
                  {isProposing || isProposeConfirming ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>
                        {isProposeConfirming ? "Broadcasting..." : "Signing..."}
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

"use client";

import {
  useAccount,
  useConnect,
  useDisconnect,
  useChainId,
  useSwitchChain,
} from "wagmi";
import {
  Wallet,
  Sparkles,
  Activity,
  CheckCircle2,
  LogOut,
  Network,
} from "lucide-react";
import { useState, useEffect } from "react";

export function Header() {
  const [mounted, setMounted] = useState(false);
  const { address, isConnected } = useAccount();
  const { connect, connectors, isPending: isConnecting } = useConnect();
  const { disconnect } = useDisconnect();
  const chainId = useChainId();
  const { switchChain, chains } = useSwitchChain();
  const [showNetworkMenu, setShowNetworkMenu] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const formatAddress = (addr?: string) => {
    if (!addr) return "";
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
  };

  const getChainName = (id: number) => {
    if (id === 84532) return "Base Sepolia";
    if (id === 31337) return "Anvil Local";
    return `Chain ${id}`;
  };

  return (
    <header className="bg-slate-950/80 backdrop-blur-md border-b border-slate-800/80 h-16 flex items-center justify-between px-6 sticky top-0 z-30">
      {/* Status pills */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-full text-xs text-slate-300">
          <Activity className="w-3.5 h-3.5 text-emerald-400" />
          <span>
            Burn Tier:{" "}
            <strong className="text-emerald-400 font-mono">
              0.25% (Normal)
            </strong>
          </span>
        </div>
        <div className="hidden md:flex items-center gap-2 bg-slate-900 border border-slate-800 px-3 py-1.5 rounded-full text-xs text-slate-300">
          <Sparkles className="w-3.5 h-3.5 text-teal-400" />
          <span>
            MRV Oracles: <strong className="text-teal-300">Operational</strong>
          </span>
        </div>
      </div>

      {/* Action Right */}
      <div className="flex items-center gap-3">
        <div className="hidden sm:flex flex-col text-right">
          <span className="text-[10px] text-slate-400 font-medium">
            ECO Price
          </span>
          <span className="text-xs font-mono font-bold text-slate-200">
            $0.84 USD
          </span>
        </div>

        {/* Network Selector Pill */}
        {mounted && isConnected && (
          <div className="relative">
            <button
              onClick={() => setShowNetworkMenu(!showNetworkMenu)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-slate-900 border border-slate-800 text-slate-300 hover:border-slate-700 transition-all"
            >
              <Network className="w-3.5 h-3.5 text-emerald-400" />
              <span>{getChainName(chainId)}</span>
            </button>

            {showNetworkMenu && (
              <div className="absolute right-0 mt-2 w-44 bg-slate-900 border border-slate-800 rounded-xl shadow-xl p-1 z-50">
                {chains.map((chain) => (
                  <button
                    key={chain.id}
                    onClick={() => {
                      switchChain({ chainId: chain.id });
                      setShowNetworkMenu(false);
                    }}
                    className={`w-full text-left px-3 py-2 text-xs rounded-lg transition-colors flex items-center justify-between ${
                      chainId === chain.id
                        ? "bg-emerald-500/10 text-emerald-400 font-semibold"
                        : "text-slate-300 hover:bg-slate-800"
                    }`}
                  >
                    <span>{chain.name}</span>
                    {chainId === chain.id && (
                      <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Wallet Connect Button */}
        {mounted ? (
          isConnected ? (
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-slate-900 text-emerald-400 border border-emerald-500/30">
                <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="font-mono">{formatAddress(address)}</span>
              </div>
              <button
                onClick={() => disconnect()}
                title="Disconnect Wallet"
                className="p-2 rounded-xl text-slate-400 hover:text-red-400 hover:bg-red-500/10 border border-slate-800 transition-all"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={() => {
                const connector = connectors[0];
                if (connector) {
                  connect({ connector });
                }
              }}
              disabled={isConnecting}
              className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all shadow-sm bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-slate-950 shadow-emerald-500/20 shadow-lg disabled:opacity-50 cursor-pointer"
            >
              <Wallet className="w-4 h-4" />
              <span>{isConnecting ? "Connecting..." : "Connect Wallet"}</span>
            </button>
          )
        ) : (
          <div className="h-9 w-28 bg-slate-800/60 rounded-xl animate-pulse" />
        )}
      </div>
    </header>
  );
}

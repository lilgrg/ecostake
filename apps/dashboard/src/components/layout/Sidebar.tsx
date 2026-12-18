"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Vote,
  TreePine,
  Bot,
  Vault,
  Database,
  ShieldCheck,
  Flame,
} from "lucide-react";

export function Sidebar() {
  const pathname = usePathname();

  const links = [
    { name: "Overview", href: "/", icon: LayoutDashboard },
    { name: "Governance", href: "/governance", icon: Vote },
    { name: "Ecological Projects", href: "/projects", icon: TreePine },
    { name: "AI Agents", href: "/agents", icon: Bot },
    { name: "Treasury", href: "/treasury", icon: Vault },
    { name: "MRV Data Market", href: "/data", icon: Database },
  ];

  return (
    <aside className="w-64 bg-gray-950 text-slate-100 h-full flex flex-col border-r border-slate-800 shrink-0">
      {/* Brand Header */}
      <div className="p-6 border-b border-slate-800/80">
        <Link href="/" className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-600 flex items-center justify-center shadow-lg shadow-emerald-500/20">
            <Flame className="w-6 h-6 text-slate-950" />
          </div>
          <div>
            <span className="text-xl font-bold tracking-tight bg-gradient-to-r from-emerald-400 via-teal-300 to-emerald-200 bg-clip-text text-transparent">
              EcoStake
            </span>
            <span className="block text-[10px] uppercase font-semibold tracking-wider text-emerald-500/90">
              Protocol v2.0
            </span>
          </div>
        </Link>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 px-3 py-2">
          Core Protocol
        </div>
        {links.map((link) => {
          const Icon = link.icon;
          const isActive = pathname === link.href;
          return (
            <Link
              key={link.name}
              href={link.href}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-all ${
                isActive
                  ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 shadow-sm"
                  : "text-slate-400 hover:text-slate-100 hover:bg-slate-900"
              }`}
            >
              <Icon
                className={`w-4 h-4 ${isActive ? "text-emerald-400" : "text-slate-400"}`}
              />
              {link.name}
            </Link>
          );
        })}
      </nav>

      {/* Footer Network Badge */}
      <div className="p-4 border-t border-slate-800/80">
        <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3 flex items-center gap-3">
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-slate-200 truncate">
              Base Sepolia L2
            </p>
            <p className="text-[10px] text-emerald-400/80 flex items-center gap-1 font-mono">
              <ShieldCheck className="w-3 h-3 inline" /> Dynamic Fee Active
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
}

import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Sidebar } from "../components/layout/Sidebar";
import { Header } from "../components/layout/Header";
import { Web3Provider } from "../components/providers/Web3Provider";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "EcoStake Protocol — AI-Agent-Native Ecological Finance",
  description:
    "Dynamic deflationary token economics, autonomous agent staking, and on-chain MRV ecological impact funding.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body
        className={`${inter.className} bg-slate-900 text-slate-100 flex h-screen overflow-hidden antialiased`}
      >
        <Web3Provider>
          <Sidebar />
          <div className="flex-1 flex flex-col overflow-hidden">
            <Header />
            <main className="flex-1 overflow-x-hidden overflow-y-auto bg-gradient-to-b from-slate-900 via-slate-900 to-slate-950 p-6 md:p-8">
              {children}
            </main>
          </div>
        </Web3Provider>
      </body>
    </html>
  );
}

import {
  createPublicClient,
  http,
  type PublicClient,
  type WalletClient,
  type Chain,
  type Address,
} from "viem";
import { baseSepolia } from "viem/chains";
import { ADDRESSES, CHAIN_CONFIG } from "./utils/constants";
import { EcoTokenModule } from "./token/EcoToken";
import { BurnControllerModule } from "./token/BurnController";
import { AgentRegistryModule } from "./agents/AgentRegistry";
import { AgentWallet } from "./agents/AgentWallet";
import { GovernorModule } from "./governance/Governor";
import { TreasuryModule } from "./treasury/Treasury";
import { MRVClient } from "./mrv/MRVClient";
import { DataMarketplace } from "./mrv/DataMarketplace";

export interface EcoStakeClientConfig {
  /** Chain ID to connect to */
  chainId?: number;
  /** Custom RPC URL (overrides default) */
  rpcUrl?: string;
  /** Custom chain definition */
  chain?: Chain;
  /** Optional WalletClient for executing write transactions */
  walletClient?: WalletClient;
  /** Custom contract addresses override */
  addresses?: (typeof ADDRESSES)[number];
}

/**
 * EcoStakeClient — Main entry point for interacting with the EcoStake Protocol.
 *
 * Provides typed access to all protocol modules:
 * - `token` — EcoToken transfer, burn, and supply tracking
 * - `burnController` — Dynamic fee rate queries and tier info
 * - `agents` — Agent registration, staking, leveling, and reputation
 * - `governor` — Governance proposals, voting, and delegation
 * - `treasury` — Treasury balance, proposals, and policy verification
 * - `mrv` — On-chain ecological impact attestations
 * - `marketplace` — Ecological data catalog and purchasing
 */
export class EcoStakeClient {
  public readonly publicClient: PublicClient;
  public readonly walletClient?: WalletClient;
  public readonly chainId: number;
  public readonly addresses: (typeof ADDRESSES)[number];

  public readonly token: EcoTokenModule;
  public readonly burnController: BurnControllerModule;
  public readonly agents: AgentRegistryModule;
  public readonly governor: GovernorModule;
  public readonly treasury: TreasuryModule;
  public readonly mrv: MRVClient;
  public readonly marketplace: DataMarketplace;

  constructor(config: EcoStakeClientConfig = {}) {
    const chainId = config.chainId ?? CHAIN_CONFIG.defaultChainId;
    this.chainId = chainId;

    const rpcUrl =
      config.rpcUrl ??
      CHAIN_CONFIG.rpcUrls[chainId as keyof typeof CHAIN_CONFIG.rpcUrls];

    if (!rpcUrl) {
      throw new Error(`No RPC URL configured for chain ${chainId}`);
    }

    this.publicClient = createPublicClient({
      chain: config.chain ?? baseSepolia,
      transport: http(rpcUrl),
    }) as PublicClient;

    this.walletClient = config.walletClient;

    const addrs = config.addresses ?? ADDRESSES[chainId];
    if (!addrs) {
      throw new Error(`No contract addresses configured for chain ${chainId}`);
    }
    if (addrs.ecoToken === "0x0000000000000000000000000000000000000000") {
      console.warn(
        `[EcoStakeClient] Contract addresses for chain ${chainId} are placeholder zeros. ` +
          `Pass custom addresses or deploy contracts to update ADDRESSES in constants.ts.`,
      );
    }
    this.addresses = addrs;

    // Initialize all modules
    this.token = new EcoTokenModule(
      this.publicClient,
      this.addresses.ecoToken,
      this.walletClient,
    );

    this.burnController = new BurnControllerModule(
      this.publicClient,
      this.addresses.burnController,
      this.walletClient,
    );

    this.agents = new AgentRegistryModule(
      this.publicClient,
      this.addresses.agentRegistry,
      this.walletClient,
    );

    this.governor = new GovernorModule(
      this.publicClient,
      this.addresses.governor,
      this.walletClient,
    );

    this.treasury = new TreasuryModule(
      this.publicClient,
      this.addresses.treasury,
      this.addresses.treasuryPolicy,
      this.walletClient,
    );

    this.mrv = new MRVClient(
      this.publicClient,
      this.addresses.mrvOracle,
      this.walletClient,
    );

    this.marketplace = new DataMarketplace();
  }

  /**
   * Create an autonomous AgentWallet instance
   */
  createAgentWallet(
    walletClient: WalletClient,
    operatorAddress?: Address,
  ): AgentWallet {
    return new AgentWallet({
      publicClient: this.publicClient,
      walletClient,
      tokenAddress: this.addresses.ecoToken,
      operatorAddress,
    });
  }

  /**
   * Get the contract addresses for the current chain
   */
  getAddresses() {
    return this.addresses;
  }
}

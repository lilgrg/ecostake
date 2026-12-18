import type { PublicClient, WalletClient, Address, Hash, Account } from "viem";
import { SessionKey, type SessionKeyPermissions } from "./SessionKey";
import { EcoTokenABI } from "../contracts/abis";

export interface AgentWalletConfig {
  publicClient: PublicClient;
  walletClient: WalletClient;
  tokenAddress: Address;
  operatorAddress?: Address;
}

/**
 * AgentWallet — Manage AI agent wallets, session keys, spending limits, and transaction signing
 */
export class AgentWallet {
  public readonly publicClient: PublicClient;
  public readonly walletClient: WalletClient;
  public readonly tokenAddress: Address;
  public readonly operatorAddress?: Address;

  private _sessionKeys: Map<string, SessionKey> = new Map();

  constructor(config: AgentWalletConfig) {
    this.publicClient = config.publicClient;
    this.walletClient = config.walletClient;
    this.tokenAddress = config.tokenAddress;
    this.operatorAddress = config.operatorAddress;
  }

  /** Agent wallet address */
  get address(): Address {
    if (!this.walletClient.account) {
      throw new Error("No account connected to wallet client");
    }
    return this.walletClient.account.address;
  }

  /** Get ECO token balance */
  async getBalance(): Promise<bigint> {
    return this.publicClient.readContract({
      address: this.tokenAddress,
      abi: EcoTokenABI,
      functionName: "balanceOf",
      args: [this.address],
    });
  }

  /** Get native ETH balance */
  async getNativeBalance(): Promise<bigint> {
    return this.publicClient.getBalance({
      address: this.address,
    });
  }

  /** Create a scoped session key */
  createSessionKey(
    keyId: string,
    permissions: SessionKeyPermissions,
  ): SessionKey {
    const key = new SessionKey(keyId, permissions);
    this._sessionKeys.set(keyId, key);
    return key;
  }

  /** Get an existing session key */
  getSessionKey(keyId: string): SessionKey | undefined {
    return this._sessionKeys.get(keyId);
  }

  /** Revoke a session key */
  revokeSessionKey(keyId: string): boolean {
    const key = this._sessionKeys.get(keyId);
    if (key) {
      key.revoke();
      return true;
    }
    return false;
  }

  /** Transfer ECO using a session key validation check */
  async transferWithSessionKey(
    sessionKeyId: string,
    to: Address,
    amount: bigint,
  ): Promise<Hash> {
    const sessionKey = this._sessionKeys.get(sessionKeyId);
    if (!sessionKey) {
      throw new Error(`Session key ${sessionKeyId} not found`);
    }

    sessionKey.recordSpend(amount, this.tokenAddress);

    if (!this.walletClient.account) {
      throw new Error("No account connected to wallet client");
    }

    return this.walletClient.writeContract({
      address: this.tokenAddress,
      abi: EcoTokenABI,
      functionName: "transfer",
      args: [to, amount],
      account: this.walletClient.account,
      chain: this.walletClient.chain,
    });
  }
}

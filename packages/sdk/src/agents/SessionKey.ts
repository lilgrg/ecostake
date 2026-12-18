import type { Address } from "viem";

export interface SessionKeyPermissions {
  /** Allowed target contract addresses */
  allowedContracts: Address[];
  /** Maximum ECO spending cap */
  spendingCap: bigint;
  /** Expiration timestamp in seconds */
  validUntil: number;
}

/**
 * SessionKey — Manage temporary scoped permissions and spending limits for AI agents
 */
export class SessionKey {
  public readonly keyId: string;
  public readonly permissions: SessionKeyPermissions;
  private _spentAmount: bigint = 0n;
  private _revoked: boolean = false;

  constructor(keyId: string, permissions: SessionKeyPermissions) {
    this.keyId = keyId;
    this.permissions = permissions;
  }

  /** Check if the session key is currently valid */
  isValid(): boolean {
    if (this._revoked) return false;
    const now = Math.floor(Date.now() / 1000);
    if (now > this.permissions.validUntil) return false;
    if (this._spentAmount >= this.permissions.spendingCap) return false;
    return true;
  }

  /** Total amount spent using this session key */
  get spentAmount(): bigint {
    return this._spentAmount;
  }

  /** Remaining spendable amount under the cap */
  get remainingCap(): bigint {
    if (this._spentAmount >= this.permissions.spendingCap) return 0n;
    return this.permissions.spendingCap - this._spentAmount;
  }

  /** Record a spend against the session key spending cap */
  recordSpend(amount: bigint, target: Address): void {
    if (!this.isValid()) {
      throw new Error(`Session key ${this.keyId} is expired or invalid`);
    }
    if (this.permissions.allowedContracts.length > 0) {
      const allowed = this.permissions.allowedContracts.some(
        (addr) => addr.toLowerCase() === target.toLowerCase(),
      );
      if (!allowed) {
        throw new Error(
          `Target ${target} is not in session key allowed contracts`,
        );
      }
    }
    if (this._spentAmount + amount > this.permissions.spendingCap) {
      throw new Error(
        `Spending amount ${amount} exceeds remaining cap ${this.remainingCap}`,
      );
    }
    this._spentAmount += amount;
  }

  /** Revoke the session key */
  revoke(): void {
    this._revoked = true;
  }
}

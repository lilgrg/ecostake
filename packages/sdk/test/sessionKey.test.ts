import { describe, it, expect } from "vitest";
import { SessionKey } from "../src/agents/SessionKey";

describe("SessionKey", () => {
  const allowedContract =
    "0x1111111111111111111111111111111111111111" as `0x${string}`;

  it("initializes and validates active session key", () => {
    const futureTime = Math.floor(Date.now() / 1000) + 3600; // 1 hour from now
    const key = new SessionKey("key-1", {
      allowedContracts: [allowedContract],
      spendingCap: 500n * 10n ** 18n,
      validUntil: futureTime,
    });

    expect(key.isValid()).toBe(true);
    expect(key.spentAmount).toBe(0n);
    expect(key.remainingCap).toBe(500n * 10n ** 18n);
  });

  it("tracks spending and enforces spending cap", () => {
    const futureTime = Math.floor(Date.now() / 1000) + 3600;
    const key = new SessionKey("key-2", {
      allowedContracts: [allowedContract],
      spendingCap: 100n * 10n ** 18n,
      validUntil: futureTime,
    });

    key.recordSpend(40n * 10n ** 18n, allowedContract);
    expect(key.spentAmount).toBe(40n * 10n ** 18n);
    expect(key.remainingCap).toBe(60n * 10n ** 18n);
    expect(key.isValid()).toBe(true);

    key.recordSpend(60n * 10n ** 18n, allowedContract);
    expect(key.remainingCap).toBe(0n);
    expect(key.isValid()).toBe(false); // Cap exhausted

    expect(() => key.recordSpend(1n, allowedContract)).toThrow(
      "expired or invalid",
    );
  });

  it("enforces allowed target contracts", () => {
    const futureTime = Math.floor(Date.now() / 1000) + 3600;
    const key = new SessionKey("key-3", {
      allowedContracts: [allowedContract],
      spendingCap: 100n * 10n ** 18n,
      validUntil: futureTime,
    });

    const unauthorizedTarget =
      "0x2222222222222222222222222222222222222222" as `0x${string}`;
    expect(() => key.recordSpend(10n, unauthorizedTarget)).toThrow(
      "not in session key allowed contracts",
    );
  });

  it("handles revocation", () => {
    const futureTime = Math.floor(Date.now() / 1000) + 3600;
    const key = new SessionKey("key-4", {
      allowedContracts: [],
      spendingCap: 100n * 10n ** 18n,
      validUntil: futureTime,
    });

    expect(key.isValid()).toBe(true);
    key.revoke();
    expect(key.isValid()).toBe(false);
  });
});

import { describe, it, expect } from "vitest";
import {
  formatECO,
  parseECO,
  calculateFee,
  bpsToPercent,
} from "../src/utils/helpers";
import { TOKEN } from "../src/utils/constants";

describe("SDK Helpers", () => {
  it("formats ECO token amounts correctly", () => {
    const weiAmount = 1250000000000000000000n; // 1250 ECO
    expect(formatECO(weiAmount)).toBe("1250.00");
    expect(formatECO(weiAmount, 0)).toBe("1250");
  });

  it("parses ECO token amounts correctly", () => {
    expect(parseECO("1000")).toBe(1000n * 10n ** 18n);
    expect(parseECO("0.5")).toBe(500000000000000000n);
  });

  it("calculates dynamic transfer fees with 50/50 split", () => {
    const amount = 10_000n * 10n ** 18n; // 10,000 ECO
    const feeRateBps = 25; // 0.25% (25 bps)

    const result = calculateFee(amount, feeRateBps);

    // Total fee = 10,000 * 0.0025 = 25 ECO
    // Burn (50%) = 12.5 ECO
    // Treasury (50%) = 12.5 ECO
    // Recipient = 9,975 ECO
    expect(result.burnAmount + result.treasuryAmount).toBe(25n * 10n ** 18n);
    expect(result.burnAmount).toBe(12500000000000000000n); // 12.5 ECO
    expect(result.treasuryAmount).toBe(12500000000000000000n);
    expect(result.recipientAmount).toBe(9975n * 10n ** 18n);
    expect(
      result.recipientAmount + result.burnAmount + result.treasuryAmount,
    ).toBe(amount);
  });

  it("converts basis points to percentage display", () => {
    expect(bpsToPercent(10)).toBe("0.10%");
    expect(bpsToPercent(25)).toBe("0.25%");
    expect(bpsToPercent(50)).toBe("0.50%");
  });

  it("defines token supply constants", () => {
    expect(TOKEN.NAME).toBe("EcoStake");
    expect(TOKEN.SYMBOL).toBe("ECO");
    expect(TOKEN.TOTAL_SUPPLY).toBe(1_000_000_000n * 10n ** 18n);
    expect(TOKEN.BURN_FLOOR).toBe(200_000_000n * 10n ** 18n);
  });
});

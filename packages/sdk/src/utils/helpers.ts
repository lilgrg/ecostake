import { formatUnits, parseUnits } from "viem";
import { TOKEN } from "./constants";

/** Format ECO token amount for display */
export function formatECO(amount: bigint, decimals: number = 2): string {
  return Number(formatUnits(amount, TOKEN.DECIMALS)).toFixed(decimals);
}

/** Parse a human-readable ECO amount to wei */
export function parseECO(amount: string): bigint {
  return parseUnits(amount, TOKEN.DECIMALS);
}

/** Calculate fee amount given a transfer amount and fee rate in bps */
export function calculateFee(
  amount: bigint,
  feeRateBps: number,
): { burnAmount: bigint; treasuryAmount: bigint; recipientAmount: bigint } {
  const totalFee = (amount * BigInt(feeRateBps)) / 10_000n;
  const burnAmount = totalFee / 2n;
  const treasuryAmount = totalFee - burnAmount;
  const recipientAmount = amount - totalFee;

  return { burnAmount, treasuryAmount, recipientAmount };
}

/** Convert basis points to percentage string */
export function bpsToPercent(bps: number): string {
  return (bps / 100).toFixed(2) + "%";
}

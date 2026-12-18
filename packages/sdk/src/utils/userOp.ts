/**
 * ERC-4337 Account Abstraction & Paymaster Helpers
 */

import { encodePacked, type Address, type Hex } from "viem";

export interface UserOperationData {
  sender: Address;
  nonce: bigint;
  initCode: Hex;
  callData: Hex;
  callGasLimit: bigint;
  verificationGasLimit: bigint;
  preVerificationGas: bigint;
  maxFeePerGas: bigint;
  maxPriorityFeePerGas: bigint;
  paymasterAndData: Hex;
  signature: Hex;
}

/**
 * Encodes paymaster address into paymasterAndData field for ERC-4337 UserOperations.
 */
export function buildPaymasterAndData(
  paymasterAddress: Address,
  extraData: Hex = "0x",
): Hex {
  if (extraData === "0x") {
    return paymasterAddress as Hex;
  }
  return encodePacked(["address", "bytes"], [paymasterAddress, extraData]);
}

/**
 * Standard Canonical EntryPoint Contract Addresses
 */
export const ENTRY_POINT_ADDRESSES = {
  V0_6: "0x5FF137D4b0FDCD49DcA30c7CF57E578a026d2789" as Address,
  V0_7: "0x0000000071727De22E5E9d8BAf0edAc6f37da032" as Address,
} as const;

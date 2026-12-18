/** Chain configuration for the oracle service */
export const ORACLE_CHAINS = {
  baseSepolia: {
    chainId: 84532,
    rpcUrl: process.env.BASE_SEPOLIA_RPC_URL ?? "https://sepolia.base.org",
    mrvOracleAddress: "0x0000000000000000000000000000000000000000", // Updated after deployment
  },
} as const;

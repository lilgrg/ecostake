import type { FeeTier } from "../types";

/** Supported chain IDs */
export const CHAIN_IDS = {
  LOCALHOST: 31337,
  BASE_MAINNET: 8453,
  BASE_SEPOLIA: 84532,
  ETHEREUM_MAINNET: 1,
  ETHEREUM_SEPOLIA: 11155111,
} as const;

/** Default chain configuration */
export const CHAIN_CONFIG = {
  defaultChainId: CHAIN_IDS.BASE_SEPOLIA,
  rpcUrls: {
    [CHAIN_IDS.LOCALHOST]: "http://127.0.0.1:8545",
    [CHAIN_IDS.BASE_SEPOLIA]: "https://sepolia.base.org",
    [CHAIN_IDS.BASE_MAINNET]: "https://mainnet.base.org",
  },
} as const;

/**
 * Contract addresses per chain.
 */
export const ADDRESSES: Record<
  number,
  {
    ecoToken: `0x${string}`;
    burnController: `0x${string}`;
    treasury: `0x${string}`;
    treasuryPolicy: `0x${string}`;
    agentRegistry: `0x${string}`;
    agentInsurance: `0x${string}`;
    projectRegistry: `0x${string}`;
    mrvOracle: `0x${string}`;
    staking: `0x${string}`;
    paymaster: `0x${string}`;
    governor: `0x${string}`;
    humanOverride: `0x${string}`;
    vesting: `0x${string}`;
  }
> = {
  [CHAIN_IDS.LOCALHOST]: {
    ecoToken: "0xc5a5C42992dECbae36851359345FE25997F5C42d",
    burnController: "0x09635F643e140090A9A8Dcd712eD6285858ceBef",
    treasury: "0xE6E340D132b5f46d1e472DebcD681B2aBc16e57E",
    treasuryPolicy: "0x84eA74d481Ee0A5332c457a4d796187F6Ba67fEB",
    humanOverride: "0x1613beB3B2C4f22Ee086B2b38C1476A3cE7f78E8",
    agentInsurance: "0x851356ae760d987E095750cCeb3bC6014560891C",
    agentRegistry: "0xf5059a5D33d5853360D16C683c16e67980206f36",
    paymaster: "0x95401dc811bb5740090279Ba06cfA8fcF6113778",
    projectRegistry: "0x998abeb3E57409262aE5b751f60747921B33613E",
    mrvOracle: "0x70e0bA845a1A0F2DA3359C97E0285013525FFC49",
    staking: "0x99bbA657f2BbC93c02D617f8bA121cB8Fc104Acf",
    vesting: "0x0E801D84Fa97b50751Dbf25036d067dCf18858bF",
    governor: "0x9d4454B023096f34B160D6B654540c56A1F81688",
  },
  [CHAIN_IDS.BASE_SEPOLIA]: {
    ecoToken: "0x760d22687ef51f45e2f1e954ec19a6ce2ecdadd6",
    burnController: "0x2be7082084a2d9ef41fd41c1f33971ba1d37d295",
    treasury: "0xb41df0710fffda9783a93e33a3f04ff0b583cf10",
    treasuryPolicy: "0x9f01b5dee45a6a7b8d4c484d2a6973eca3a058da",
    agentRegistry: "0xf0be4469639903f185cd710dcdbde038e5bd95a2",
    agentInsurance: "0xfd26d257a2f7af57a9d5a483c3c9885cf73f31ca",
    projectRegistry: "0x33f1a1aad627a71dcded0686a2ce4c08b772fb13",
    mrvOracle: "0x33009affe0252979e93bf8d754e3605e55e171cf",
    staking: "0x5165616c757545fc88fa9ef1cfa94d20faeb0c5a",
    paymaster: "0x5334f37cb84a8ef33f4220bb3e4d6d4588ef1a3e",
    governor: "0x275394866522c7056ded8acc48009440aa2abb60",
    humanOverride: "0xcde6bf0bc36d2bf55d15afeb1b1b14ea311c9948",
    vesting: "0xc150be7a0fad3860704bcfa37a844d073ed5dd3a",
  },
};

/** Token constants */
export const TOKEN = {
  NAME: "EcoStake",
  SYMBOL: "ECO",
  DECIMALS: 18,
  TOTAL_SUPPLY: 1_000_000_000n * 10n ** 18n,
  BURN_FLOOR: 200_000_000n * 10n ** 18n,
} as const;

/** Default fee tiers */
export const FEE_TIERS: FeeTier[] = [
  { minDailyTxCount: 0n, maxDailyTxCount: 10_000n, feeRateBps: 10 },
  { minDailyTxCount: 10_000n, maxDailyTxCount: 100_000n, feeRateBps: 25 },
  { minDailyTxCount: 100_000n, maxDailyTxCount: 1_000_000n, feeRateBps: 40 },
  {
    minDailyTxCount: 1_000_000n,
    maxDailyTxCount: BigInt(2) ** BigInt(256) - 1n,
    feeRateBps: 50,
  },
];

/** Agent level requirements */
export const AGENT_LEVELS = {
  OBSERVER: { stake: 0n, reputation: 0n },
  WORKER: { stake: 1_000n * 10n ** 18n, reputation: 0n },
  DELEGATE: { stake: 10_000n * 10n ** 18n, reputation: 80n },
  STEWARD: { stake: 50_000n * 10n ** 18n, reputation: 95n },
} as const;

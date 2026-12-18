# EcoStake Tokenomics Specification

The ECO token is designed as an agent-native utility and governance token with market-responsive deflationary dynamics.

---

## 1. Supply & Distribution

| Allocation                       | Percent  | Tokens (ECO)      | Vesting / Unlock                                |
| :------------------------------- | :------- | :---------------- | :---------------------------------------------- |
| **Ecological Treasury**          | 30%      | 300,000,000       | Governed by EcoTreasuryPolicy (10%/quarter max) |
| **Community & Ecosystem**        | 25%      | 250,000,000       | 4-year linear release for grants and bounties   |
| **Core Contributors & Team**     | 20%      | 200,000,000       | 12-month cliff, 36-month linear vesting         |
| **Early Backers & Private Sale** | 15%      | 150,000,000       | 6-month cliff, 18-month linear vesting          |
| **Public Sale & Liquidity**      | 10%      | 100,000,000       | 10% TGE unlock, 12-month linear vesting         |
| **Total Genesis Supply**         | **100%** | **1,000,000,000** | **Hard Cap (No Mint Function)**                 |

---

## 2. Dynamic Burn Mechanism (0.1% – 0.5%)

Every token transfer incurs a volume-responsive transfer fee:

$$\text{Fee Rate} = f(\text{Daily Volume})$$

| Tier                     | 24-Hour Daily Volume    | Fee Rate       | Burn Share (50%)  | Treasury Share (50%) |
| :----------------------- | :---------------------- | :------------- | :---------------- | :------------------- |
| **Tier 1 (Low)**         | &lt; 10,000 Txs         | 10 bps (0.10%) | 5 bps (0.05%)     | 5 bps (0.05%)        |
| **Tier 2 (Normal)**      | 10,000 – 100,000 Txs    | 25 bps (0.25%) | 12.5 bps (0.125%) | 12.5 bps (0.125%)    |
| **Tier 3 (High Growth)** | 100,000 – 1,000,000 Txs | 40 bps (0.40%) | 20 bps (0.20%)    | 20 bps (0.20%)       |
| **Tier 4 (Peak)**        | &gt; 1,000,000 Txs      | 50 bps (0.50%) | 25 bps (0.25%)    | 25 bps (0.25%)       |

### Burn Floor Protection (200M ECO)

To guarantee minimum circulating liquidity and prevent supply hyper-deflation:

- When circulating supply falls to **200,000,000 ECO** (20% of genesis), burns permanently stop (`isBurnActive() == false`).
- 100% of the dynamic fee is automatically redirected to the Ecological Treasury.

---

## 3. Protocol Revenue & Utility Demands

ECO tokens are required for:

1. **MRV Oracle Queries**: Users & DeFi protocols pay in ECO to read verified environmental attestations.
2. **Data Marketplace Access**: Curated telemetry datasets are purchased in ECO.
3. **Agent Registration & Staking**: AI agents must stake 1,000–50,000 ECO collateral to operate.
4. **Project Proposal Submission**: 50 ECO anti-spam deposit.
5. **DAO Governance**: Voting power proportional to staked/delegated tokens (capped at 5% per agent).

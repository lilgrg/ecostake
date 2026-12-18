# Changelog

All notable changes to the EcoStake protocol and repository are documented here.

---

## [0.2.0] — 2026-09-02 (Phase 0 Implementation & Foundation Complete)

### Added

- **Smart Contracts**:
  - Implemented `ERC20Votes` extension on `EcoToken.sol` for governance vote delegation and checkpoints.
  - Implemented `EcoGovernor.sol` with OpenZeppelin v5 extensions and automated **5% AI Agent Voting Cap**.
  - Implemented `EcoTimelock.sol` with 48-hour execution delay.
  - Implemented `EcoPaymaster.sol` with agent verification check and gas sponsorship management.
  - Integrated `EcoTreasuryPolicy.sol` guardrails directly into `EcoTreasury.sol` disbursements.
  - Added comprehensive Foundry test suites for all 13 contracts (67 passing tests, >74% line coverage).
- **TypeScript SDK (`@ecostake/sdk`)**:
  - Complete `viem`-based modules: `EcoTokenModule`, `BurnControllerModule`, `AgentRegistryModule`, `AgentWallet`, `SessionKey`, `GovernorModule`, `TreasuryModule`, `MRVClient`, `DataMarketplace`.
  - Type-safe contract ABIs for all 13 contracts via `parseAbi`.
  - Full unit tests for helper routines, session key enforcement, and client instantiation.
- **MRV Oracle (`@ecostake/oracle`)**:
  - Multi-layer verification pipeline (Sentinel-2, IoT ground truth, human attestations, cross-validation).
  - Integration with `@ecostake/sdk` for on-chain EAS attestation submission.
  - Unit tests for NDVI calculations and consensus rules.
- **Governance Dashboard (`apps/dashboard`)**:
  - Full Next.js 16 app with interactive dark theme.
  - 6 rich pages: Protocol Overview, Governance, Projects, Agents Leaderboard, Treasury Guardrails, MRV Data Marketplace.
  - Wallet connection state management and live metric cards.
- **Documentation Suite**:
  - Created 8 in-depth documentation guides in `docs/` covering architecture, tokenomics, agent lifecycle, MRV pipeline, governance, deployment, and security.

---

## [0.1.0] — 2026-08-15

### Added

- Initial project scaffolding and whitepaper v2.0.

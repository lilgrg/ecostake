# EcoStake Governance & Telemetry Dashboard

Interactive Next.js 16 (Turbopack) frontend for the EcoStake Protocol.

---

## 1. Overview & Current Status

This dashboard is a **high-fidelity Phase 0 prototype** featuring:

- Live dynamic burn tier visualizer (4 tiers, rolling daily tx volume simulation).
- EcoDAO governance proposal voting interface & Human Override Council status widget.
- Ecological project registry with quality gate verification checklists.
- AI Agent economy directory with 4-level graduated autonomy (Observer $\to$ Steward).
- Ecological Treasury spending guardrails tracker (10% quarterly / 2% per-project caps).
- MRV Data Marketplace with H3 spatial indexing dataset search.

> **Note on Data & Connectivity**: In this initial Phase 0 milestone, protocol statistics and dataset listings are rendered with curated seed data. Complete Wagmi v2 / RainbowKit wallet provider integration and live contract queries via `@ecostake/sdk` are scheduled for the Phase 1 testnet integration milestone.

---

## 2. Development & Scripts

```bash
# Run local dev server
pnpm dev

# Build production bundle
pnpm build

# Start production server
pnpm start
```

---

## 3. Architecture

- **Framework**: Next.js 16.3 (Turbopack) with App Router.
- **Styling**: Tailwind CSS v4 with dark mode design system.
- **Icons**: Lucide React.
- **Protocol SDK**: `@ecostake/sdk` workspace package.

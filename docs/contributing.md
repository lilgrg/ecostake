# Contributing to EcoStake

We welcome contributions from environmental scientists, Solidity developers, AI engineers, and community stewards.

---

## 1. Monorepo Structure

```
├── packages/
│   ├── contracts/     # Foundry smart contracts suite
│   ├── sdk/           # TypeScript viem SDK (@ecostake/sdk)
│   └── oracle/        # Multi-layer MRV service (@ecostake/oracle)
├── apps/
│   └── dashboard/     # Next.js 16 governance & telemetry dashboard
├── docs/              # Protocol specifications & guides
└── deploy/            # Network deployment configs & addresses
```

---

## 2. Local Setup & Testing

```bash
# Install dependencies
pnpm install

# Run contract tests
cd packages/contracts && forge test

# Run SDK & Oracle tests
pnpm test

# Build Next.js Dashboard
pnpm build
```

---

## 3. Pull Request Guidelines

1. Ensure all Foundry tests pass (`forge test`).
2. Add unit tests for any new SDK or Oracle features.
3. Verify that the Next.js dashboard compiles cleanly (`pnpm --filter dashboard build`).
4. Follow conventional commit messages (`feat:`, `fix:`, `docs:`, `test:`).

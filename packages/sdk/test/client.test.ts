import { describe, it, expect } from "vitest";
import { EcoStakeClient } from "../src/client";
import { CHAIN_IDS } from "../src/utils/constants";

describe("EcoStakeClient", () => {
  it("initializes on default Base Sepolia chain with all modules", () => {
    const client = new EcoStakeClient({
      chainId: CHAIN_IDS.BASE_SEPOLIA,
    });

    expect(client.chainId).toBe(CHAIN_IDS.BASE_SEPOLIA);
    expect(client.publicClient).toBeDefined();
    expect(client.token).toBeDefined();
    expect(client.burnController).toBeDefined();
    expect(client.agents).toBeDefined();
    expect(client.governor).toBeDefined();
    expect(client.treasury).toBeDefined();
    expect(client.mrv).toBeDefined();
    expect(client.marketplace).toBeDefined();
  });

  it("exposes configured contract addresses", () => {
    const client = new EcoStakeClient({
      chainId: CHAIN_IDS.BASE_SEPOLIA,
    });

    const addresses = client.getAddresses();
    expect(addresses).toBeDefined();
    expect(addresses.ecoToken).toBeDefined();
    expect(addresses.agentRegistry).toBeDefined();
  });
});

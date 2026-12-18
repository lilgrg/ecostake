import { describe, it, expect } from "vitest";
import { DataMarketplace } from "../src/mrv/DataMarketplace";

describe("DataMarketplace", () => {
  it("initializes with default seed datasets", () => {
    const market = new DataMarketplace();
    const datasets = market.listDatasets();

    expect(datasets.length).toBeGreaterThan(0);
    expect(datasets[0].id).toBe("ds-amazon-ndvi-2026");
    expect(datasets[0].category).toBe("satellite");
  });

  it("adds and retrieves datasets by ID", () => {
    const market = new DataMarketplace();

    market.addDataset({
      id: "ds-indonesia-peatland",
      title: "Indonesian Peatland Soil Moisture Logs",
      category: "soil",
      geoLocation: "8828308282fffff",
      dataURI: "ipfs://bafybeisoilpeatland2026",
      priceECO: 25n * 10n ** 18n,
      seller: "0x3333333333333333333333333333333333333333",
      verified: true,
    });

    const ds = market.getDataset("ds-indonesia-peatland");
    expect(ds).toBeDefined();
    expect(ds?.category).toBe("soil");
    expect(ds?.priceECO).toBe(25n * 10n ** 18n);
  });
});

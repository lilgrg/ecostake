import type { Address } from "viem";

export interface EnvironmentalDataset {
  id: string;
  title: string;
  category: "satellite" | "iot" | "acoustic" | "biodiversity" | "soil";
  geoLocation: string;
  dataURI: string;
  priceECO: bigint;
  seller: Address;
  verified: boolean;
}

/**
 * DataMarketplace — Browse, list, and purchase curated ecological datasets using ECO tokens
 */
export class DataMarketplace {
  private _datasets: Map<string, EnvironmentalDataset> = new Map();

  constructor() {
    // Seed initial dataset catalog
    this.addDataset({
      id: "ds-amazon-ndvi-2026",
      title: "Amazon Canopy NDVI Time-Series (2025-2026)",
      category: "satellite",
      geoLocation: "8828308281fffff",
      dataURI:
        "ipfs://bafybeigdyrzt5sfp7udm7hu76uh7y26nf3efuylqabf3oclgtqy55fbzdi",
      priceECO: 50n * 10n ** 18n,
      seller: "0x0000000000000000000000000000000000000000",
      verified: true,
    });
  }

  /** List all available datasets */
  listDatasets(): EnvironmentalDataset[] {
    return Array.from(this._datasets.values());
  }

  /** Get dataset by ID */
  getDataset(id: string): EnvironmentalDataset | undefined {
    return this._datasets.get(id);
  }

  /** Add dataset to marketplace */
  addDataset(dataset: EnvironmentalDataset): void {
    this._datasets.set(dataset.id, dataset);
  }
}

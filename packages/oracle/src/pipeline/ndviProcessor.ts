/**
 * NDVI Processor — Calculates Normalized Difference Vegetation Index from satellite bands
 */

export interface NDVIResult {
  ndvi: number; // -1 to 1 (higher = more vegetation)
  classification: "barren" | "sparse" | "moderate" | "dense" | "very_dense";
}

export class NDVIProcessor {
  /**
   * Calculate NDVI from NIR and Red band values
   * NDVI = (NIR - Red) / (NIR + Red)
   */
  calculate(nir: number, red: number): NDVIResult {
    if (nir + red === 0) {
      return { ndvi: 0, classification: "barren" };
    }

    const ndvi = (nir - red) / (nir + red);

    return {
      ndvi: Math.round(ndvi * 1000) / 1000,
      classification: this.classify(ndvi),
    };
  }

  private classify(ndvi: number): NDVIResult["classification"] {
    if (ndvi < 0.1) return "barren";
    if (ndvi < 0.3) return "sparse";
    if (ndvi < 0.5) return "moderate";
    if (ndvi < 0.7) return "dense";
    return "very_dense";
  }
}

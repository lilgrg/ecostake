/**
 * Human Attestation Adapter
 * Ingests attestations from local community validators and NGO field officers
 */

export interface HumanAttestation {
  attestorAddress: string;
  projectId: string;
  evidenceType: "photo" | "video" | "report";
  evidenceURI: string; // IPFS CID
  geoLocation: string;
  timestamp: Date;
  notes: string;
}

export class HumanAttestationAdapter {
  /**
   * Fetch human attestations for a project
   */
  async fetchAttestations(projectId: string): Promise<HumanAttestation[]> {
    // TODO: Implement attestation ingestion from:
    // - Mobile app submissions
    // - Web portal uploads
    // - IPFS pinned evidence

    console.warn("[Human] No attestations configured — returning mock data");
    return [
      {
        attestorAddress: "0x1234567890123456789012345678901234567890",
        projectId,
        evidenceType: "photo",
        evidenceURI: "ipfs://QmMockEvidenceHash123",
        geoLocation: "8a2a100dec9ffff", // H3 index
        timestamp: new Date(),
        notes: "Reforestation progress visible — 200+ saplings planted",
      },
    ];
  }
}

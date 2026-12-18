// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title IEcoMRVOracle
 * @notice Interface for the MRV (Measurement, Reporting & Verification) oracle
 */
interface IEcoMRVOracle {
    struct Attestation {
        bytes32 projectId;
        string impactCategory;
        string metricName;
        uint256 metricValue;
        string metricUnit;
        uint8 confidenceScore;
        string geoLocation;
        uint256 timestamp;
        address[] verifierAgents;
        string[] evidenceURIs;
    }

    event AttestationCreated(bytes32 indexed projectId, bytes32 indexed attestationId, uint8 confidenceScore);
    event QueryFeeUpdated(uint256 oldFee, uint256 newFee);
    event QueryPaid(address indexed caller, uint256 remainingCredits);

    function queryFee() external view returns (uint256);
    function submitAttestation(Attestation calldata attestation) external returns (bytes32);
    function getAttestation(bytes32 attestationId) external view returns (Attestation memory);
    function queryAttestation(bytes32 attestationId) external returns (Attestation memory);
    function getProjectAttestations(bytes32 projectId) external view returns (bytes32[] memory);
}

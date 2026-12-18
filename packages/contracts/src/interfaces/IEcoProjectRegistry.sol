// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title IEcoProjectRegistry
 * @notice Interface for ecological project proposals, curation, and lifecycle
 */
interface IEcoProjectRegistry {
    enum ProjectStatus {
        Proposed,
        UnderReview,
        Approved,
        Funded,
        Active,
        Completed,
        Failed,
        Rejected
    }

    struct Project {
        uint256 id;
        address proposer;
        string metadataURI;
        ProjectStatus status;
        uint256 requestedAmount;
        uint256 fundedAmount;
        uint256 createdAt;
    }

    event ProjectProposed(uint256 indexed projectId, address indexed proposer, uint256 requestedAmount);
    event ProjectStatusChanged(uint256 indexed projectId, ProjectStatus oldStatus, ProjectStatus newStatus);
    event ProjectFunded(uint256 indexed projectId, uint256 trancheAmount);

    function proposalFee() external view returns (uint256);
    function proposeProject(uint256 requestedAmount, string calldata metadataURI) external returns (uint256);
    function getProject(uint256 projectId) external view returns (Project memory);
    function totalProjects() external view returns (uint256);
}

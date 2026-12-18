// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title IEcoTreasury
 * @notice Interface for the ecological treasury — accumulates and disburses funds
 */
interface IEcoTreasury {
    enum ProposalStatus {
        Pending,
        Approved,
        Rejected,
        Funded,
        Completed,
        Failed
    }

    struct FundingProposal {
        uint256 id;
        address proposer;
        address recipient;
        uint256 amount;
        string metadataURI;
        ProposalStatus status;
        uint256 createdAt;
        uint256 fundedAt;
    }

    event FundsReceived(address indexed from, uint256 amount);
    event ProposalCreated(uint256 indexed proposalId, address indexed proposer, uint256 amount);
    event ProposalFunded(uint256 indexed proposalId, address indexed recipient, uint256 amount);
    event ProposalStatusChanged(uint256 indexed proposalId, ProposalStatus status);

    function totalReceived() external view returns (uint256);
    function totalDisbursed() external view returns (uint256);
    function balance() external view returns (uint256);
    function createProposal(address recipient, uint256 amount, string calldata metadataURI) external returns (uint256);
    function fundProposal(uint256 proposalId) external;
    function getProposal(uint256 proposalId) external view returns (FundingProposal memory);
}

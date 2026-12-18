// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {IEcoTreasury} from "../interfaces/IEcoTreasury.sol";
import {IEcoTreasuryPolicy} from "../interfaces/IEcoTreasuryPolicy.sol";

/**
 * @title EcoTreasury
 * @author EcoStake Protocol
 * @notice Ecological treasury — accumulates ECO from transaction fees and disburses to verified projects.
 * @dev Spending is governed by EcoTreasuryPolicy (quarterly caps, per-project caps).
 *      Disbursements require governance approval via EcoGovernor.
 */
contract EcoTreasury is IEcoTreasury, Pausable, Ownable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    IERC20 public immutable ecoToken;
    address public policyContract;

    uint256 private _totalReceived;
    uint256 private _totalDisbursed;
    uint256 private _proposalCounter;

    mapping(uint256 => FundingProposal) private _proposals;

    constructor(address initialOwner, address ecoTokenAddr) Ownable(initialOwner) {
        require(ecoTokenAddr != address(0), "EcoTreasury: zero token");
        ecoToken = IERC20(ecoTokenAddr);
    }

    /// @notice Receive ECO into the treasury (called by EcoToken fee mechanism)
    function receiveFunds(uint256 amount) external whenNotPaused nonReentrant {
        ecoToken.safeTransferFrom(msg.sender, address(this), amount);
        _totalReceived += amount;
        emit FundsReceived(msg.sender, amount);
    }

    function totalReceived() external view override returns (uint256) {
        return _totalReceived;
    }

    function totalDisbursed() external view override returns (uint256) {
        return _totalDisbursed;
    }

    function balance() external view override returns (uint256) {
        return ecoToken.balanceOf(address(this));
    }

    function createProposal(
        address recipient,
        uint256 amount,
        string calldata metadataURI
    )
        external
        override
        onlyOwner
        returns (uint256)
    {
        require(recipient != address(0), "EcoTreasury: zero recipient");
        require(amount > 0, "EcoTreasury: zero amount");

        _proposalCounter++;
        _proposals[_proposalCounter] = FundingProposal({
            id: _proposalCounter,
            proposer: msg.sender,
            recipient: recipient,
            amount: amount,
            metadataURI: metadataURI,
            status: ProposalStatus.Pending,
            createdAt: block.timestamp,
            fundedAt: 0
        });
        emit ProposalCreated(_proposalCounter, msg.sender, amount);
        return _proposalCounter;
    }

    function fundProposal(uint256 proposalId) external override onlyOwner whenNotPaused nonReentrant {
        FundingProposal storage proposal = _proposals[proposalId];
        require(proposal.id != 0, "EcoTreasury: invalid proposal");
        require(proposal.status == ProposalStatus.Approved, "EcoTreasury: not approved");

        // Check and enforce EcoTreasuryPolicy spending limits if configured
        if (policyContract != address(0)) {
            uint256 currentBalance = ecoToken.balanceOf(address(this));
            require(
                IEcoTreasuryPolicy(policyContract).checkDisbursement(proposal.amount, currentBalance),
                "EcoTreasury: exceeds policy spending limits"
            );
            IEcoTreasuryPolicy(policyContract).recordDisbursement(proposal.amount);
        }

        proposal.status = ProposalStatus.Funded;
        proposal.fundedAt = block.timestamp;
        _totalDisbursed += proposal.amount;

        ecoToken.safeTransfer(proposal.recipient, proposal.amount);
        emit ProposalFunded(proposalId, proposal.recipient, proposal.amount);
    }

    function getProposal(uint256 proposalId) external view override returns (FundingProposal memory) {
        require(_proposals[proposalId].id != 0, "EcoTreasury: invalid proposal");
        return _proposals[proposalId];
    }

    function approveProposal(uint256 proposalId) external onlyOwner {
        FundingProposal storage proposal = _proposals[proposalId];
        require(proposal.id != 0, "EcoTreasury: invalid proposal");
        require(proposal.status == ProposalStatus.Pending, "EcoTreasury: not pending");
        proposal.status = ProposalStatus.Approved;
        emit ProposalStatusChanged(proposalId, ProposalStatus.Approved);
    }

    function rejectProposal(uint256 proposalId) external onlyOwner {
        FundingProposal storage proposal = _proposals[proposalId];
        require(proposal.id != 0, "EcoTreasury: invalid proposal");
        require(proposal.status == ProposalStatus.Pending, "EcoTreasury: not pending");
        proposal.status = ProposalStatus.Rejected;
        emit ProposalStatusChanged(proposalId, ProposalStatus.Rejected);
    }

    function setPolicyContract(address policy) external onlyOwner {
        policyContract = policy;
    }

    /// @notice Pause treasury operations (governance only)
    function pause() external onlyOwner {
        _pause();
    }

    /// @notice Unpause treasury operations (governance only)
    function unpause() external onlyOwner {
        _unpause();
    }
}

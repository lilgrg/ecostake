// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {IEcoProjectRegistry} from "../interfaces/IEcoProjectRegistry.sol";

/**
 * @title EcoProjectRegistry
 * @author EcoStake Protocol
 * @notice Registry for ecological project proposals, quality gates, and lifecycle management.
 */
contract EcoProjectRegistry is IEcoProjectRegistry, Ownable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    IERC20 public immutable ecoToken;
    uint256 private _proposalFee;
    uint256 private _projectCounter;

    mapping(uint256 => Project) private _projects;

    constructor(address initialOwner, address ecoTokenAddr, uint256 proposalFeeAmount) Ownable(initialOwner) {
        ecoToken = IERC20(ecoTokenAddr);
        _proposalFee = proposalFeeAmount;
    }

    function proposalFee() external view override returns (uint256) {
        return _proposalFee;
    }

    function proposeProject(
        uint256 requestedAmount,
        string calldata metadataURI
    )
        external
        override
        nonReentrant
        returns (uint256)
    {
        // Collect proposal fee in ECO (anti-spam)
        if (_proposalFee > 0) {
            ecoToken.safeTransferFrom(msg.sender, address(this), _proposalFee);
        }

        _projectCounter++;
        _projects[_projectCounter] = Project({
            id: _projectCounter,
            proposer: msg.sender,
            metadataURI: metadataURI,
            status: ProjectStatus.Proposed,
            requestedAmount: requestedAmount,
            fundedAmount: 0,
            createdAt: block.timestamp
        });

        emit ProjectProposed(_projectCounter, msg.sender, requestedAmount);
        return _projectCounter;
    }

    function getProject(uint256 projectId) external view override returns (Project memory) {
        require(_projects[projectId].id != 0, "EcoProjectRegistry: invalid project");
        return _projects[projectId];
    }

    function totalProjects() external view override returns (uint256) {
        return _projectCounter;
    }

    function updateProjectStatus(uint256 projectId, ProjectStatus newStatus) external onlyOwner {
        Project storage project = _projects[projectId];
        require(project.id != 0, "EcoProjectRegistry: invalid project");
        ProjectStatus oldStatus = project.status;
        project.status = newStatus;
        emit ProjectStatusChanged(projectId, oldStatus, newStatus);
    }

    function setProposalFee(uint256 newFee) external onlyOwner {
        _proposalFee = newFee;
    }
}

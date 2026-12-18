// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title EcoAgentInsurance
 * @author EcoStake Protocol
 * @notice Agent Insurance Pool — funded by initial allocation + 5% of agent rewards.
 *         Claims require 5/7 Human Override Council vote.
 */
contract EcoAgentInsurance is Ownable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    IERC20 public immutable ecoToken;
    address public humanOverrideCouncil;

    uint256 public totalDeposited;
    uint256 public totalClaimed;

    struct Claim {
        uint256 id;
        address claimant;
        uint256 amount;
        string reason;
        bool approved;
        bool paid;
    }

    uint256 private _claimCounter;
    mapping(uint256 => Claim) public claims;

    event Deposited(address indexed from, uint256 amount);
    event ClaimSubmitted(uint256 indexed claimId, address indexed claimant, uint256 amount);
    event ClaimApproved(uint256 indexed claimId);
    event ClaimPaid(uint256 indexed claimId, uint256 amount);

    constructor(address initialOwner, address ecoTokenAddr, address councilAddr) Ownable(initialOwner) {
        ecoToken = IERC20(ecoTokenAddr);
        humanOverrideCouncil = councilAddr;
    }

    function deposit(uint256 amount) external nonReentrant {
        ecoToken.safeTransferFrom(msg.sender, address(this), amount);
        totalDeposited += amount;
        emit Deposited(msg.sender, amount);
    }

    function submitClaim(uint256 amount, string calldata reason) external returns (uint256) {
        _claimCounter++;
        claims[_claimCounter] = Claim({
            id: _claimCounter, claimant: msg.sender, amount: amount, reason: reason, approved: false, paid: false
        });
        emit ClaimSubmitted(_claimCounter, msg.sender, amount);
        return _claimCounter;
    }

    function approveClaim(uint256 claimId) external {
        require(msg.sender == humanOverrideCouncil, "EcoAgentInsurance: not council");
        Claim storage claim = claims[claimId];
        require(claim.id != 0, "EcoAgentInsurance: invalid claim");
        require(!claim.approved, "EcoAgentInsurance: already approved");
        claim.approved = true;
        emit ClaimApproved(claimId);
    }

    function payClaim(uint256 claimId) external nonReentrant {
        Claim storage claim = claims[claimId];
        require(claim.approved, "EcoAgentInsurance: not approved");
        require(!claim.paid, "EcoAgentInsurance: already paid");

        claim.paid = true;
        totalClaimed += claim.amount;
        ecoToken.safeTransfer(claim.claimant, claim.amount);
        emit ClaimPaid(claimId, claim.amount);
    }

    function balance() external view returns (uint256) {
        return ecoToken.balanceOf(address(this));
    }

    function setCouncil(address newCouncil) external onlyOwner {
        humanOverrideCouncil = newCouncil;
    }
}

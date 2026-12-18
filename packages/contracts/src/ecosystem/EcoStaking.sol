// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title EcoStaking
 * @author EcoStake Protocol
 * @notice Stake ECO to validate ecological impact or back project proposals.
 */
contract EcoStaking is Ownable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    IERC20 public immutable ecoToken;

    struct StakeInfo {
        uint256 amount;
        uint256 stakedAt;
        uint256 projectId; // 0 = general staking, > 0 = project-specific
    }

    mapping(address => StakeInfo[]) public stakes;
    uint256 public totalStaked;

    event Staked(address indexed staker, uint256 amount, uint256 projectId);
    event Unstaked(address indexed staker, uint256 amount, uint256 stakeIndex);

    constructor(address initialOwner, address ecoTokenAddr) Ownable(initialOwner) {
        ecoToken = IERC20(ecoTokenAddr);
    }

    function stakeFor(uint256 amount, uint256 projectId) external nonReentrant {
        require(amount > 0, "EcoStaking: zero amount");
        ecoToken.safeTransferFrom(msg.sender, address(this), amount);

        stakes[msg.sender].push(StakeInfo({amount: amount, stakedAt: block.timestamp, projectId: projectId}));
        totalStaked += amount;

        emit Staked(msg.sender, amount, projectId);
    }

    function unstake(uint256 stakeIndex) external nonReentrant {
        require(stakeIndex < stakes[msg.sender].length, "EcoStaking: invalid index");
        StakeInfo memory info = stakes[msg.sender][stakeIndex];

        totalStaked -= info.amount;

        // Move last element to deleted position
        stakes[msg.sender][stakeIndex] = stakes[msg.sender][stakes[msg.sender].length - 1];
        stakes[msg.sender].pop();

        ecoToken.safeTransfer(msg.sender, info.amount);
        emit Unstaked(msg.sender, info.amount, stakeIndex);
    }

    function getStakes(address staker) external view returns (StakeInfo[] memory) {
        return stakes[staker];
    }
}

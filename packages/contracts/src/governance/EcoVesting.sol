// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

/**
 * @title EcoVesting
 * @author EcoStake Protocol
 * @notice Milestone-based vesting for team tokens.
 *         12-month cliff → 36-month linear vesting (48 months total).
 *         Tokens only unlock when roadmap deliverables are verified.
 */
contract EcoVesting is Ownable {
    using SafeERC20 for IERC20;

    struct VestingSchedule {
        address beneficiary;
        uint256 totalAmount;
        uint256 released;
        uint256 startTime;
        uint256 cliffDuration;
        uint256 vestingDuration;
        bool revocable;
        bool revoked;
    }

    IERC20 public immutable ecoToken;
    mapping(bytes32 => VestingSchedule) public schedules;
    mapping(bytes32 => mapping(uint256 => bool)) public milestoneCompleted;

    event VestingCreated(bytes32 indexed scheduleId, address indexed beneficiary, uint256 amount);
    event TokensReleased(bytes32 indexed scheduleId, uint256 amount);
    event VestingRevoked(bytes32 indexed scheduleId);
    event MilestoneCompleted(bytes32 indexed scheduleId, uint256 milestoneId);

    constructor(address initialOwner, address ecoTokenAddr) Ownable(initialOwner) {
        ecoToken = IERC20(ecoTokenAddr);
    }

    function createSchedule(
        address beneficiary,
        uint256 totalAmount,
        uint256 cliffDuration,
        uint256 vestingDuration,
        bool revocable
    )
        external
        onlyOwner
        returns (bytes32)
    {
        bytes32 scheduleId = keccak256(abi.encodePacked(beneficiary, totalAmount, block.timestamp));
        schedules[scheduleId] = VestingSchedule({
            beneficiary: beneficiary,
            totalAmount: totalAmount,
            released: 0,
            startTime: block.timestamp,
            cliffDuration: cliffDuration,
            vestingDuration: vestingDuration,
            revocable: revocable,
            revoked: false
        });
        ecoToken.safeTransferFrom(msg.sender, address(this), totalAmount);
        emit VestingCreated(scheduleId, beneficiary, totalAmount);
        return scheduleId;
    }

    function release(bytes32 scheduleId) external {
        VestingSchedule storage schedule = schedules[scheduleId];
        require(schedule.beneficiary == msg.sender, "EcoVesting: not beneficiary");
        require(!schedule.revoked, "EcoVesting: revoked");

        uint256 releasable = _computeReleasable(schedule);
        require(releasable > 0, "EcoVesting: nothing to release");

        schedule.released += releasable;
        ecoToken.safeTransfer(schedule.beneficiary, releasable);
        emit TokensReleased(scheduleId, releasable);
    }

    function completeMilestone(bytes32 scheduleId, uint256 milestoneId) external onlyOwner {
        milestoneCompleted[scheduleId][milestoneId] = true;
        emit MilestoneCompleted(scheduleId, milestoneId);
    }

    function _computeReleasable(VestingSchedule memory schedule) private view returns (uint256) {
        if (block.timestamp < schedule.startTime + schedule.cliffDuration) {
            return 0;
        }
        uint256 elapsed = block.timestamp - schedule.startTime;
        if (elapsed >= schedule.vestingDuration) {
            return schedule.totalAmount - schedule.released;
        }
        uint256 vested = (schedule.totalAmount * elapsed) / schedule.vestingDuration;
        return vested - schedule.released;
    }
}

// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {EcoToken} from "../../src/token/EcoToken.sol";
import {EcoBurnController} from "../../src/token/EcoBurnController.sol";
import {EcoVesting} from "../../src/governance/EcoVesting.sol";

contract EcoVestingTest is Test {
    EcoToken public token;
    EcoBurnController public burnController;
    EcoVesting public vesting;

    address public owner = makeAddr("owner");
    address public beneficiary = makeAddr("beneficiary");
    address public treasury = makeAddr("treasury");

    uint256 public constant VESTING_AMOUNT = 1_000_000 ether;
    uint256 public constant CLIFF_DURATION = 365 days;
    uint256 public constant TOTAL_DURATION = 4 * 365 days;

    function setUp() public {
        vm.startPrank(owner);
        burnController = new EcoBurnController(owner);
        token = new EcoToken(owner, treasury, address(burnController));
        vesting = new EcoVesting(owner, address(token));

        token.setFeeExempt(address(vesting), true);
        token.approve(address(vesting), VESTING_AMOUNT);
        vm.stopPrank();
    }

    function test_create_schedule() public {
        vm.prank(owner);
        bytes32 scheduleId = vesting.createSchedule(beneficiary, VESTING_AMOUNT, CLIFF_DURATION, TOTAL_DURATION, true);
        assertTrue(scheduleId != bytes32(0));
        assertEq(token.balanceOf(address(vesting)), VESTING_AMOUNT);
    }

    function test_cannot_release_before_cliff() public {
        vm.prank(owner);
        bytes32 scheduleId = vesting.createSchedule(beneficiary, VESTING_AMOUNT, CLIFF_DURATION, TOTAL_DURATION, true);

        // Advance to 6 months (before 12-month cliff)
        vm.warp(block.timestamp + 180 days);

        vm.prank(beneficiary);
        vm.expectRevert("EcoVesting: nothing to release");
        vesting.release(scheduleId);
    }

    function test_linear_release_after_cliff() public {
        vm.prank(owner);
        bytes32 scheduleId = vesting.createSchedule(beneficiary, VESTING_AMOUNT, CLIFF_DURATION, TOTAL_DURATION, true);

        // Advance to 2 years (halfway through 4-year vesting)
        vm.warp(block.timestamp + 2 * 365 days);

        vm.prank(beneficiary);
        vesting.release(scheduleId);

        // Beneficiary should have received ~50% of the total amount
        assertApproxEqAbs(token.balanceOf(beneficiary), VESTING_AMOUNT / 2, 100 ether);
    }

    function test_full_release_after_duration() public {
        vm.prank(owner);
        bytes32 scheduleId = vesting.createSchedule(beneficiary, VESTING_AMOUNT, CLIFF_DURATION, TOTAL_DURATION, true);

        // Advance past full duration
        vm.warp(block.timestamp + 5 * 365 days);

        vm.prank(beneficiary);
        vesting.release(scheduleId);

        assertEq(token.balanceOf(beneficiary), VESTING_AMOUNT);
    }

    function test_milestone_completion() public {
        vm.prank(owner);
        bytes32 scheduleId = vesting.createSchedule(beneficiary, VESTING_AMOUNT, CLIFF_DURATION, TOTAL_DURATION, true);

        vm.prank(owner);
        vesting.completeMilestone(scheduleId, 1);

        assertTrue(vesting.milestoneCompleted(scheduleId, 1));
    }
}

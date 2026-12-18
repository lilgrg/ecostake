// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {EcoTreasuryPolicy} from "../../src/treasury/EcoTreasuryPolicy.sol";

contract EcoTreasuryPolicyTest is Test {
    EcoTreasuryPolicy public policy;
    address public owner = makeAddr("owner");
    address public treasury = makeAddr("treasury");

    function setUp() public {
        vm.prank(owner);
        policy = new EcoTreasuryPolicy(owner);
        vm.prank(owner);
        policy.setTreasury(treasury);
    }

    function test_default_caps() public view {
        assertEq(policy.quarterlyCapBps(), 1000); // 10%
        assertEq(policy.projectCapBps(), 200); // 2%
    }

    function test_checkDisbursement_limits() public view {
        uint256 treasuryBalance = 1_000_000 ether;

        // 1.5% is within both project cap (2%) and quarterly cap (10%)
        assertTrue(policy.checkDisbursement(15_000 ether, treasuryBalance));

        // 2.5% exceeds project cap (2% = 20,000 ether)
        assertFalse(policy.checkDisbursement(25_000 ether, treasuryBalance));
    }

    function test_quarterly_cap_accumulation() public {
        uint256 treasuryBalance = 1_000_000 ether;

        // Record 5% disbursement
        vm.prank(treasury);
        policy.recordDisbursement(50_000 ether);
        assertEq(policy.currentQuarterDisbursed(), 50_000 ether);

        // Additional 4% is within remaining 5%
        assertTrue(policy.checkDisbursement(20_000 ether, treasuryBalance));

        // Additional 6% would exceed total quarterly 10%
        assertFalse(policy.checkDisbursement(60_000 ether, treasuryBalance));

        // Fast forward 90 days (new quarter) -> counter resets
        vm.warp(block.timestamp + 91 days);
        assertEq(policy.currentQuarterDisbursed(), 0);
    }

    function test_recordDisbursement_nonTreasuryReverts() public {
        vm.prank(owner);
        vm.expectRevert("EcoTreasuryPolicy: not authorized");
        policy.recordDisbursement(10_000 ether);

        vm.prank(makeAddr("stranger"));
        vm.expectRevert("EcoTreasuryPolicy: not authorized");
        policy.recordDisbursement(10_000 ether);
    }
}

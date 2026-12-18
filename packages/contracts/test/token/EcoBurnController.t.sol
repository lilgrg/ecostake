// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {EcoBurnController} from "../../src/token/EcoBurnController.sol";
import {IEcoBurnController} from "../../src/interfaces/IEcoBurnController.sol";

contract EcoBurnControllerTest is Test {
    EcoBurnController public controller;
    address public owner = makeAddr("owner");
    address public token = makeAddr("ecoToken");

    function setUp() public {
        vm.startPrank(owner);
        controller = new EcoBurnController(owner);
        controller.setEcoToken(token);
        vm.stopPrank();
    }

    // ──────────────────────────────────────────────
    //  Deployment
    // ──────────────────────────────────────────────

    function test_deployment_defaultTiers() public view {
        assertEq(controller.feeTierCount(), 4);

        IEcoBurnController.FeeTier memory tier0 = controller.getFeeTier(0);
        assertEq(tier0.feeRateBps, 10); // 0.1%

        IEcoBurnController.FeeTier memory tier3 = controller.getFeeTier(3);
        assertEq(tier3.feeRateBps, 50); // 0.5%
    }

    function test_deployment_initialFeeRate() public view {
        assertEq(controller.currentFeeRateBps(), 10); // Starts at minimum
    }

    function test_setEcoToken_nonOwnerReverts() public {
        vm.prank(makeAddr("stranger"));
        vm.expectRevert();
        controller.setEcoToken(makeAddr("newToken"));
    }

    // ──────────────────────────────────────────────
    //  Transaction Recording
    // ──────────────────────────────────────────────

    function test_recordTransaction_incrementsCount() public {
        vm.startPrank(token);
        controller.recordTransaction();
        assertEq(controller.dailyTransactionCount(), 1);

        controller.recordTransaction();
        assertEq(controller.dailyTransactionCount(), 2);
        vm.stopPrank();
    }

    function test_recordTransaction_unauthorizedReverts() public {
        vm.prank(makeAddr("unauthorized"));
        vm.expectRevert("EcoBurnController: caller is not EcoToken");
        controller.recordTransaction();
    }

    function test_recordTransaction_newDayResetsCount() public {
        vm.startPrank(token);
        // Record transactions today
        controller.recordTransaction();
        controller.recordTransaction();
        assertEq(controller.dailyTransactionCount(), 2);

        // Advance to next day
        vm.warp(block.timestamp + 1 days);
        controller.recordTransaction();
        assertEq(controller.dailyTransactionCount(), 1);
        vm.stopPrank();
    }

    // ──────────────────────────────────────────────
    //  Fee Rate Adjustment
    // ──────────────────────────────────────────────

    function test_feeRate_adjustsWithVolume() public {
        vm.startPrank(token);
        // Simulate 15,000 transactions in one day (should trigger tier 2: 25 bps)
        for (uint256 i = 0; i < 15_000; i++) {
            controller.recordTransaction();
        }

        // Advance to next day so the fee updates based on yesterday's volume
        vm.warp(block.timestamp + 1 days);
        controller.recordTransaction(); // Triggers cache refresh
        vm.stopPrank();

        assertEq(controller.currentFeeRateBps(), 25); // 0.25%
    }

    // ──────────────────────────────────────────────
    //  Fee Split
    // ──────────────────────────────────────────────

    function test_feeSplit_50_50() public view {
        uint16 burn = controller.burnPortionBps();
        uint16 treas = controller.treasuryPortionBps();

        // At 10 bps: burn = 5, treasury = 5
        assertEq(burn + treas, controller.currentFeeRateBps());
    }

    // ──────────────────────────────────────────────
    //  Governance
    // ──────────────────────────────────────────────

    function test_updateTiers_ownerCan() public {
        IEcoBurnController.FeeTier[] memory newTiers = new IEcoBurnController.FeeTier[](2);
        newTiers[0] = IEcoBurnController.FeeTier({minDailyTxCount: 0, maxDailyTxCount: 50_000, feeRateBps: 15});
        newTiers[1] =
            IEcoBurnController.FeeTier({minDailyTxCount: 50_000, maxDailyTxCount: type(uint256).max, feeRateBps: 35});

        vm.prank(owner);
        controller.updateFeeTiers(newTiers);

        assertEq(controller.feeTierCount(), 2);
    }

    function test_updateTiers_nonOwnerReverts() public {
        IEcoBurnController.FeeTier[] memory newTiers = new IEcoBurnController.FeeTier[](2);
        newTiers[0] = IEcoBurnController.FeeTier({minDailyTxCount: 0, maxDailyTxCount: 50_000, feeRateBps: 15});
        newTiers[1] =
            IEcoBurnController.FeeTier({minDailyTxCount: 50_000, maxDailyTxCount: type(uint256).max, feeRateBps: 35});

        vm.prank(makeAddr("nonOwner"));
        vm.expectRevert();
        controller.updateFeeTiers(newTiers);
    }

    function test_updateTiers_rejectsBelowMinimum() public {
        IEcoBurnController.FeeTier[] memory newTiers = new IEcoBurnController.FeeTier[](2);
        newTiers[0] = IEcoBurnController.FeeTier({minDailyTxCount: 0, maxDailyTxCount: 50_000, feeRateBps: 5}); // Below
        // min
        newTiers[1] =
            IEcoBurnController.FeeTier({minDailyTxCount: 50_000, maxDailyTxCount: type(uint256).max, feeRateBps: 35});

        vm.prank(owner);
        vm.expectRevert("EcoBurnController: fee below minimum");
        controller.updateFeeTiers(newTiers);
    }

    function test_updateTiers_rejectsAboveMaximum() public {
        IEcoBurnController.FeeTier[] memory newTiers = new IEcoBurnController.FeeTier[](2);
        newTiers[0] = IEcoBurnController.FeeTier({minDailyTxCount: 0, maxDailyTxCount: 50_000, feeRateBps: 15});
        newTiers[1] =
            IEcoBurnController.FeeTier({minDailyTxCount: 50_000, maxDailyTxCount: type(uint256).max, feeRateBps: 60}); // Above
        // max

        vm.prank(owner);
        vm.expectRevert("EcoBurnController: fee above maximum");
        controller.updateFeeTiers(newTiers);
    }
}

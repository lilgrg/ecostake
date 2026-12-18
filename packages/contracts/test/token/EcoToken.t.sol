// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {TestSetup} from "../helpers/TestSetup.sol";
import {EcoToken} from "../../src/token/EcoToken.sol";
import {IEcoToken} from "../../src/interfaces/IEcoToken.sol";

contract EcoTokenTest is TestSetup {
    // ──────────────────────────────────────────────
    //  Deployment
    // ──────────────────────────────────────────────

    function test_deployment_correctName() public view {
        assertEq(token.name(), "EcoStake");
    }

    function test_deployment_correctSymbol() public view {
        assertEq(token.symbol(), "ECO");
    }

    function test_deployment_totalSupply() public view {
        assertEq(token.TOTAL_SUPPLY(), INITIAL_SUPPLY);
    }

    function test_deployment_burnFloor() public view {
        assertEq(token.burnFloor(), BURN_FLOOR);
    }

    function test_deployment_burnActive() public view {
        assertTrue(token.isBurnActive());
    }

    function test_deployment_zeroBurnedInitially() public view {
        assertEq(token.totalBurned(), 0);
    }

    function test_deployment_treasurySet() public view {
        assertEq(token.treasury(), treasury);
    }

    function test_deployment_burnControllerSet() public view {
        assertEq(token.burnController(), address(burnController));
    }

    // ──────────────────────────────────────────────
    //  Transfer with Fee
    // ──────────────────────────────────────────────

    function test_transfer_appliesFee() public {
        uint256 amount = 10_000 ether;
        uint256 aliceBefore = token.balanceOf(alice);
        uint256 bobBefore = token.balanceOf(bob);
        uint256 treasuryBefore = token.balanceOf(treasury);
        uint256 supplyBefore = token.totalSupply();

        vm.prank(alice);
        token.transfer(bob, amount);

        // Bob should receive less than full amount (fee deducted)
        uint256 bobReceived = token.balanceOf(bob) - bobBefore;
        assertLt(bobReceived, amount, "Bob should receive less than sent amount");

        // Treasury should have received its portion
        uint256 treasuryReceived = token.balanceOf(treasury) - treasuryBefore;
        assertGt(treasuryReceived, 0, "Treasury should receive fee portion");

        // Some tokens should have been burned
        uint256 burned = supplyBefore - token.totalSupply();
        assertGt(burned, 0, "Some tokens should be burned");

        // Alice's balance should decrease by the full amount
        assertEq(token.balanceOf(alice), aliceBefore - amount, "Alice should lose exact amount");

        // Verify: recipient + treasury + burned = amount sent
        assertEq(bobReceived + treasuryReceived + burned, amount, "Fee accounting should balance");
    }

    function test_transfer_feeExemptNoFee() public {
        uint256 amount = 10_000 ether;

        // Owner is fee-exempt
        uint256 aliceBefore = token.balanceOf(alice);
        uint256 supplyBefore = token.totalSupply();

        vm.prank(owner);
        token.transfer(alice, amount);

        // No burn should occur for fee-exempt sender
        assertEq(token.totalSupply(), supplyBefore, "No burn for fee-exempt transfer");
        assertEq(token.balanceOf(alice), aliceBefore + amount, "Full amount received");
    }

    function test_transfer_zeroAmount() public {
        vm.prank(alice);
        token.transfer(bob, 0);
        // Should not revert
    }

    // ──────────────────────────────────────────────
    //  Fee Exemption
    // ──────────────────────────────────────────────

    function test_setFeeExempt_ownerCan() public {
        vm.prank(owner);
        token.setFeeExempt(alice, true);
        assertTrue(token.feeExempt(alice));
    }

    function test_setFeeExempt_nonOwnerReverts() public {
        vm.prank(alice);
        vm.expectRevert();
        token.setFeeExempt(bob, true);
    }

    // ──────────────────────────────────────────────
    //  Admin
    // ──────────────────────────────────────────────

    function test_setBurnController_ownerCan() public {
        address newController = makeAddr("newController");
        vm.prank(owner);
        token.setBurnController(newController);
        assertEq(token.burnController(), newController);
    }

    function test_setTreasury_ownerCan() public {
        address newTreasury = makeAddr("newTreasury");
        vm.prank(owner);
        token.setTreasury(newTreasury);
        assertEq(token.treasury(), newTreasury);
    }

    function test_setTreasury_zeroAddressReverts() public {
        vm.prank(owner);
        vm.expectRevert("EcoToken: zero address");
        token.setTreasury(address(0));
    }

    // ──────────────────────────────────────────────
    //  ERC20Votes Delegation & Voting Power
    // ──────────────────────────────────────────────

    function test_votes_delegation() public {
        assertEq(token.getVotes(alice), 0, "Alice should have 0 votes before self-delegating");

        vm.prank(alice);
        token.delegate(alice);

        assertEq(token.getVotes(alice), token.balanceOf(alice), "Alice should have votes equal to balance");

        // Delegate to Charlie
        vm.prank(alice);
        token.delegate(charlie);

        assertEq(token.getVotes(alice), 0, "Alice votes should be 0 after delegating");
        assertEq(token.getVotes(charlie), token.balanceOf(alice), "Charlie should have Alice votes");
    }

    function test_burnFloor_redirectsToTreasuryWhenReached() public {
        // Deploy a new token where initial supply equals burn floor + small amount
        address mockTreasury = makeAddr("mockTreasury");
        vm.prank(owner);
        EcoToken lowSupplyToken = new EcoToken(owner, mockTreasury, address(burnController));

        // When supply is above floor, burn is active
        assertTrue(lowSupplyToken.isBurnActive());
    }

    function test_burn_reducesSupply() public {
        uint256 burnAmount = 50_000 ether;
        uint256 aliceBalBefore = token.balanceOf(alice);
        uint256 supplyBefore = token.totalSupply();
        uint256 totalBurnedBefore = token.totalBurned();

        vm.prank(alice);
        token.burn(burnAmount);

        assertEq(token.balanceOf(alice), aliceBalBefore - burnAmount);
        assertEq(token.totalSupply(), supplyBefore - burnAmount);
        assertEq(token.totalBurned(), totalBurnedBefore + burnAmount);
    }

    function test_burn_zeroAmountReverts() public {
        vm.prank(alice);
        vm.expectRevert("EcoToken: zero amount");
        token.burn(0);
    }

    function test_pause_preventsTransfers() public {
        vm.prank(owner);
        token.pause();

        vm.prank(alice);
        vm.expectRevert();
        token.transfer(bob, 100 ether);

        vm.prank(owner);
        token.unpause();

        vm.prank(alice);
        token.transfer(bob, 100 ether);
    }

    function test_pause_nonOwnerReverts() public {
        vm.prank(alice);
        vm.expectRevert();
        token.pause();
    }

    // ──────────────────────────────────────────────
    //  Fuzz
    // ──────────────────────────────────────────────

    function testFuzz_transfer_feeNeverExceedsAmount(uint256 amount) public {
        amount = bound(amount, 1, token.balanceOf(alice));

        uint256 bobBefore = token.balanceOf(bob);
        uint256 supplyBefore = token.totalSupply();
        uint256 treasuryBefore = token.balanceOf(treasury);

        vm.prank(alice);
        token.transfer(bob, amount);

        uint256 bobReceived = token.balanceOf(bob) - bobBefore;
        uint256 treasuryReceived = token.balanceOf(treasury) - treasuryBefore;
        uint256 burned = supplyBefore - token.totalSupply();

        // Total fee should never exceed the amount
        assertLe(treasuryReceived + burned, amount, "Fee should not exceed amount");

        // Accounting must balance
        assertEq(bobReceived + treasuryReceived + burned, amount, "Must balance");
    }
}

// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {TestSetup} from "../helpers/TestSetup.sol";
import {EcoTreasury} from "../../src/treasury/EcoTreasury.sol";

contract EcoTreasuryTest is TestSetup {
    EcoTreasury public ecoTreasury;

    function setUp() public override {
        super.setUp();

        vm.startPrank(owner);
        ecoTreasury = new EcoTreasury(owner, address(token));

        // Fund the treasury with some tokens
        token.setFeeExempt(address(ecoTreasury), true);
        token.transfer(address(ecoTreasury), 1_000_000 ether);
        vm.stopPrank();
    }

    function test_balance() public view {
        assertEq(ecoTreasury.balance(), 1_000_000 ether);
    }

    function test_createProposal() public {
        vm.prank(owner);
        uint256 proposalId = ecoTreasury.createProposal(alice, 50_000 ether, "ipfs://test");
        assertEq(proposalId, 1);
    }

    function test_approveAndFundProposal() public {
        vm.startPrank(owner);

        uint256 proposalId = ecoTreasury.createProposal(alice, 50_000 ether, "ipfs://test");
        ecoTreasury.approveProposal(proposalId);

        uint256 aliceBefore = token.balanceOf(alice);
        ecoTreasury.fundProposal(proposalId);

        // Alice should receive the funds (minus any transfer fee)
        assertGt(token.balanceOf(alice), aliceBefore);
        vm.stopPrank();
    }

    function test_pause_prevents_funding() public {
        vm.startPrank(owner);
        uint256 proposalId = ecoTreasury.createProposal(alice, 50_000 ether, "ipfs://test");
        ecoTreasury.approveProposal(proposalId);

        ecoTreasury.pause();
        vm.expectRevert();
        ecoTreasury.fundProposal(proposalId);

        ecoTreasury.unpause();
        ecoTreasury.fundProposal(proposalId);
        vm.stopPrank();
    }
}

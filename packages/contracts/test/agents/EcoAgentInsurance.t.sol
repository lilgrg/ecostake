// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {EcoToken} from "../../src/token/EcoToken.sol";
import {EcoBurnController} from "../../src/token/EcoBurnController.sol";
import {EcoAgentInsurance} from "../../src/agents/EcoAgentInsurance.sol";

contract EcoAgentInsuranceTest is Test {
    EcoToken public token;
    EcoBurnController public burnController;
    EcoAgentInsurance public insurance;

    address public owner = makeAddr("owner");
    address public treasury = makeAddr("treasury");
    address public council = makeAddr("council");
    address public claimant = makeAddr("claimant");

    function setUp() public {
        vm.startPrank(owner);
        burnController = new EcoBurnController(owner);
        token = new EcoToken(owner, treasury, address(burnController));
        insurance = new EcoAgentInsurance(owner, address(token), council);

        token.setFeeExempt(address(insurance), true);
        token.transfer(owner, 100_000 ether);
        token.approve(address(insurance), 100_000 ether);
        insurance.deposit(50_000 ether);
        vm.stopPrank();
    }

    function test_deposit_and_balance() public view {
        assertEq(insurance.totalDeposited(), 50_000 ether);
        assertEq(insurance.balance(), 50_000 ether);
    }

    function test_submit_approve_and_pay_claim() public {
        vm.prank(claimant);
        uint256 claimId = insurance.submitClaim(10_000 ether, "Oracle outage compensation");
        assertEq(claimId, 1);

        // Claim must be approved by council
        vm.prank(claimant);
        vm.expectRevert("EcoAgentInsurance: not council");
        insurance.approveClaim(claimId);

        vm.prank(council);
        insurance.approveClaim(claimId);

        uint256 claimantBefore = token.balanceOf(claimant);
        insurance.payClaim(claimId);

        assertEq(token.balanceOf(claimant), claimantBefore + 10_000 ether);
        assertEq(insurance.totalClaimed(), 10_000 ether);
    }
}

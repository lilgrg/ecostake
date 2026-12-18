// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {EcoStaking} from "../../src/ecosystem/EcoStaking.sol";
import {EcoToken} from "../../src/token/EcoToken.sol";
import {EcoBurnController} from "../../src/token/EcoBurnController.sol";

contract EcoStakingTest is Test {
    EcoStaking public staking;
    EcoToken public token;
    EcoBurnController public burnController;

    address public owner = makeAddr("owner");
    address public staker1 = makeAddr("staker1");

    function setUp() public {
        vm.startPrank(owner);
        burnController = new EcoBurnController(owner);
        token = new EcoToken(owner, makeAddr("treasury"), address(burnController));
        staking = new EcoStaking(owner, address(token));

        token.setFeeExempt(address(staking), true);
        token.transfer(staker1, 10_000 ether);
        vm.stopPrank();
    }

    function test_stake_and_unstake() public {
        vm.startPrank(staker1);
        token.approve(address(staking), 5000 ether);
        staking.stakeFor(3000 ether, 1); // Stake for project 1
        staking.stakeFor(2000 ether, 0); // General staking
        vm.stopPrank();

        assertEq(staking.totalStaked(), 5000 ether);
        EcoStaking.StakeInfo[] memory stakes = staking.getStakes(staker1);
        assertEq(stakes.length, 2);
        assertEq(stakes[0].amount, 3000 ether);
        assertEq(stakes[0].projectId, 1);
        assertEq(stakes[1].amount, 2000 ether);
        assertEq(stakes[1].projectId, 0);

        // Unstake first position
        vm.prank(staker1);
        staking.unstake(0);

        assertEq(staking.totalStaked(), 2000 ether);
        stakes = staking.getStakes(staker1);
        assertEq(stakes.length, 1);
    }
}

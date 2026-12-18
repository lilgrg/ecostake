// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {EcoToken} from "../../src/token/EcoToken.sol";
import {EcoBurnController} from "../../src/token/EcoBurnController.sol";

/**
 * @title TestSetup
 * @notice Shared test fixtures for EcoStake contract tests
 */
abstract contract TestSetup is Test {
    EcoToken public token;
    EcoBurnController public burnController;

    address public owner = makeAddr("owner");
    address public treasury = makeAddr("treasury");
    address public alice = makeAddr("alice");
    address public bob = makeAddr("bob");
    address public charlie = makeAddr("charlie");

    uint256 public constant INITIAL_SUPPLY = 1_000_000_000 ether;
    uint256 public constant BURN_FLOOR = 200_000_000 ether;

    function setUp() public virtual {
        vm.startPrank(owner);

        // Deploy burn controller
        burnController = new EcoBurnController(owner);

        // Deploy token
        token = new EcoToken(owner, treasury, address(burnController));
        burnController.setEcoToken(address(token));

        // Distribute tokens for testing
        token.transfer(alice, 10_000_000 ether);
        token.transfer(bob, 10_000_000 ether);
        token.transfer(charlie, 5_000_000 ether);

        vm.stopPrank();
    }
}

// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {EcoToken} from "../../../src/token/EcoToken.sol";
import {EcoBurnController} from "../../../src/token/EcoBurnController.sol";
import {EcoTreasury} from "../../../src/treasury/EcoTreasury.sol";
import {EcoTreasuryPolicy} from "../../../src/treasury/EcoTreasuryPolicy.sol";
import {EcoGovernor} from "../../../src/governance/EcoGovernor.sol";
import {EcoAgentRegistry} from "../../../src/agents/EcoAgentRegistry.sol";

/**
 * @title ProtocolHandler
 * @notice State transition handler for Foundry invariant fuzzing.
 *         Executes randomized transfers, burns, treasury requests, vote delegations,
 *         agent registrations, and time warps.
 */
contract ProtocolHandler is Test {
    EcoToken public immutable token;
    EcoBurnController public immutable burnController;
    EcoTreasury public immutable treasury;
    EcoTreasuryPolicy public immutable policy;
    EcoGovernor public immutable governor;
    EcoAgentRegistry public immutable registry;

    address[] public actors;
    mapping(address => bool) public isRegisteredAgent;

    uint256 public totalDisbursedByHandler;
    uint256 public totalBurnedByHandler;
    uint256 public constant MAX_WARP = 180 days;

    constructor(
        EcoToken _token,
        EcoBurnController _burnController,
        EcoTreasury _treasury,
        EcoTreasuryPolicy _policy,
        EcoGovernor _governor,
        EcoAgentRegistry _registry,
        address[] memory _actors
    ) {
        token = _token;
        burnController = _burnController;
        treasury = _treasury;
        policy = _policy;
        governor = _governor;
        registry = _registry;
        actors = _actors;
    }

    function getActorsCount() external view returns (uint256) {
        return actors.length;
    }

    /**
     * @notice Randomized transfer between actors triggering dynamic fees and burn floor logic
     */
    function transfer(uint256 fromSeed, uint256 toSeed, uint256 amountRaw) external {
        if (actors.length == 0) return;
        address from = actors[fromSeed % actors.length];
        address to = actors[toSeed % actors.length];
        if (from == to) return;

        uint256 balance = token.balanceOf(from);
        if (balance == 0) return;

        uint256 amount = (amountRaw % balance) + 1;

        vm.prank(from);
        try token.transfer(to, amount) {
        // Transfer succeeded
        }
            catch {
            // Handled safely
        }
    }

    /**
     * @notice Randomized direct burn from actor's balance
     */
    function directBurn(uint256 actorSeed, uint256 amountRaw) external {
        if (actors.length == 0) return;
        address actor = actors[actorSeed % actors.length];
        uint256 balance = token.balanceOf(actor);
        if (balance == 0) return;

        // Clamp burn to not intentionally revert from burn floor if we want to test limits
        uint256 currentSupply = token.totalSupply();
        uint256 floor = token.burnFloor();
        if (currentSupply <= floor) return; // Burn floor reached

        uint256 maxBurnable = currentSupply - floor;
        uint256 amount = amountRaw % (balance + 1);
        if (amount > maxBurnable) {
            amount = maxBurnable;
        }
        if (amount == 0) return;

        vm.prank(actor);
        try token.burn(amount) {
            totalBurnedByHandler += amount;
        } catch {
            // Handled
        }
    }

    /**
     * @notice Random disbursement attempt tested against EcoTreasuryPolicy
     */
    function disburse(uint256 amountRaw) external {
        uint256 treasuryBalance = token.balanceOf(address(treasury));
        if (treasuryBalance == 0) return;

        uint256 amount = (amountRaw % treasuryBalance) + 1;

        // Check if policy allows disbursement
        bool allowed = policy.checkDisbursement(amount, treasuryBalance);
        if (allowed) {
            // Simulate treasury recording disbursement
            vm.prank(address(treasury));
            policy.recordDisbursement(amount);
            totalDisbursedByHandler += amount;
        }
    }

    /**
     * @notice Register an actor as an AI Agent in EcoAgentRegistry
     */
    function registerAgent(uint256 actorSeed) external {
        if (actors.length == 0) return;
        address actor = actors[actorSeed % actors.length];
        if (isRegisteredAgent[actor]) return;

        uint256 fee = registry.registrationFee();
        if (token.balanceOf(actor) < fee) return;

        vm.startPrank(actor);
        token.approve(address(registry), fee);
        try registry.registerAgent("ipfs://agent-meta") {
            isRegisteredAgent[actor] = true;
        } catch {
            // Registration could fail if already registered
        }
        vm.stopPrank();
    }

    /**
     * @notice Delegate voting weight between actors
     */
    function delegateVotes(uint256 fromSeed, uint256 toSeed) external {
        if (actors.length == 0) return;
        address from = actors[fromSeed % actors.length];
        address to = actors[toSeed % actors.length];

        vm.prank(from);
        token.delegate(to);
    }

    /**
     * @notice Warp time forward to test quarterly cap resets
     */
    function warpTime(uint256 secondsToWarpRaw) external {
        uint256 secondsToWarp = (secondsToWarpRaw % MAX_WARP) + 1 hours;
        vm.warp(block.timestamp + secondsToWarp);
        vm.roll(block.number + (secondsToWarp / 2)); // Base ~2s block time
    }

    /**
     * @notice Randomly trigger daily volume records on BurnController
     */
    function recordVolume(uint256 countRaw) external {
        uint256 count = (countRaw % 500) + 1;
        vm.startPrank(address(token));
        for (uint256 i = 0; i < count; i++) {
            burnController.recordTransaction();
        }
        vm.stopPrank();
    }
}

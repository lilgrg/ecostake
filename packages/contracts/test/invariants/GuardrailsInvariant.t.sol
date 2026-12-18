// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {EcoToken} from "../../src/token/EcoToken.sol";
import {EcoBurnController} from "../../src/token/EcoBurnController.sol";
import {EcoTreasury} from "../../src/treasury/EcoTreasury.sol";
import {EcoTreasuryPolicy} from "../../src/treasury/EcoTreasuryPolicy.sol";
import {EcoGovernor} from "../../src/governance/EcoGovernor.sol";
import {EcoTimelock} from "../../src/governance/EcoTimelock.sol";
import {EcoAgentRegistry} from "../../src/agents/EcoAgentRegistry.sol";
import {ProtocolHandler} from "./handlers/ProtocolHandler.sol";

/**
 * @title GuardrailsInvariantTest
 * @notice Invariant test harness mathematically verifying the 3 constitutional guardrails:
 *         1. Burn Floor Guardrail (totalSupply >= 200M ECO, totalBurned <= 800M ECO)
 *         2. Treasury Quarterly Cap Guardrail (disbursed <= 10% of reserves in any quarter)
 *         3. Agent Voting Cap Guardrail (agent effective votes <= 5% of total circulating supply)
 */
contract GuardrailsInvariantTest is Test {
    EcoToken public token;
    EcoBurnController public burnController;
    EcoTreasury public treasury;
    EcoTreasuryPolicy public policy;
    EcoGovernor public governor;
    EcoTimelock public timelock;
    EcoAgentRegistry public registry;
    ProtocolHandler public handler;

    address public owner = makeAddr("owner");
    address[] public actors;

    function setUp() public {
        vm.startPrank(owner);

        // 1. Core token and burn controller
        burnController = new EcoBurnController(owner);
        token = new EcoToken(owner, owner, address(burnController));
        burnController.setEcoToken(address(token));

        // 2. Treasury and policy
        treasury = new EcoTreasury(owner, address(token));
        policy = new EcoTreasuryPolicy(owner);
        policy.setTreasury(address(treasury));
        token.setTreasury(address(treasury));

        // 3. Agent Registry
        registry = new EcoAgentRegistry(
            owner,
            address(token),
            makeAddr("insurance"),
            makeAddr("council"),
            100 ether // 100 ECO registration fee
        );

        // 4. Timelock and Governor
        address[] memory proposers = new address[](1);
        proposers[0] = owner;
        address[] memory executors = new address[](1);
        executors[0] = address(0);

        timelock = new EcoTimelock(48 hours, proposers, executors, owner);
        governor = new EcoGovernor(token, timelock, registry, 7200, 50_400, 100_000 ether, 4);

        // Exempt system contracts from fee
        token.setFeeExempt(address(treasury), true);
        token.setFeeExempt(address(registry), true);

        // Fund Treasury with 10M ECO initial reserves
        token.transfer(address(treasury), 10_000_000 ether);

        // 5. Setup actors and distribute initial balances
        actors = new address[](5);
        for (uint256 i = 0; i < 5; i++) {
            actors[i] = makeAddr(string(abi.encodePacked("actor", i)));
            token.transfer(actors[i], 1_000_000 ether);
        }

        // Deploy handler and register as invariant target
        handler = new ProtocolHandler(token, burnController, treasury, policy, governor, registry, actors);

        targetContract(address(handler));
        vm.stopPrank();

        // Advance 1 block so checkpoints are readable
        vm.roll(block.number + 1);
        vm.warp(block.timestamp + 10);
    }

    // =========================================================================
    //  INVARIANT 1: Burn Floor Guardrail
    // =========================================================================

    /**
     * @notice Total supply can NEVER fall below 200,000,000 ECO.
     *         Total burned can NEVER exceed 800,000,000 ECO.
     */
    function invariant_burnFloorNeverBreached() public view {
        uint256 currentSupply = token.totalSupply();
        uint256 floor = token.burnFloor();
        uint256 burned = token.totalBurned();

        // 1. Total supply must stay at or above the 200M burn floor
        assertGe(currentSupply, floor, "CONSTITUTIONAL BREACH: Total supply dropped below 200M burn floor!");

        // 2. Cumulative burns must never exceed 800M ECO
        assertLe(burned, 800_000_000 ether, "CONSTITUTIONAL BREACH: Cumulative burned exceeded 800M ECO ceiling!");

        // 3. Mathematical consistency: supply + burned <= initial supply (tokens may enter treasury)
        assertLe(
            currentSupply + burned,
            1_000_000_000 ether,
            "CONSTITUTIONAL BREACH: Supply + burned exceeded initial genesis supply!"
        );
    }

    // =========================================================================
    //  INVARIANT 2: Treasury 10% Quarterly Cap Guardrail
    // =========================================================================

    /**
     * @notice Disbursements in any quarter must NEVER exceed 10% of treasury balance.
     */
    function invariant_treasuryQuarterlyCapNeverExceeded() public view {
        uint256 treasuryBalance = token.balanceOf(address(treasury));
        uint256 quarterlyMax = (treasuryBalance * policy.quarterlyCapBps()) / 10_000;
        uint256 currentDisbursed = policy.currentQuarterDisbursed();

        // Ensure disbursed amount this quarter does not exceed the allowed quarterly maximum
        // (with a tiny 1-wei rounding margin)
        assertLe(
            currentDisbursed, quarterlyMax + 1, "CONSTITUTIONAL BREACH: Treasury quarterly spending cap exceeded 10%!"
        );

        // Check that any disbursement request larger than 2% is strictly rejected
        uint256 projectMax = (treasuryBalance * policy.projectCapBps()) / 10_000;
        if (treasuryBalance > 0) {
            bool illegalDisbursement = policy.checkDisbursement(projectMax + 1 ether, treasuryBalance);
            assertFalse(illegalDisbursement, "CONSTITUTIONAL BREACH: Single project cap (>2%) was permitted by policy!");
        }
    }

    // =========================================================================
    //  INVARIANT 3: 5% Agent Voting Cap Guardrail
    // =========================================================================

    /**
     * @notice An active AI agent's effective voting weight on Governor must NEVER exceed 5% of supply.
     */
    function invariant_agentVotingCapNeverExceeded() public view {
        uint256 currentSupply = token.totalSupply();
        uint256 maxAllowedAgentVotes = (currentSupply * 500) / 10_000; // 5% cap

        // Evaluate all actors in the system
        for (uint256 i = 0; i < actors.length; i++) {
            address actor = actors[i];

            if (registry.isAgent(actor)) {
                // If the actor is an AI agent, its effective votes on governor must be capped at 5%
                uint256 effectiveVotes = governor.getVotes(actor, block.number - 1);
                assertLe(
                    effectiveVotes,
                    maxAllowedAgentVotes,
                    "CONSTITUTIONAL BREACH: AI Agent voting power exceeded 5% limit!"
                );
            }
        }
    }
}

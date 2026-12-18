// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {EcoToken} from "../../src/token/EcoToken.sol";
import {EcoBurnController} from "../../src/token/EcoBurnController.sol";
import {EcoHumanOverride} from "../../src/governance/EcoHumanOverride.sol";
import {EcoAgentInsurance} from "../../src/agents/EcoAgentInsurance.sol";
import {EcoAgentRegistry} from "../../src/agents/EcoAgentRegistry.sol";
import {IEcoAgentRegistry} from "../../src/interfaces/IEcoAgentRegistry.sol";

/**
 * @title DisputeSlashingTest
 * @notice End-to-end integration test verifying the automated dispute escalation,
 *         5-of-7 Human Override Council execution, agent stake slashing, 50% burn,
 *         and 50% insurance reimbursement pipeline.
 */
contract DisputeSlashingTest is Test {
    EcoToken public token;
    EcoBurnController public burnController;
    EcoHumanOverride public humanOverride;
    EcoAgentInsurance public insurance;
    EcoAgentRegistry public registry;

    address public owner = makeAddr("owner");
    address public treasury = makeAddr("treasury");
    address public rogueAgent = makeAddr("rogueAgent");
    address public damagedProject = makeAddr("damagedProject");
    address[] public councilMembers;

    function setUp() public {
        vm.startPrank(owner);

        // 1. Core token
        burnController = new EcoBurnController(owner);
        token = new EcoToken(owner, treasury, address(burnController));
        token.setFeeExempt(treasury, true);

        // 2. 7-seat Council
        councilMembers = new address[](7);
        for (uint256 i = 0; i < 7; i++) {
            councilMembers[i] = makeAddr(string(abi.encodePacked("councilMember", i)));
        }
        humanOverride = new EcoHumanOverride(owner, councilMembers);

        // 3. Insurance Pool
        insurance = new EcoAgentInsurance(owner, address(token), address(humanOverride));

        // 4. Agent Registry
        registry = new EcoAgentRegistry(
            owner,
            address(token),
            address(insurance),
            address(humanOverride),
            100 ether // 100 ECO registration fee
        );

        token.setFeeExempt(address(registry), true);
        token.setFeeExempt(address(insurance), true);

        // Fund rogue agent
        token.transfer(rogueAgent, 5000 ether);
        vm.stopPrank();

        // Register and stake rogueAgent as a Worker (requires 1,000 ECO stake)
        vm.startPrank(rogueAgent);
        token.approve(address(registry), 5000 ether);
        registry.registerAgent("ipfs://rogue-agent-metadata");
        registry.stake(1000 ether);
        registry.requestLevelUp(); // Level 0 -> Level 1 (Worker)
        vm.stopPrank();

        assertEq(uint8(registry.getAgentLevel(rogueAgent)), uint8(IEcoAgentRegistry.AgentLevel.Worker));
    }

    function test_end_to_end_dispute_slashing_and_insurance_reimbursement() public {
        uint256 initialBurned = token.totalBurned();
        uint256 slashAmount = 1000 ether;

        // 1. Sentinel/Whistleblower reports fraud; Council Member 0 initiates emergency action
        bytes memory slashCallData = abi.encodeWithSelector(EcoAgentRegistry.slash.selector, rogueAgent, slashAmount);

        vm.prank(councilMembers[0]);
        uint256 actionId = humanOverride.proposeAction(address(registry), slashCallData);
        assertEq(actionId, 1);

        // 2. Council Members 1, 2, 3 approve
        for (uint256 i = 1; i <= 3; i++) {
            vm.prank(councilMembers[i]);
            humanOverride.approveAction(actionId);
        }

        // Action should not be executed yet (4/7 approvals, needs 5)
        IEcoAgentRegistry.Agent memory agentBefore5th = registry.getAgent(rogueAgent);
        assertEq(agentBefore5th.stakedAmount, 1000 ether);

        // 3. Council Member 4 provides the 5th approval -> triggers automatic execution!
        vm.prank(councilMembers[4]);
        humanOverride.approveAction(actionId);

        // 4. Verify slashing consequences
        // - Stake was slashed
        IEcoAgentRegistry.Agent memory agentAfterSlash = registry.getAgent(rogueAgent);
        assertEq(agentAfterSlash.stakedAmount, 0);

        // - Agent automatically downgraded to Observer
        assertEq(uint8(agentAfterSlash.level), uint8(IEcoAgentRegistry.AgentLevel.Observer));

        // - 50% (500 ECO) permanently burned
        assertEq(token.totalBurned() - initialBurned, 500 ether);

        // - 50% (500 ECO) transferred into Insurance Pool
        assertEq(token.balanceOf(address(insurance)), 500 ether);

        // 5. Damaged project submits an insurance claim for 500 ECO
        vm.prank(damagedProject);
        uint256 claimId = insurance.submitClaim(500 ether, "NDVI discrepancy canopy loss");
        assertEq(claimId, 1);

        // 6. Council approves claim
        bytes memory approveClaimData = abi.encodeWithSelector(EcoAgentInsurance.approveClaim.selector, claimId);

        vm.prank(councilMembers[0]);
        uint256 claimActionId = humanOverride.proposeAction(address(insurance), approveClaimData);

        for (uint256 i = 1; i <= 4; i++) {
            vm.prank(councilMembers[i]);
            humanOverride.approveAction(claimActionId);
        }

        // 7. Insurance pays claim to damaged project
        uint256 projectBalanceBefore = token.balanceOf(damagedProject);
        insurance.payClaim(claimId);
        uint256 projectBalanceAfter = token.balanceOf(damagedProject);

        assertEq(projectBalanceAfter - projectBalanceBefore, 500 ether);
        assertEq(token.balanceOf(address(insurance)), 0);
    }
}

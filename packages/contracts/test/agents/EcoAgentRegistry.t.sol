// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {EcoToken} from "../../src/token/EcoToken.sol";
import {EcoBurnController} from "../../src/token/EcoBurnController.sol";
import {EcoAgentRegistry} from "../../src/agents/EcoAgentRegistry.sol";
import {EcoAgentInsurance} from "../../src/agents/EcoAgentInsurance.sol";
import {IEcoAgentRegistry} from "../../src/interfaces/IEcoAgentRegistry.sol";

contract EcoAgentRegistryTest is Test {
    EcoToken public token;
    EcoBurnController public burnController;
    EcoAgentRegistry public registry;
    EcoAgentInsurance public insurance;

    address public owner = makeAddr("owner");
    address public treasury = makeAddr("treasury");
    address public council = makeAddr("council");
    address public agent1 = makeAddr("agent1");
    address public operator1 = makeAddr("operator1");

    uint256 public constant REGISTRATION_FEE = 100 ether;

    function setUp() public {
        vm.startPrank(owner);
        burnController = new EcoBurnController(owner);
        token = new EcoToken(owner, treasury, address(burnController));
        burnController.setEcoToken(address(token));

        insurance = new EcoAgentInsurance(owner, address(token), council);
        registry = new EcoAgentRegistry(owner, address(token), address(insurance), council, REGISTRATION_FEE);

        token.setFeeExempt(address(registry), true);
        token.setFeeExempt(address(insurance), true);

        token.transfer(agent1, 100_000 ether);
        token.transfer(operator1, 100_000 ether);
        vm.stopPrank();
    }

    function test_registerAgent_direct() public {
        vm.startPrank(agent1);
        token.approve(address(registry), REGISTRATION_FEE);
        registry.registerAgent("ipfs://agent1-metadata");
        vm.stopPrank();

        assertTrue(registry.isAgent(agent1));
        assertEq(uint8(registry.getAgentLevel(agent1)), uint8(IEcoAgentRegistry.AgentLevel.Observer));
        assertEq(registry.totalAgents(), 1);

        IEcoAgentRegistry.Agent memory info = registry.getAgent(agent1);
        assertEq(info.wallet, agent1);
        assertEq(info.operator, agent1);
        assertTrue(info.active);
    }

    function test_registerAgentWithOperator() public {
        vm.startPrank(operator1);
        token.approve(address(registry), REGISTRATION_FEE);
        registry.registerAgentWithOperator(agent1, "ipfs://agent1-metadata");
        vm.stopPrank();

        assertTrue(registry.isAgent(agent1));
        IEcoAgentRegistry.Agent memory info = registry.getAgent(agent1);
        assertEq(info.wallet, agent1);
        assertEq(info.operator, operator1);
    }

    function test_stake_and_unstake() public {
        vm.startPrank(agent1);
        token.approve(address(registry), REGISTRATION_FEE + 5000 ether);
        registry.registerAgent("ipfs://agent1-metadata");

        registry.stake(5000 ether);
        IEcoAgentRegistry.Agent memory info = registry.getAgent(agent1);
        assertEq(info.stakedAmount, 5000 ether);

        registry.unstake(2000 ether);
        info = registry.getAgent(agent1);
        assertEq(info.stakedAmount, 3000 ether);
        vm.stopPrank();
    }

    function test_level_up_worker_and_delegate() public {
        vm.startPrank(agent1);
        token.approve(address(registry), REGISTRATION_FEE + 15_000 ether);
        registry.registerAgent("ipfs://agent1-metadata");

        // Stake 1,000 ECO for Worker (Level 1)
        registry.stake(1000 ether);
        registry.requestLevelUp();
        assertEq(uint8(registry.getAgentLevel(agent1)), uint8(IEcoAgentRegistry.AgentLevel.Worker));

        // Stake up to 10,000 ECO for Delegate (Level 2)
        registry.stake(9000 ether);
        vm.stopPrank();

        // Update reputation to 85 (above threshold of 80)
        vm.prank(owner);
        registry.updateReputation(agent1, 85);

        vm.prank(agent1);
        registry.requestLevelUp();
        assertEq(uint8(registry.getAgentLevel(agent1)), uint8(IEcoAgentRegistry.AgentLevel.Delegate));
    }

    function test_steward_level_requires_council_approval() public {
        vm.startPrank(agent1);
        token.approve(address(registry), REGISTRATION_FEE + 50_000 ether);
        registry.registerAgent("ipfs://agent1-metadata");
        registry.stake(50_000 ether);
        vm.stopPrank();

        // Update reputation to 96
        vm.prank(owner);
        registry.updateReputation(agent1, 96);

        // Progress to Level 1
        vm.prank(agent1);
        registry.requestLevelUp();
        // Progress to Level 2
        vm.prank(agent1);
        registry.requestLevelUp();

        // Level 3 attempt without council approval reverts
        vm.prank(agent1);
        vm.expectRevert("EcoAgentRegistry: steward approval required");
        registry.requestLevelUp();

        // Council approves steward
        vm.prank(council);
        registry.approveSteward(agent1);

        // Level 3 upgrade succeeds
        vm.prank(agent1);
        registry.requestLevelUp();
        assertEq(uint8(registry.getAgentLevel(agent1)), uint8(IEcoAgentRegistry.AgentLevel.Steward));
    }

    function test_slash_agent_stake() public {
        vm.startPrank(agent1);
        token.approve(address(registry), REGISTRATION_FEE + 10_000 ether);
        registry.registerAgent("ipfs://agent1-metadata");
        registry.stake(10_000 ether);
        vm.stopPrank();

        uint256 insuranceBefore = token.balanceOf(address(insurance));
        uint256 supplyBefore = token.totalSupply();

        // Owner slashes 4,000 ECO (50% permanently burned = 2,000, 50% to insurance = 2,000)
        vm.prank(owner);
        registry.slash(agent1, 4000 ether);

        IEcoAgentRegistry.Agent memory info = registry.getAgent(agent1);
        assertEq(info.stakedAmount, 6000 ether);
        assertEq(token.balanceOf(address(insurance)), insuranceBefore + 2000 ether);
        // Assert true burn reduced token total supply
        assertEq(token.totalSupply(), supplyBefore - 2000 ether);
    }

    function test_slash_level_down_emits_correct_old_level() public {
        vm.startPrank(agent1);
        token.approve(address(registry), REGISTRATION_FEE + 1000 ether);
        registry.registerAgent("ipfs://agent1-metadata");
        registry.stake(1000 ether);
        registry.requestLevelUp();
        assertEq(uint8(registry.getAgentLevel(agent1)), uint8(IEcoAgentRegistry.AgentLevel.Worker));
        vm.stopPrank();

        // Slash 500 ECO -> stake becomes 500 ECO which is below 1,000 ECO Worker threshold
        // Should emit AgentLevelChanged(agent1, Worker, Observer)
        vm.expectEmit(true, true, true, true);
        emit IEcoAgentRegistry.AgentLevelChanged(
            agent1, IEcoAgentRegistry.AgentLevel.Worker, IEcoAgentRegistry.AgentLevel.Observer
        );

        vm.prank(owner);
        registry.slash(agent1, 500 ether);

        assertEq(uint8(registry.getAgentLevel(agent1)), uint8(IEcoAgentRegistry.AgentLevel.Observer));
    }

    function test_pause_prevents_registration_and_staking() public {
        vm.prank(owner);
        registry.pause();

        vm.startPrank(agent1);
        token.approve(address(registry), REGISTRATION_FEE);
        vm.expectRevert();
        registry.registerAgent("ipfs://agent1-metadata");

        vm.stopPrank();

        vm.prank(owner);
        registry.unpause();

        vm.startPrank(agent1);
        registry.registerAgent("ipfs://agent1-metadata");
        assertTrue(registry.isAgent(agent1));
        vm.stopPrank();
    }
}

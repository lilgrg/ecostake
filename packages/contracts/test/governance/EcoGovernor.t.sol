// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {EcoToken} from "../../src/token/EcoToken.sol";
import {EcoBurnController} from "../../src/token/EcoBurnController.sol";
import {EcoTimelock} from "../../src/governance/EcoTimelock.sol";
import {EcoGovernor} from "../../src/governance/EcoGovernor.sol";
import {EcoAgentRegistry} from "../../src/agents/EcoAgentRegistry.sol";
import {IGovernor} from "@openzeppelin/contracts/governance/IGovernor.sol";

contract EcoGovernorTest is Test {
    EcoToken public token;
    EcoBurnController public burnController;
    EcoTimelock public timelock;
    EcoGovernor public governor;
    EcoAgentRegistry public agentRegistry;

    address public owner = makeAddr("owner");
    address public treasury = makeAddr("treasury");
    address public alice = makeAddr("alice");
    address public agent1 = makeAddr("agent1");
    address public council = makeAddr("council");

    uint48 public constant VOTING_DELAY = 1; // 1 block
    uint32 public constant VOTING_PERIOD = 50_400; // 1 week
    uint256 public constant PROPOSAL_THRESHOLD = 100_000 ether;
    uint256 public constant QUORUM_PERCENT = 4; // 4%

    function setUp() public {
        vm.startPrank(owner);

        burnController = new EcoBurnController(owner);
        token = new EcoToken(owner, treasury, address(burnController));

        address[] memory proposers = new address[](0);
        address[] memory executors = new address[](1);
        executors[0] = address(0); // Open execution

        timelock = new EcoTimelock(48 hours, proposers, executors, owner);

        agentRegistry = new EcoAgentRegistry(owner, address(token), makeAddr("insurance"), council, 100 ether);

        governor = new EcoGovernor(
            token, timelock, agentRegistry, VOTING_DELAY, VOTING_PERIOD, PROPOSAL_THRESHOLD, QUORUM_PERCENT
        );

        // Grant governor proposer and canceller roles on timelock
        bytes32 proposerRole = timelock.PROPOSER_ROLE();
        bytes32 cancellerRole = timelock.CANCELLER_ROLE();
        timelock.grantRole(proposerRole, address(governor));
        timelock.grantRole(cancellerRole, address(governor));

        // Fee exemptions
        token.setFeeExempt(address(agentRegistry), true);

        // Distribute tokens
        token.transfer(alice, 10_000_000 ether);
        token.transfer(agent1, 100_000_000 ether); // 10% of supply

        vm.stopPrank();

        // Self-delegate votes
        vm.prank(alice);
        token.delegate(alice);

        vm.prank(agent1);
        token.delegate(agent1);
    }

    function test_governor_parameters() public view {
        assertEq(governor.name(), "EcoGovernor");
        assertEq(governor.votingDelay(), VOTING_DELAY);
        assertEq(governor.votingPeriod(), VOTING_PERIOD);
        assertEq(governor.proposalThreshold(), PROPOSAL_THRESHOLD);
        assertEq(governor.agentVotingCapBps(), 500);
        assertEq(governor.quorumBps(), 400);
    }

    function test_agent_voting_cap_enforced() public {
        // Register agent1 as an active agent
        vm.startPrank(agent1);
        token.approve(address(agentRegistry), 100 ether);
        agentRegistry.registerAgent("ipfs://agent1");
        vm.stopPrank();

        // Advance 1 block for checkpoint
        vm.roll(block.number + 1);

        // Check raw votes of agent1: has ~99.9999M ECO (after 100 ECO reg fee)
        uint256 agentRawVotes = token.getVotes(agent1);
        assertEq(agentRawVotes, 100_000_000 ether - 100 ether);

        // When queried through Governor.getVotes, it must be capped at 5% of total supply (50M ECO)
        uint256 pastTotalSupply = token.getPastTotalSupply(block.number - 1);
        uint256 expectedCap = (pastTotalSupply * 500) / 10_000; // 5%
        assertEq(governor.getVotes(agent1, block.number - 1), expectedCap);
    }

    function test_non_agent_no_cap() public {
        vm.roll(block.number + 1);
        // Alice has 10M ECO (1% of supply), no cap applies
        assertEq(governor.getVotes(alice, block.number - 1), 10_000_000 ether);
    }

    function test_create_and_vote_proposal() public {
        // Roll block so checkpoints exist in past for proposalThreshold check
        vm.roll(block.number + 2);

        address[] memory targets = new address[](1);
        targets[0] = address(token);
        uint256[] memory values = new uint256[](1);
        values[0] = 0;
        bytes[] memory calldatas = new bytes[](1);
        calldatas[0] = abi.encodeWithSignature("transfer(address,uint256)", makeAddr("receiver"), 1000 ether);
        string memory description = "Proposal #1: Send tokens";

        vm.prank(alice);
        uint256 proposalId = governor.propose(targets, values, calldatas, description);
        assertGt(proposalId, 0);

        // Advance past voting delay
        vm.roll(block.number + VOTING_DELAY + 1);

        assertEq(uint8(governor.state(proposalId)), uint8(IGovernor.ProposalState.Active));

        // Cast vote
        vm.prank(alice);
        governor.castVote(proposalId, 1); // 1 = For

        // Advance past voting period
        vm.roll(block.number + VOTING_PERIOD + 1);

        // Check state - should be Succeeded or Defeated based on votes
        IGovernor.ProposalState state = governor.state(proposalId);
        assertTrue(state == IGovernor.ProposalState.Succeeded || state == IGovernor.ProposalState.Defeated);
    }
}

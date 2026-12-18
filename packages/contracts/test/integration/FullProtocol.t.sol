// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {EcoToken} from "../../src/token/EcoToken.sol";
import {EcoBurnController} from "../../src/token/EcoBurnController.sol";
import {EcoTreasury} from "../../src/treasury/EcoTreasury.sol";
import {EcoTreasuryPolicy} from "../../src/treasury/EcoTreasuryPolicy.sol";
import {EcoAgentRegistry} from "../../src/agents/EcoAgentRegistry.sol";
import {EcoAgentInsurance} from "../../src/agents/EcoAgentInsurance.sol";
import {EcoPaymaster} from "../../src/agents/EcoPaymaster.sol";
import {EcoProjectRegistry} from "../../src/ecosystem/EcoProjectRegistry.sol";
import {EcoMRVOracle} from "../../src/ecosystem/EcoMRVOracle.sol";
import {EcoStaking} from "../../src/ecosystem/EcoStaking.sol";
import {EcoTimelock} from "../../src/governance/EcoTimelock.sol";
import {EcoGovernor} from "../../src/governance/EcoGovernor.sol";
import {EcoHumanOverride} from "../../src/governance/EcoHumanOverride.sol";
import {IEcoAgentRegistry} from "../../src/interfaces/IEcoAgentRegistry.sol";
import {IEcoProjectRegistry} from "../../src/interfaces/IEcoProjectRegistry.sol";
import {IEcoMRVOracle} from "../../src/interfaces/IEcoMRVOracle.sol";

contract FullProtocolIntegrationTest is Test {
    EcoToken public token;
    EcoBurnController public burnController;
    EcoTreasury public treasury;
    EcoTreasuryPolicy public treasuryPolicy;
    EcoAgentInsurance public insurance;
    EcoAgentRegistry public agentRegistry;
    EcoPaymaster public paymaster;
    EcoProjectRegistry public projectRegistry;
    EcoMRVOracle public mrvOracle;
    EcoStaking public staking;
    EcoTimelock public timelock;
    EcoGovernor public governor;
    EcoHumanOverride public council;

    address public deployer = makeAddr("deployer");
    address public agentWallet = makeAddr("agentWallet");
    address public projectProposer = makeAddr("projectProposer");
    address public projectRecipient = makeAddr("projectRecipient");

    function setUp() public {
        vm.startPrank(deployer);

        // 1. BurnController
        burnController = new EcoBurnController(deployer);

        // 2. Token
        token = new EcoToken(deployer, deployer, address(burnController));
        burnController.setEcoToken(address(token));

        // 3. Treasury & Policy
        treasury = new EcoTreasury(deployer, address(token));
        token.setTreasury(address(treasury));

        treasuryPolicy = new EcoTreasuryPolicy(deployer);
        treasuryPolicy.setTreasury(address(treasury));
        treasury.setPolicyContract(address(treasuryPolicy));

        // 4. Council (7 members)
        address[] memory members = new address[](7);
        for (uint256 i = 0; i < 7; i++) {
            members[i] = makeAddr(string(abi.encodePacked("council", i)));
        }
        council = new EcoHumanOverride(deployer, members);

        // 5. Insurance & Agents
        insurance = new EcoAgentInsurance(deployer, address(token), address(council));
        agentRegistry = new EcoAgentRegistry(deployer, address(token), address(insurance), address(council), 100 ether);

        // 6. Paymaster
        paymaster = new EcoPaymaster(deployer, address(agentRegistry));

        // 7. Ecosystem
        projectRegistry = new EcoProjectRegistry(deployer, address(token), 50 ether);
        mrvOracle = new EcoMRVOracle(deployer, address(token), 1 ether);
        staking = new EcoStaking(deployer, address(token));

        // 8. Timelock & Governor
        address[] memory proposers = new address[](0);
        address[] memory executors = new address[](1);
        executors[0] = address(0);
        timelock = new EcoTimelock(48 hours, proposers, executors, deployer);
        governor = new EcoGovernor(token, timelock, agentRegistry, 1, 50_400, 100_000 ether, 4);
        timelock.grantRole(timelock.PROPOSER_ROLE(), address(governor));

        // Fee exemptions
        token.setFeeExempt(address(treasury), true);
        token.setFeeExempt(address(insurance), true);
        token.setFeeExempt(address(agentRegistry), true);
        token.setFeeExempt(address(staking), true);
        token.setFeeExempt(address(projectRegistry), true);
        token.setFeeExempt(address(mrvOracle), true);

        // Seed users & Treasury
        token.transfer(address(treasury), 10_000_000 ether); // 10M ECO in treasury
        token.transfer(agentWallet, 50_000 ether);
        token.transfer(projectProposer, 1000 ether);

        vm.stopPrank();
    }

    function test_end_to_end_flow() public {
        // Step 1: Agent registers and stakes to become Worker (Level 1)
        vm.startPrank(agentWallet);
        token.approve(address(agentRegistry), 100 ether + 1000 ether);
        agentRegistry.registerAgent("ipfs://agent-metadata");
        agentRegistry.stake(1000 ether);
        agentRegistry.requestLevelUp();
        vm.stopPrank();

        assertTrue(agentRegistry.isAgent(agentWallet));
        assertEq(uint8(agentRegistry.getAgentLevel(agentWallet)), uint8(IEcoAgentRegistry.AgentLevel.Worker));

        // Step 2: Authorize agent as MRV verifier
        vm.prank(deployer);
        mrvOracle.setAuthorizedVerifier(agentWallet, true);

        // Step 3: Project proposer submits project to registry
        vm.startPrank(projectProposer);
        token.approve(address(projectRegistry), 50 ether);
        uint256 projectId = projectRegistry.proposeProject(100_000 ether, "ipfs://amazon-reforest");
        vm.stopPrank();

        assertEq(projectId, 1);

        // Step 4: Verifier Agent submits MRV attestation
        bytes32 pIdBytes = bytes32(projectId);
        address[] memory verifiers = new address[](1);
        verifiers[0] = agentWallet;
        string[] memory evidence = new string[](1);
        evidence[0] = "ipfs://sentinel2-ndvi-proof";

        vm.prank(agentWallet);
        bytes32 attestationId = mrvOracle.submitAttestation(
            IEcoMRVOracle.Attestation({
                projectId: pIdBytes,
                impactCategory: "Reforestation",
                metricName: "TreesPlanted",
                metricValue: 25_000,
                metricUnit: "trees",
                confidenceScore: 95,
                geoLocation: "8828308281fffff",
                timestamp: block.timestamp,
                verifierAgents: verifiers,
                evidenceURIs: evidence
            })
        );
        assertTrue(attestationId != bytes32(0));

        // Step 5: Governance / Deployer approves project and funds it from Treasury
        vm.prank(deployer);
        projectRegistry.updateProjectStatus(projectId, IEcoProjectRegistry.ProjectStatus.Approved);

        // Treasury creates and funds proposal
        // 100,000 ECO is 1% of 10M ECO treasury balance (under 2% per-project cap and 10% quarterly cap)
        vm.startPrank(deployer);
        uint256 proposalId = treasury.createProposal(projectRecipient, 100_000 ether, "ipfs://funding-prop-1");
        treasury.approveProposal(proposalId);
        treasury.fundProposal(proposalId);
        vm.stopPrank();

        // Verify recipient got funds and treasury balance was deducted
        assertEq(token.balanceOf(projectRecipient), 100_000 ether);
        assertEq(treasury.totalDisbursed(), 100_000 ether);
    }
}

// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {EcoProjectRegistry} from "../../src/ecosystem/EcoProjectRegistry.sol";
import {EcoToken} from "../../src/token/EcoToken.sol";
import {EcoBurnController} from "../../src/token/EcoBurnController.sol";
import {IEcoProjectRegistry} from "../../src/interfaces/IEcoProjectRegistry.sol";

contract EcoProjectRegistryTest is Test {
    EcoProjectRegistry public registry;
    EcoToken public token;
    EcoBurnController public burnController;

    address public owner = makeAddr("owner");
    address public proposer = makeAddr("proposer");

    uint256 public constant PROPOSAL_FEE = 50 ether;

    function setUp() public {
        vm.startPrank(owner);
        burnController = new EcoBurnController(owner);
        token = new EcoToken(owner, makeAddr("treasury"), address(burnController));
        registry = new EcoProjectRegistry(owner, address(token), PROPOSAL_FEE);

        token.setFeeExempt(address(registry), true);
        token.transfer(proposer, 1000 ether);
        vm.stopPrank();
    }

    function test_propose_project() public {
        vm.startPrank(proposer);
        token.approve(address(registry), PROPOSAL_FEE);
        uint256 projectId = registry.proposeProject(100_000 ether, "ipfs://project-metadata");
        vm.stopPrank();

        assertEq(projectId, 1);
        assertEq(registry.totalProjects(), 1);

        IEcoProjectRegistry.Project memory project = registry.getProject(projectId);
        assertEq(project.proposer, proposer);
        assertEq(project.requestedAmount, 100_000 ether);
        assertEq(uint8(project.status), uint8(IEcoProjectRegistry.ProjectStatus.Proposed));
    }

    function test_update_project_status() public {
        vm.startPrank(proposer);
        token.approve(address(registry), PROPOSAL_FEE);
        uint256 projectId = registry.proposeProject(100_000 ether, "ipfs://project-metadata");
        vm.stopPrank();

        vm.prank(owner);
        registry.updateProjectStatus(projectId, IEcoProjectRegistry.ProjectStatus.Approved);

        IEcoProjectRegistry.Project memory project = registry.getProject(projectId);
        assertEq(uint8(project.status), uint8(IEcoProjectRegistry.ProjectStatus.Approved));
    }
}

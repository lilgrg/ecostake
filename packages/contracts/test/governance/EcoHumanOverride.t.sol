// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {EcoHumanOverride} from "../../src/governance/EcoHumanOverride.sol";

contract MockTarget {
    bool public executed;

    function doEmergencyAction() external {
        executed = true;
    }
}

contract EcoHumanOverrideTest is Test {
    EcoHumanOverride public council;
    MockTarget public target;

    address public owner = makeAddr("owner");
    address[] public members;

    function setUp() public {
        for (uint256 i = 0; i < 7; i++) {
            members.push(makeAddr(string(abi.encodePacked("member", i))));
        }

        vm.prank(owner);
        council = new EcoHumanOverride(owner, members);
        target = new MockTarget();
    }

    function test_council_initialization() public view {
        assertEq(council.COUNCIL_SIZE(), 7);
        assertEq(council.THRESHOLD(), 5);
        for (uint256 i = 0; i < 7; i++) {
            assertTrue(council.isCouncilMember(members[i]));
        }
    }

    function test_propose_and_execute_emergency_action() public {
        bytes memory data = abi.encodeWithSignature("doEmergencyAction()");

        // Member 0 proposes (automatically approves 1/5)
        vm.prank(members[0]);
        uint256 actionId = council.proposeAction(address(target), data);
        assertEq(actionId, 1);
        assertFalse(target.executed());

        // Members 1, 2, 3 approve (reaches 4/5 approvals)
        for (uint256 i = 1; i < 4; i++) {
            vm.prank(members[i]);
            council.approveAction(actionId);
        }
        assertFalse(target.executed());

        // Member 4 approves -> reaches 5/7 threshold, automatically executes!
        vm.prank(members[4]);
        council.approveAction(actionId);
        assertTrue(target.executed());
    }

    function test_non_member_cannot_propose() public {
        bytes memory data = abi.encodeWithSignature("doEmergencyAction()");
        vm.prank(makeAddr("stranger"));
        vm.expectRevert("EcoHumanOverride: not council member");
        council.proposeAction(address(target), data);
    }

    function test_duplicate_approval_reverts() public {
        bytes memory data = abi.encodeWithSignature("doEmergencyAction()");
        vm.prank(members[0]);
        uint256 actionId = council.proposeAction(address(target), data);

        // Member 0 already approved via proposeAction
        vm.prank(members[0]);
        vm.expectRevert("EcoHumanOverride: already approved");
        council.approveAction(actionId);
    }

    function test_duplicate_member_reverts() public {
        address[] memory duplicateMembers = new address[](7);
        for (uint256 i = 0; i < 6; i++) {
            duplicateMembers[i] = makeAddr(string(abi.encodePacked("dup_member", i)));
        }
        duplicateMembers[6] = duplicateMembers[0]; // duplicate member 0

        vm.prank(owner);
        vm.expectRevert("EcoHumanOverride: duplicate member");
        new EcoHumanOverride(owner, duplicateMembers);
    }

    function test_zero_address_member_reverts() public {
        address[] memory zeroMembers = new address[](7);
        for (uint256 i = 0; i < 6; i++) {
            zeroMembers[i] = makeAddr(string(abi.encodePacked("zero_member", i)));
        }
        zeroMembers[6] = address(0);

        vm.prank(owner);
        vm.expectRevert("EcoHumanOverride: zero address member");
        new EcoHumanOverride(owner, zeroMembers);
    }
}

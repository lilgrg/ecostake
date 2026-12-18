// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title EcoHumanOverride
 * @author EcoStake Protocol
 * @notice 7-member elected council with emergency veto power over agent actions.
 *         Requires 5/7 threshold for emergency actions.
 */
contract EcoHumanOverride is Ownable {
    uint8 public constant COUNCIL_SIZE = 7;
    uint8 public constant THRESHOLD = 5;

    address[] public councilMembers;
    mapping(address => bool) public isCouncilMember;

    struct EmergencyAction {
        uint256 id;
        address proposer;
        bytes data;
        address target;
        uint8 approvals;
        bool executed;
        mapping(address => bool) approved;
    }

    uint256 private _actionCounter;
    mapping(uint256 => EmergencyAction) private _actions;

    event CouncilMemberAdded(address indexed member);
    event CouncilMemberRemoved(address indexed member);
    event EmergencyActionProposed(uint256 indexed actionId, address indexed proposer, address target);
    event EmergencyActionApproved(uint256 indexed actionId, address indexed member);
    event EmergencyActionExecuted(uint256 indexed actionId);

    constructor(address initialOwner, address[] memory initialMembers) Ownable(initialOwner) {
        require(initialMembers.length == COUNCIL_SIZE, "EcoHumanOverride: need 7 members");
        for (uint256 i = 0; i < initialMembers.length; i++) {
            address member = initialMembers[i];
            require(member != address(0), "EcoHumanOverride: zero address member");
            require(!isCouncilMember[member], "EcoHumanOverride: duplicate member");
            councilMembers.push(member);
            isCouncilMember[member] = true;
            emit CouncilMemberAdded(member);
        }
    }

    modifier onlyCouncil() {
        require(isCouncilMember[msg.sender], "EcoHumanOverride: not council member");
        _;
    }

    function proposeAction(address target, bytes calldata data) external onlyCouncil returns (uint256) {
        _actionCounter++;
        EmergencyAction storage action = _actions[_actionCounter];
        action.id = _actionCounter;
        action.proposer = msg.sender;
        action.data = data;
        action.target = target;
        action.approvals = 1;
        action.approved[msg.sender] = true;

        emit EmergencyActionProposed(_actionCounter, msg.sender, target);
        return _actionCounter;
    }

    function approveAction(uint256 actionId) external onlyCouncil {
        EmergencyAction storage action = _actions[actionId];
        require(action.id != 0, "EcoHumanOverride: invalid action");
        require(!action.executed, "EcoHumanOverride: already executed");
        require(!action.approved[msg.sender], "EcoHumanOverride: already approved");

        action.approved[msg.sender] = true;
        action.approvals++;

        emit EmergencyActionApproved(actionId, msg.sender);

        if (action.approvals >= THRESHOLD) {
            _executeAction(actionId);
        }
    }

    function _executeAction(uint256 actionId) private {
        EmergencyAction storage action = _actions[actionId];
        action.executed = true;

        (bool success,) = action.target.call(action.data);
        require(success, "EcoHumanOverride: execution failed");

        emit EmergencyActionExecuted(actionId);
    }
}

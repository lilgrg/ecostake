// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IGovernor} from "@openzeppelin/contracts/governance/IGovernor.sol";
import {IEcoAgentRegistry} from "./IEcoAgentRegistry.sol";

/**
 * @title IEcoGovernor
 * @notice Interface for the EcoStake DAO governor with agent-compatible voting
 */
interface IEcoGovernor is IGovernor {
    function agentVotingCapBps() external view returns (uint16);
    function quorumBps() external view returns (uint16);
    function agentRegistry() external view returns (IEcoAgentRegistry);
}

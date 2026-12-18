// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Governor} from "@openzeppelin/contracts/governance/Governor.sol";
import {IGovernor} from "@openzeppelin/contracts/governance/IGovernor.sol";
import {IERC6372} from "@openzeppelin/contracts/interfaces/IERC6372.sol";
import {GovernorSettings} from "@openzeppelin/contracts/governance/extensions/GovernorSettings.sol";
import {GovernorCountingSimple} from "@openzeppelin/contracts/governance/extensions/GovernorCountingSimple.sol";
import {GovernorVotes, IVotes} from "@openzeppelin/contracts/governance/extensions/GovernorVotes.sol";
import {
    GovernorVotesQuorumFraction
} from "@openzeppelin/contracts/governance/extensions/GovernorVotesQuorumFraction.sol";
import {
    GovernorTimelockControl,
    TimelockController
} from "@openzeppelin/contracts/governance/extensions/GovernorTimelockControl.sol";
import {IEcoGovernor} from "../interfaces/IEcoGovernor.sol";
import {IEcoAgentRegistry} from "../interfaces/IEcoAgentRegistry.sol";

/**
 * @title EcoGovernor
 * @author EcoStake Protocol
 * @notice DAO governance for EcoStake with agent-compatible voting, 5% max voting cap per agent,
 *         and TimelockController execution delay.
 *
 * Parameters per whitepaper:
 *   - Proposal Threshold: 100,000 ECO
 *   - Voting Period: 1 week
 *   - Voting Delay: 1 day
 *   - Quorum: 4% of total supply
 *   - Timelock Delay: 48 hours (enforced by TimelockController)
 *   - Agent Voting Cap: 5% (500 bps) max voting power per single agent
 */
contract EcoGovernor is
    Governor,
    GovernorSettings,
    GovernorCountingSimple,
    GovernorVotes,
    GovernorVotesQuorumFraction,
    GovernorTimelockControl,
    IEcoGovernor
{
    /// @notice Maximum voting power allowed for a single AI agent (500 bps = 5%)
    uint16 public constant AGENT_VOTING_CAP_BPS = 500;

    /// @notice Quorum in basis points (400 bps = 4%)
    uint16 public constant QUORUM_BPS = 400;

    /// @notice Address of the on-chain agent registry for checking agent status
    IEcoAgentRegistry public override agentRegistry;

    event AgentRegistryUpdated(address indexed oldRegistry, address indexed newRegistry);

    /**
     * @param token The voting token (EcoToken)
     * @param timelock The TimelockController instance
     * @param initialAgentRegistry The EcoAgentRegistry instance
     * @param initialVotingDelay Voting delay in clock units (e.g. 7200 blocks)
     * @param initialVotingPeriod Voting period in clock units (e.g. 50400 blocks)
     * @param initialProposalThreshold Min tokens to propose (e.g. 100,000 ether)
     * @param quorumNumeratorValue Quorum percent (e.g. 4 for 4%)
     */
    constructor(
        IVotes token,
        TimelockController timelock,
        IEcoAgentRegistry initialAgentRegistry,
        uint48 initialVotingDelay,
        uint32 initialVotingPeriod,
        uint256 initialProposalThreshold,
        uint256 quorumNumeratorValue
    )
        Governor("EcoGovernor")
        GovernorSettings(initialVotingDelay, initialVotingPeriod, initialProposalThreshold)
        GovernorVotes(token)
        GovernorVotesQuorumFraction(quorumNumeratorValue)
        GovernorTimelockControl(timelock)
    {
        agentRegistry = initialAgentRegistry;
    }

    /// @inheritdoc IEcoGovernor
    function agentVotingCapBps() external pure override returns (uint16) {
        return AGENT_VOTING_CAP_BPS;
    }

    /// @inheritdoc IEcoGovernor
    function quorumBps() external pure override returns (uint16) {
        return QUORUM_BPS;
    }

    /**
     * @notice Update the EcoAgentRegistry address (only governance)
     */
    function setAgentRegistry(address newRegistry) external onlyGovernance {
        address oldRegistry = address(agentRegistry);
        agentRegistry = IEcoAgentRegistry(newRegistry);
        emit AgentRegistryUpdated(oldRegistry, newRegistry);
    }

    /**
     * @dev Overrides `_getVotes` to enforce the 5% agent voting cap on AI agents.
     */
    function _getVotes(
        address account,
        uint256 timepoint,
        bytes memory params
    )
        internal
        view
        override(Governor, GovernorVotes)
        returns (uint256)
    {
        uint256 rawVotes = super._getVotes(account, timepoint, params);

        if (address(agentRegistry) != address(0) && agentRegistry.isAgent(account)) {
            uint256 maxVotes = (token().getPastTotalSupply(timepoint) * AGENT_VOTING_CAP_BPS) / 10_000;
            if (rawVotes > maxVotes) {
                return maxVotes;
            }
        }

        return rawVotes;
    }

    // ──────────────────────────────────────────────
    //  Required Governor Overrides
    // ──────────────────────────────────────────────

    function clock() public view override(Governor, GovernorVotes, IERC6372) returns (uint48) {
        return super.clock();
    }

    function CLOCK_MODE() public view override(Governor, GovernorVotes, IERC6372) returns (string memory) {
        return super.CLOCK_MODE();
    }

    function votingDelay() public view override(Governor, GovernorSettings, IGovernor) returns (uint256) {
        return super.votingDelay();
    }

    function votingPeriod() public view override(Governor, GovernorSettings, IGovernor) returns (uint256) {
        return super.votingPeriod();
    }

    function proposalThreshold() public view override(Governor, GovernorSettings, IGovernor) returns (uint256) {
        return super.proposalThreshold();
    }

    function quorum(
        uint256 timepoint
    )
        public
        view
        override(Governor, GovernorVotesQuorumFraction, IGovernor)
        returns (uint256)
    {
        return super.quorum(timepoint);
    }

    function state(
        uint256 proposalId
    )
        public
        view
        override(Governor, GovernorTimelockControl, IGovernor)
        returns (ProposalState)
    {
        return super.state(proposalId);
    }

    function proposalNeedsQueuing(
        uint256 proposalId
    )
        public
        view
        override(Governor, GovernorTimelockControl, IGovernor)
        returns (bool)
    {
        return super.proposalNeedsQueuing(proposalId);
    }

    function _queueOperations(
        uint256 proposalId,
        address[] memory targets,
        uint256[] memory values,
        bytes[] memory calldatas,
        bytes32 descriptionHash
    )
        internal
        override(Governor, GovernorTimelockControl)
        returns (uint48)
    {
        return super._queueOperations(proposalId, targets, values, calldatas, descriptionHash);
    }

    function _executeOperations(
        uint256 proposalId,
        address[] memory targets,
        uint256[] memory values,
        bytes[] memory calldatas,
        bytes32 descriptionHash
    )
        internal
        override(Governor, GovernorTimelockControl)
    {
        super._executeOperations(proposalId, targets, values, calldatas, descriptionHash);
    }

    function _cancel(
        address[] memory targets,
        uint256[] memory values,
        bytes[] memory calldatas,
        bytes32 descriptionHash
    )
        internal
        override(Governor, GovernorTimelockControl)
        returns (uint256)
    {
        return super._cancel(targets, values, calldatas, descriptionHash);
    }

    function _executor() internal view override(Governor, GovernorTimelockControl) returns (address) {
        return super._executor();
    }
}

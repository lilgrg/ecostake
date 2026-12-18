// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title IEcoAgentRegistry
 * @notice Interface for the agent identity, reputation, and permissions registry
 */
interface IEcoAgentRegistry {
    enum AgentLevel {
        Observer,
        Worker,
        Delegate,
        Steward
    }

    struct Agent {
        address wallet;
        address operator;
        AgentLevel level;
        uint256 stakedAmount;
        uint256 reputation;
        uint256 registeredAt;
        bool active;
        string metadataURI;
    }

    event AgentRegistered(address indexed wallet, address indexed operator, AgentLevel level);
    event AgentLevelChanged(address indexed wallet, AgentLevel oldLevel, AgentLevel newLevel);
    event AgentStakeChanged(address indexed wallet, uint256 oldStake, uint256 newStake);
    event AgentReputationChanged(address indexed wallet, uint256 oldRep, uint256 newRep);
    event AgentDeactivated(address indexed wallet);
    event AgentSlashed(address indexed wallet, uint256 amount);

    function registrationFee() external view returns (uint256);
    function stakeRequirement(AgentLevel level) external view returns (uint256);
    function reputationThreshold(AgentLevel level) external view returns (uint256);

    function registerAgent(string calldata metadataURI) external;
    function stake(uint256 amount) external;
    function unstake(uint256 amount) external;
    function requestLevelUp() external;

    function getAgent(address wallet) external view returns (Agent memory);
    function isAgent(address wallet) external view returns (bool);
    function getAgentLevel(address wallet) external view returns (AgentLevel);
    function totalAgents() external view returns (uint256);
}

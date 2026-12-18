// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {IEcoAgentRegistry} from "../interfaces/IEcoAgentRegistry.sol";
import {IEcoToken} from "../interfaces/IEcoToken.sol";

/**
 * @title EcoAgentRegistry
 * @author EcoStake Protocol
 * @notice On-chain registry for AI agent identity, reputation, staking, and level management.
 *
 *         Graduated autonomy model:
 *           Level 0 (Observer)  — Read-only, no stake required
 *           Level 1 (Worker)    — Execute tasks, earn rewards. Requires 1,000 ECO stake
 *           Level 2 (Delegate)  — Coordinate agents, weighted voting. Requires 10,000 ECO + reputation ≥ 80
 *           Level 3 (Steward)   — Treasury management, full voting. Requires 50,000 ECO + reputation ≥ 95
 *
 * @dev Operators (humans) register agents and bear legal responsibility.
 *      Agents stake ECO as reputation collateral — slashing for fraud.
 *      5% of agent rewards are automatically routed to the Agent Insurance Pool.
 */
contract EcoAgentRegistry is IEcoAgentRegistry, Pausable, Ownable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    // ──────────────────────────────────────────────
    //  State
    // ──────────────────────────────────────────────

    /// @notice The ECO token contract
    IERC20 public immutable ecoToken;

    /// @notice Agent Insurance Pool address
    address public insurancePool;

    /// @notice Human Override Council address (required for Level 3 approval)
    address public humanOverrideCouncil;

    /// @notice Registration fee in ECO
    uint256 private _registrationFee;

    /// @notice Stake requirements per level
    mapping(AgentLevel => uint256) private _stakeRequirements;

    /// @notice Reputation thresholds per level
    mapping(AgentLevel => uint256) private _reputationThresholds;

    /// @notice Agent data by wallet address
    mapping(address => Agent) private _agents;

    /// @notice Set of all agent wallet addresses
    address[] private _agentList;

    /// @notice Whether a Level 3 upgrade has been approved by the Human Override Council
    mapping(address => bool) public stewardApproved;

    /// @notice Total registered agent count
    uint256 private _totalAgents;

    /// @notice Insurance fee rate on agent rewards (500 = 5%)
    uint16 public constant INSURANCE_FEE_BPS = 500;

    // ──────────────────────────────────────────────
    //  Constructor
    // ──────────────────────────────────────────────

    constructor(
        address initialOwner,
        address ecoTokenAddr,
        address insurancePoolAddr,
        address humanOverrideCouncilAddr,
        uint256 registrationFeeAmount
    )
        Ownable(initialOwner)
    {
        require(ecoTokenAddr != address(0), "EcoAgentRegistry: zero token");

        ecoToken = IERC20(ecoTokenAddr);
        insurancePool = insurancePoolAddr;
        humanOverrideCouncil = humanOverrideCouncilAddr;
        _registrationFee = registrationFeeAmount;

        // Default stake requirements per whitepaper
        _stakeRequirements[AgentLevel.Observer] = 0;
        _stakeRequirements[AgentLevel.Worker] = 1000 ether;
        _stakeRequirements[AgentLevel.Delegate] = 10_000 ether;
        _stakeRequirements[AgentLevel.Steward] = 50_000 ether;

        // Default reputation thresholds
        _reputationThresholds[AgentLevel.Observer] = 0;
        _reputationThresholds[AgentLevel.Worker] = 0;
        _reputationThresholds[AgentLevel.Delegate] = 80;
        _reputationThresholds[AgentLevel.Steward] = 95;
    }

    // ──────────────────────────────────────────────
    //  Views
    // ──────────────────────────────────────────────

    /// @inheritdoc IEcoAgentRegistry
    function registrationFee() external view override returns (uint256) {
        return _registrationFee;
    }

    /// @inheritdoc IEcoAgentRegistry
    function stakeRequirement(AgentLevel level) external view override returns (uint256) {
        return _stakeRequirements[level];
    }

    /// @inheritdoc IEcoAgentRegistry
    function reputationThreshold(AgentLevel level) external view override returns (uint256) {
        return _reputationThresholds[level];
    }

    /// @inheritdoc IEcoAgentRegistry
    function getAgent(address wallet) external view override returns (Agent memory) {
        require(_agents[wallet].registeredAt != 0, "EcoAgentRegistry: not registered");
        return _agents[wallet];
    }

    /// @inheritdoc IEcoAgentRegistry
    function isAgent(address wallet) external view override returns (bool) {
        return _agents[wallet].registeredAt != 0 && _agents[wallet].active;
    }

    /// @inheritdoc IEcoAgentRegistry
    function getAgentLevel(address wallet) external view override returns (AgentLevel) {
        require(_agents[wallet].registeredAt != 0, "EcoAgentRegistry: not registered");
        return _agents[wallet].level;
    }

    /// @inheritdoc IEcoAgentRegistry
    function totalAgents() external view override returns (uint256) {
        return _totalAgents;
    }

    // ──────────────────────────────────────────────
    //  Agent Registration
    // ──────────────────────────────────────────────

    /// @inheritdoc IEcoAgentRegistry
    function registerAgent(string calldata metadataURI) external override whenNotPaused nonReentrant {
        require(_agents[msg.sender].registeredAt == 0, "EcoAgentRegistry: already registered");

        // Collect registration fee
        if (_registrationFee > 0) {
            ecoToken.safeTransferFrom(msg.sender, address(this), _registrationFee);
        }

        _agents[msg.sender] = Agent({
            wallet: msg.sender,
            operator: msg.sender, // Operator defaults to the registrant
            level: AgentLevel.Observer,
            stakedAmount: 0,
            reputation: 0,
            registeredAt: block.timestamp,
            active: true,
            metadataURI: metadataURI
        });

        _agentList.push(msg.sender);
        _totalAgents++;

        emit AgentRegistered(msg.sender, msg.sender, AgentLevel.Observer);
    }

    /// @notice Register an agent with a separate operator (the human responsible)
    function registerAgentWithOperator(
        address agentWallet,
        string calldata metadataURI
    )
        external
        whenNotPaused
        nonReentrant
    {
        require(_agents[agentWallet].registeredAt == 0, "EcoAgentRegistry: already registered");
        require(agentWallet != address(0), "EcoAgentRegistry: zero wallet");

        if (_registrationFee > 0) {
            ecoToken.safeTransferFrom(msg.sender, address(this), _registrationFee);
        }

        _agents[agentWallet] = Agent({
            wallet: agentWallet,
            operator: msg.sender,
            level: AgentLevel.Observer,
            stakedAmount: 0,
            reputation: 0,
            registeredAt: block.timestamp,
            active: true,
            metadataURI: metadataURI
        });

        _agentList.push(agentWallet);
        _totalAgents++;

        emit AgentRegistered(agentWallet, msg.sender, AgentLevel.Observer);
    }

    // ──────────────────────────────────────────────
    //  Staking
    // ──────────────────────────────────────────────

    /// @inheritdoc IEcoAgentRegistry
    function stake(uint256 amount) external override whenNotPaused nonReentrant {
        Agent storage agent = _agents[msg.sender];
        require(agent.registeredAt != 0, "EcoAgentRegistry: not registered");
        require(agent.active, "EcoAgentRegistry: agent deactivated");
        require(amount > 0, "EcoAgentRegistry: zero stake");

        ecoToken.safeTransferFrom(msg.sender, address(this), amount);

        uint256 oldStake = agent.stakedAmount;
        agent.stakedAmount += amount;

        emit AgentStakeChanged(msg.sender, oldStake, agent.stakedAmount);
    }

    /// @inheritdoc IEcoAgentRegistry
    function unstake(uint256 amount) external override whenNotPaused nonReentrant {
        Agent storage agent = _agents[msg.sender];
        require(agent.registeredAt != 0, "EcoAgentRegistry: not registered");
        require(amount > 0, "EcoAgentRegistry: zero amount");
        require(agent.stakedAmount >= amount, "EcoAgentRegistry: insufficient stake");

        // Ensure remaining stake meets current level requirement
        uint256 remaining = agent.stakedAmount - amount;
        require(remaining >= _stakeRequirements[agent.level], "EcoAgentRegistry: would breach level requirement");

        uint256 oldStake = agent.stakedAmount;
        agent.stakedAmount = remaining;

        ecoToken.safeTransfer(msg.sender, amount);

        emit AgentStakeChanged(msg.sender, oldStake, remaining);
    }

    // ──────────────────────────────────────────────
    //  Level Management
    // ──────────────────────────────────────────────

    /// @inheritdoc IEcoAgentRegistry
    function requestLevelUp() external override whenNotPaused {
        Agent storage agent = _agents[msg.sender];
        require(agent.registeredAt != 0, "EcoAgentRegistry: not registered");
        require(agent.active, "EcoAgentRegistry: agent deactivated");

        AgentLevel currentLevel = agent.level;
        require(uint8(currentLevel) < uint8(AgentLevel.Steward), "EcoAgentRegistry: max level reached");

        AgentLevel nextLevel = AgentLevel(uint8(currentLevel) + 1);

        // Check stake requirement
        require(agent.stakedAmount >= _stakeRequirements[nextLevel], "EcoAgentRegistry: insufficient stake for level");

        // Check reputation threshold
        require(
            agent.reputation >= _reputationThresholds[nextLevel], "EcoAgentRegistry: insufficient reputation for level"
        );

        // Level 3 (Steward) requires Human Override Council approval
        if (nextLevel == AgentLevel.Steward) {
            require(stewardApproved[msg.sender], "EcoAgentRegistry: steward approval required");
        }

        agent.level = nextLevel;
        emit AgentLevelChanged(msg.sender, currentLevel, nextLevel);
    }

    // ──────────────────────────────────────────────
    //  Reputation & Slashing (Admin)
    // ──────────────────────────────────────────────

    /// @notice Update an agent's reputation score (called by reward/verification contracts)
    function updateReputation(address wallet, uint256 newReputation) external onlyOwner {
        Agent storage agent = _agents[wallet];
        require(agent.registeredAt != 0, "EcoAgentRegistry: not registered");

        uint256 oldRep = agent.reputation;
        agent.reputation = newReputation;

        emit AgentReputationChanged(wallet, oldRep, newReputation);
    }

    /// @notice Slash an agent's stake (called by dispute resolution / Human Override Council)
    /// @dev 50% of slashed amount is permanently burned, 50% goes to insurance pool
    function slash(address wallet, uint256 amount) external nonReentrant {
        require(
            msg.sender == owner() || msg.sender == humanOverrideCouncil, "EcoAgentRegistry: not authorized to slash"
        );
        Agent storage agent = _agents[wallet];
        require(agent.registeredAt != 0, "EcoAgentRegistry: not registered");
        require(agent.stakedAmount >= amount, "EcoAgentRegistry: slash exceeds stake");

        agent.stakedAmount -= amount;

        uint256 burnAmount = amount / 2;
        uint256 insuranceAmount = amount - burnAmount;

        // Permanently burn half via EcoToken.burn()
        if (burnAmount > 0) {
            IEcoToken(address(ecoToken)).burn(burnAmount);
        }

        // Send half to insurance pool
        if (insuranceAmount > 0 && insurancePool != address(0)) {
            ecoToken.safeTransfer(insurancePool, insuranceAmount);
        }

        emit AgentSlashed(wallet, amount);

        // Auto-deactivate/level-down if stake drops below Worker level
        if (agent.stakedAmount < _stakeRequirements[AgentLevel.Worker] && agent.level >= AgentLevel.Worker) {
            AgentLevel prevLevel = agent.level;
            agent.level = AgentLevel.Observer;
            emit AgentLevelChanged(wallet, prevLevel, AgentLevel.Observer);
        }
    }

    /// @notice Deactivate an agent (owner or operator)
    function deactivateAgent(address wallet) external {
        Agent storage agent = _agents[wallet];
        require(agent.registeredAt != 0, "EcoAgentRegistry: not registered");
        require(msg.sender == owner() || msg.sender == agent.operator, "EcoAgentRegistry: not authorized");

        agent.active = false;
        emit AgentDeactivated(wallet);
    }

    /// @notice Approve a Level 3 (Steward) upgrade — Human Override Council only
    function approveSteward(address wallet) external {
        require(msg.sender == humanOverrideCouncil, "EcoAgentRegistry: not council");
        stewardApproved[wallet] = true;
    }

    /// @notice Pause agent operations (governance only)
    function pause() external onlyOwner {
        _pause();
    }

    /// @notice Unpause agent operations (governance only)
    function unpause() external onlyOwner {
        _unpause();
    }

    // ──────────────────────────────────────────────
    //  Admin Configuration
    // ──────────────────────────────────────────────

    function setRegistrationFee(uint256 newFee) external onlyOwner {
        _registrationFee = newFee;
    }

    function setStakeRequirement(AgentLevel level, uint256 amount) external onlyOwner {
        _stakeRequirements[level] = amount;
    }

    function setReputationThreshold(AgentLevel level, uint256 threshold) external onlyOwner {
        _reputationThresholds[level] = threshold;
    }

    function setInsurancePool(address newPool) external onlyOwner {
        insurancePool = newPool;
    }

    function setHumanOverrideCouncil(address newCouncil) external onlyOwner {
        humanOverrideCouncil = newCouncil;
    }
}

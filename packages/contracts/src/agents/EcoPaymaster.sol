// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {IEcoPaymaster} from "../interfaces/IEcoPaymaster.sol";
import {IEcoAgentRegistry} from "../interfaces/IEcoAgentRegistry.sol";
import {IEntryPoint, UserOperation, PostOpMode} from "../interfaces/IERC4337.sol";

/**
 * @title EcoPaymaster
 * @author EcoStake Protocol
 * @notice ERC-4337 Account Abstraction Gas Sponsorship Paymaster for verified AI agents.
 * @dev Validates UserOperations from canonical ERC-4337 EntryPoint and sponsors gas fees
 *      for registered agents in the EcoAgentRegistry or manually whitelisted accounts.
 */
contract EcoPaymaster is IEcoPaymaster, Ownable {
    /// @notice Canonical ERC-4337 EntryPoint contract
    IEntryPoint public override entryPoint;

    /// @notice On-chain agent registry for verifying agent status
    IEcoAgentRegistry public agentRegistry;

    /// @notice Mapping of manually whitelisted or blacklisted agents
    mapping(address => bool) public override isAgentEligible;

    /// @notice Total ETH deposited directly for gas sponsorship
    uint256 public totalDeposited;

    /// @notice Total gas/ETH used for agent sponsorship
    uint256 public totalSponsored;

    event AgentEligibilitySet(address indexed agent, bool eligible);
    event AgentRegistrySet(address indexed newRegistry);
    event GasWithdrawn(address indexed recipient, uint256 amount);

    modifier onlyEntryPoint() {
        require(msg.sender == address(entryPoint), "EcoPaymaster: caller is not EntryPoint");
        _;
    }

    constructor(address initialOwner, address agentRegistryAddr) Ownable(initialOwner) {
        if (agentRegistryAddr != address(0)) {
            agentRegistry = IEcoAgentRegistry(agentRegistryAddr);
        }
    }

    // ==========================================
    // ERC-4337 Paymaster Core Implementation
    // ==========================================

    /**
     * @notice Validates that a UserOperation sender is an eligible verified AI agent.
     * @dev Called exclusively by the ERC-4337 EntryPoint during validation loop.
     * @param userOp The user operation to validate.
     * @param userOpHash Hash of the user operation.
     * @param maxCost Maximum gas cost the paymaster can be charged.
     * @return context Encoded context passed to postOp (encodes agent address and maxCost).
     * @return validationData Packed validation data (0 indicates valid with no expiry).
     */
    function validatePaymasterUserOp(
        UserOperation calldata userOp,
        bytes32 userOpHash,
        uint256 maxCost
    )
        external
        view
        override
        onlyEntryPoint
        returns (bytes memory context, uint256 validationData)
    {
        address agent = userOp.sender;

        // Verify that the user operation sender is an eligible verified agent
        require(checkEligibility(agent), "EcoPaymaster: agent not eligible for gas sponsorship");

        // Context passed to postOp contains agent address and maxCost
        context = abi.encode(agent, maxCost);

        // Return 0 for validationData: valid signature, valid forever, no timestamp restrictions
        validationData = 0;
    }

    /**
     * @notice Post-operation callback called by EntryPoint after executing the UserOperation.
     * @dev Records actual gas consumed and emits the AgentSponsored event.
     * @param mode Status of the executed UserOperation.
     * @param context Context encoded in validatePaymasterUserOp.
     * @param actualGasCost Actual gas fee charged to this paymaster in wei.
     */
    function postOp(PostOpMode mode, bytes calldata context, uint256 actualGasCost) external override onlyEntryPoint {
        (address agent,) = abi.decode(context, (address, uint256));

        totalSponsored += actualGasCost;
        emit AgentSponsored(agent, actualGasCost);
    }

    // ==========================================
    // EntryPoint & Treasury Management
    // ==========================================

    /**
     * @notice Set the canonical ERC-4337 EntryPoint contract.
     */
    function setEntryPoint(address newEntryPoint) external override onlyOwner {
        entryPoint = IEntryPoint(newEntryPoint);
        emit EntryPointSet(newEntryPoint);
    }

    /**
     * @notice Deposit ETH into the EntryPoint to back UserOperation gas payments.
     */
    function depositToEntryPoint() external payable override {
        require(address(entryPoint) != address(0), "EcoPaymaster: entryPoint not set");
        entryPoint.depositTo{value: msg.value}(address(this));
        emit EntryPointDeposit(msg.value);
    }

    /**
     * @notice Withdraw paymaster deposit from EntryPoint.
     */
    function withdrawFromEntryPoint(address payable recipient, uint256 amount) external override onlyOwner {
        require(address(entryPoint) != address(0), "EcoPaymaster: entryPoint not set");
        entryPoint.withdrawTo(recipient, amount);
        emit EntryPointWithdrawal(recipient, amount);
    }

    function setAgentRegistry(address newRegistry) external onlyOwner {
        agentRegistry = IEcoAgentRegistry(newRegistry);
        emit AgentRegistrySet(newRegistry);
    }

    function setAgentEligibility(address agent, bool eligible) external onlyOwner {
        isAgentEligible[agent] = eligible;
        emit AgentEligibilitySet(agent, eligible);
    }

    // ==========================================
    // Direct Sponsorship & Balances
    // ==========================================

    function deposit() external payable override {
        totalDeposited += msg.value;
        emit DepositReceived(msg.sender, msg.value);
    }

    function getDeposit() external view override returns (uint256) {
        return address(this).balance;
    }

    function sponsorGas(address agent) external override onlyOwner {
        require(checkEligibility(agent), "EcoPaymaster: agent not eligible");
        emit AgentSponsored(agent, tx.gasprice * 21_000);
    }

    function checkEligibility(address agent) public view override returns (bool) {
        if (isAgentEligible[agent]) {
            return true;
        }
        if (address(agentRegistry) != address(0)) {
            return agentRegistry.isAgent(agent);
        }
        return false;
    }

    function withdrawGas(address payable recipient, uint256 amount) external onlyOwner {
        require(amount <= address(this).balance, "EcoPaymaster: insufficient balance");
        recipient.transfer(amount);
        emit GasWithdrawn(recipient, amount);
    }

    receive() external payable {
        totalDeposited += msg.value;
        emit DepositReceived(msg.sender, msg.value);
    }
}

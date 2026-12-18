// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {IPaymaster, UserOperation, PostOpMode, IEntryPoint} from "./IERC4337.sol";

/**
 * @title IEcoPaymaster
 * @notice Interface for the ERC-4337 compatible paymaster that sponsors agent gas
 */
interface IEcoPaymaster is IPaymaster {
    event AgentSponsored(address indexed agent, uint256 gasUsed);
    event DepositReceived(address indexed from, uint256 amount);
    event EntryPointSet(address indexed entryPoint);
    event EntryPointDeposit(uint256 amount);
    event EntryPointWithdrawal(address indexed to, uint256 amount);

    function isAgentEligible(address agent) external view returns (bool);
    function checkEligibility(address agent) external view returns (bool);
    function sponsorGas(address agent) external;
    function deposit() external payable;
    function getDeposit() external view returns (uint256);
    function entryPoint() external view returns (IEntryPoint);
    function setEntryPoint(address newEntryPoint) external;
    function depositToEntryPoint() external payable;
    function withdrawFromEntryPoint(address payable recipient, uint256 amount) external;
}

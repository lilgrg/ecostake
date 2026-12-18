// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title IEcoTreasuryPolicy
 * @notice Interface for treasury spending caps and budget enforcement
 */
interface IEcoTreasuryPolicy {
    event QuarterlyBudgetSet(uint256 quarter, uint256 maxAmount);
    event ProjectCapSet(uint256 maxPerProject);

    /// @notice Maximum percentage of treasury that can be disbursed per quarter (in basis points)
    function quarterlyCapBps() external view returns (uint16);

    /// @notice Maximum percentage of treasury per individual project (in basis points)
    function projectCapBps() external view returns (uint16);

    /// @notice Amount disbursed in current quarter
    function currentQuarterDisbursed() external view returns (uint256);

    /// @notice Check if a disbursement amount is within policy limits
    function checkDisbursement(uint256 amount, uint256 treasuryBalance) external view returns (bool);

    /// @notice Record a disbursement
    function recordDisbursement(uint256 amount) external;
}

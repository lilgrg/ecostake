// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title IEcoBurnController
 * @notice Interface for the dynamic burn rate controller
 * @dev Controls the fee rate (0.1%–0.5%) based on network transaction volume
 */
interface IEcoBurnController {
    /// @notice Fee tier thresholds and rates
    struct FeeTier {
        uint256 minDailyTxCount;
        uint256 maxDailyTxCount;
        uint16 feeRateBps; // basis points (10 = 0.1%, 50 = 0.5%)
    }

    /// @notice Emitted when the fee rate changes due to volume shift
    event FeeRateUpdated(uint16 oldRateBps, uint16 newRateBps, uint256 dailyTxCount);

    /// @notice Emitted when fee tiers are updated by governance
    event FeeTiersUpdated(FeeTier[] tiers);

    /// @notice Get the current fee rate in basis points
    function currentFeeRateBps() external view returns (uint16);

    /// @notice Get the current daily transaction count
    function dailyTransactionCount() external view returns (uint256);

    /// @notice Record a transaction (called by EcoToken on each transfer)
    function recordTransaction() external;

    /// @notice Get the burn portion of the fee (50% of total fee)
    function burnPortionBps() external view returns (uint16);

    /// @notice Get the treasury portion of the fee (50% of total fee)
    function treasuryPortionBps() external view returns (uint16);

    /// @notice Update fee tiers (governance only)
    function updateFeeTiers(FeeTier[] calldata tiers) external;
}

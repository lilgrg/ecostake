// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title IEcoToken
 * @notice Interface for the EcoStake ERC-20 token with dynamic burn mechanics
 */
interface IEcoToken {
    /// @notice Emitted when tokens are burned via transaction fee or explicit burn
    event TokensBurned(address indexed from, uint256 amount);

    /// @notice Emitted when tokens are sent to the ecological treasury via fee
    event TreasuryFunded(address indexed from, uint256 amount);

    /// @notice Emitted when the burn controller address is updated
    event BurnControllerUpdated(address indexed oldController, address indexed newController);

    /// @notice Emitted when the treasury address is updated
    event TreasuryUpdated(address indexed oldTreasury, address indexed newTreasury);

    /// @notice Get the total amount of tokens burned since genesis
    function totalBurned() external view returns (uint256);

    /// @notice Get the burn floor — minimum circulating supply
    function burnFloor() external view returns (uint256);

    /// @notice Check if burns are still active (supply > burn floor)
    function isBurnActive() external view returns (bool);

    /// @notice Get the burn controller contract address
    function burnController() external view returns (address);

    /// @notice Get the ecological treasury address
    function treasury() external view returns (address);

    /// @notice Burn tokens from caller's balance
    function burn(uint256 amount) external;

    /// @notice Update the burn controller (governance only)
    function setBurnController(address newController) external;

    /// @notice Update the treasury address (governance only)
    function setTreasury(address newTreasury) external;
}

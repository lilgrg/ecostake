// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {IEcoBurnController} from "../interfaces/IEcoBurnController.sol";

/**
 * @title EcoBurnController
 * @author EcoStake Protocol
 * @notice Dynamic fee rate controller that adjusts the burn/treasury fee (0.1%–0.5%)
 *         based on rolling daily transaction volume.
 * @dev The fee is split 50/50 between permanent burn and the ecological treasury.
 *      Fee tiers are governance-adjustable via the owner (EcoGovernor timelock).
 *
 *      Default tiers:
 *        - < 10,000 daily txs  → 0.10% (10 bps)
 *        - 10K–100K daily txs  → 0.25% (25 bps)
 *        - 100K–1M daily txs   → 0.40% (40 bps)
 *        - > 1M daily txs      → 0.50% (50 bps)
 */
contract EcoBurnController is IEcoBurnController, Ownable {
    // ──────────────────────────────────────────────
    //  State
    // ──────────────────────────────────────────────

    /// @notice Authorized EcoToken address permitted to record transactions
    address public ecoToken;

    /// @dev Array of fee tiers sorted by minDailyTxCount ascending
    FeeTier[] private _feeTiers;

    /// @dev Transaction count for each day (dayIndex → count)
    mapping(uint256 => uint256) private _dailyCounts;

    /// @dev The day index when the contract was deployed
    uint256 private immutable _genesisDay;

    /// @dev Cached current fee rate to avoid recomputation on every call
    uint16 private _cachedFeeRate;

    /// @dev The day index for which the cached fee rate was computed
    uint256 private _cachedDay;

    // ──────────────────────────────────────────────
    //  Constants
    // ──────────────────────────────────────────────

    uint16 public constant MAX_FEE_BPS = 50; // 0.5% absolute maximum
    uint16 public constant MIN_FEE_BPS = 10; // 0.1% absolute minimum
    uint256 private constant SECONDS_PER_DAY = 86_400;

    event EcoTokenUpdated(address indexed oldToken, address indexed newToken);

    // ──────────────────────────────────────────────
    //  Modifiers
    // ──────────────────────────────────────────────

    modifier onlyToken() {
        require(msg.sender == ecoToken, "EcoBurnController: caller is not EcoToken");
        _;
    }

    // ──────────────────────────────────────────────
    //  Constructor
    // ──────────────────────────────────────────────

    constructor(address initialOwner) Ownable(initialOwner) {
        _genesisDay = block.timestamp / SECONDS_PER_DAY;

        // Default fee tiers per whitepaper
        _feeTiers.push(FeeTier({minDailyTxCount: 0, maxDailyTxCount: 10_000, feeRateBps: 10}));
        _feeTiers.push(FeeTier({minDailyTxCount: 10_000, maxDailyTxCount: 100_000, feeRateBps: 25}));
        _feeTiers.push(FeeTier({minDailyTxCount: 100_000, maxDailyTxCount: 1_000_000, feeRateBps: 40}));
        _feeTiers.push(FeeTier({minDailyTxCount: 1_000_000, maxDailyTxCount: type(uint256).max, feeRateBps: 50}));

        _cachedFeeRate = 10; // Start at minimum
        _cachedDay = _genesisDay;
    }

    // ──────────────────────────────────────────────
    //  Views
    // ──────────────────────────────────────────────

    /// @inheritdoc IEcoBurnController
    function currentFeeRateBps() public view override returns (uint16) {
        uint256 today = block.timestamp / SECONDS_PER_DAY;
        if (today == _cachedDay) {
            return _cachedFeeRate;
        }
        // If we're on a new day, compute from yesterday's count
        uint256 yesterday = today - 1;
        uint256 yesterdayCount = _dailyCounts[yesterday];
        return _computeFeeRate(yesterdayCount);
    }

    /// @inheritdoc IEcoBurnController
    function dailyTransactionCount() external view override returns (uint256) {
        uint256 today = block.timestamp / SECONDS_PER_DAY;
        return _dailyCounts[today];
    }

    /// @inheritdoc IEcoBurnController
    function burnPortionBps() external view override returns (uint16) {
        uint16 feeRate = currentFeeRateBps();
        return feeRate / 2;
    }

    /// @inheritdoc IEcoBurnController
    function treasuryPortionBps() external view override returns (uint16) {
        uint16 feeRate = currentFeeRateBps();
        return feeRate - (feeRate / 2); // handles odd bps
    }

    /// @notice Get the number of fee tiers
    function feeTierCount() external view returns (uint256) {
        return _feeTiers.length;
    }

    /// @notice Get a specific fee tier
    function getFeeTier(uint256 index) external view returns (FeeTier memory) {
        require(index < _feeTiers.length, "EcoBurnController: invalid tier index");
        return _feeTiers[index];
    }

    // ──────────────────────────────────────────────
    //  State-Changing
    // ──────────────────────────────────────────────

    /// @notice Set authorized EcoToken contract address
    function setEcoToken(address newEcoToken) external onlyOwner {
        require(newEcoToken != address(0), "EcoBurnController: zero address");
        address oldToken = ecoToken;
        ecoToken = newEcoToken;
        emit EcoTokenUpdated(oldToken, newEcoToken);
    }

    /// @inheritdoc IEcoBurnController
    function recordTransaction() external override onlyToken {
        uint256 today = block.timestamp / SECONDS_PER_DAY;
        _dailyCounts[today]++;

        // Refresh cached rate if we've crossed into a new day
        if (today != _cachedDay) {
            uint256 yesterday = today - 1;
            uint256 yesterdayCount = _dailyCounts[yesterday];
            uint16 newRate = _computeFeeRate(yesterdayCount);

            if (newRate != _cachedFeeRate) {
                emit FeeRateUpdated(_cachedFeeRate, newRate, yesterdayCount);
                _cachedFeeRate = newRate;
            }
            _cachedDay = today;
        }
    }

    /// @inheritdoc IEcoBurnController
    function updateFeeTiers(FeeTier[] calldata tiers) external override onlyOwner {
        require(tiers.length >= 2, "EcoBurnController: need at least 2 tiers");

        // Validate tiers
        for (uint256 i = 0; i < tiers.length; i++) {
            require(tiers[i].feeRateBps >= MIN_FEE_BPS, "EcoBurnController: fee below minimum");
            require(tiers[i].feeRateBps <= MAX_FEE_BPS, "EcoBurnController: fee above maximum");
            require(tiers[i].minDailyTxCount < tiers[i].maxDailyTxCount, "EcoBurnController: invalid range");

            if (i > 0) {
                require(
                    tiers[i].minDailyTxCount >= tiers[i - 1].maxDailyTxCount,
                    "EcoBurnController: tiers must not overlap"
                );
            }
        }

        // Clear and replace
        delete _feeTiers;
        for (uint256 i = 0; i < tiers.length; i++) {
            _feeTiers.push(tiers[i]);
        }

        emit FeeTiersUpdated(tiers);
    }

    // ──────────────────────────────────────────────
    //  Internal
    // ──────────────────────────────────────────────

    function _computeFeeRate(uint256 txCount) private view returns (uint16) {
        for (uint256 i = 0; i < _feeTiers.length; i++) {
            if (txCount >= _feeTiers[i].minDailyTxCount && txCount < _feeTiers[i].maxDailyTxCount) {
                return _feeTiers[i].feeRateBps;
            }
        }
        // Fallback to maximum if no tier matches
        return MAX_FEE_BPS;
    }
}

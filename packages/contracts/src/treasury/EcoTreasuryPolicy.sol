// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {IEcoTreasuryPolicy} from "../interfaces/IEcoTreasuryPolicy.sol";

/**
 * @title EcoTreasuryPolicy
 * @author EcoStake Protocol
 * @notice Enforces treasury spending caps: max 10% per quarter, max 2% per project.
 */
contract EcoTreasuryPolicy is IEcoTreasuryPolicy, Ownable {
    uint16 private _quarterlyCapBps = 1000; // 10%
    uint16 private _projectCapBps = 200; // 2%

    uint256 private _currentQuarterStart;
    uint256 private _currentQuarterDisbursed;

    uint256 private constant QUARTER_DURATION = 90 days;

    address public treasury;

    event TreasuryAddressUpdated(address indexed oldTreasury, address indexed newTreasury);
    event QuarterlyCapUpdated(uint16 oldCap, uint16 newCap);
    event ProjectCapUpdated(uint16 oldCap, uint16 newCap);

    constructor(address initialOwner) Ownable(initialOwner) {
        _currentQuarterStart = block.timestamp;
    }

    function setTreasury(address newTreasury) external onlyOwner {
        address oldTreasury = treasury;
        treasury = newTreasury;
        emit TreasuryAddressUpdated(oldTreasury, newTreasury);
    }

    function quarterlyCapBps() external view override returns (uint16) {
        return _quarterlyCapBps;
    }

    function projectCapBps() external view override returns (uint16) {
        return _projectCapBps;
    }

    function currentQuarterDisbursed() external view override returns (uint256) {
        if (block.timestamp >= _currentQuarterStart + QUARTER_DURATION) {
            return 0; // New quarter, counter resets
        }
        return _currentQuarterDisbursed;
    }

    function checkDisbursement(uint256 amount, uint256 treasuryBalance) external view override returns (bool) {
        uint256 quarterlyMax = (treasuryBalance * _quarterlyCapBps) / 10_000;
        uint256 projectMax = (treasuryBalance * _projectCapBps) / 10_000;

        uint256 disbursedThisQuarter = _currentQuarterDisbursed;
        if (block.timestamp >= _currentQuarterStart + QUARTER_DURATION) {
            disbursedThisQuarter = 0;
        }

        if (amount > projectMax) return false;
        if (disbursedThisQuarter + amount > quarterlyMax) return false;

        return true;
    }

    function recordDisbursement(uint256 amount) external override {
        require(msg.sender == treasury, "EcoTreasuryPolicy: not authorized");
        if (block.timestamp >= _currentQuarterStart + QUARTER_DURATION) {
            _currentQuarterStart = block.timestamp;
            _currentQuarterDisbursed = 0;
        }
        _currentQuarterDisbursed += amount;
    }

    function setQuarterlyCap(uint16 capBps) external onlyOwner {
        require(capBps <= 2500, "EcoTreasuryPolicy: cap too high"); // Max 25%
        uint16 oldCap = _quarterlyCapBps;
        _quarterlyCapBps = capBps;
        emit QuarterlyCapUpdated(oldCap, capBps);
    }

    function setProjectCap(uint16 capBps) external onlyOwner {
        require(capBps <= 1000, "EcoTreasuryPolicy: cap too high"); // Max 10%
        uint16 oldCap = _projectCapBps;
        _projectCapBps = capBps;
        emit ProjectCapUpdated(oldCap, capBps);
    }
}

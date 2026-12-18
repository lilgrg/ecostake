// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {TimelockController} from "@openzeppelin/contracts/governance/TimelockController.sol";

/**
 * @title EcoTimelock
 * @author EcoStake Protocol
 * @notice TimelockController for EcoStake DAO governance with default 48-hour execution delay.
 */
contract EcoTimelock is TimelockController {
    /**
     * @param minDelay Initial minimum delay in seconds (default 48 hours = 172800)
     * @param proposers List of addresses permitted to propose operations (typically EcoGovernor)
     * @param executors List of addresses permitted to execute operations (typically address(0) for open execution or
     * Governor)
     * @param admin Optional admin address (typically renounced after setup or set to deployer)
     */
    constructor(
        uint256 minDelay,
        address[] memory proposers,
        address[] memory executors,
        address admin
    )
        TimelockController(minDelay, proposers, executors, admin)
    {}
}

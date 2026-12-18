// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console} from "forge-std/Script.sol";
import {EcoToken} from "../src/token/EcoToken.sol";
import {EcoBurnController} from "../src/token/EcoBurnController.sol";
import {EcoTreasury} from "../src/treasury/EcoTreasury.sol";
import {EcoTreasuryPolicy} from "../src/treasury/EcoTreasuryPolicy.sol";
import {EcoAgentRegistry} from "../src/agents/EcoAgentRegistry.sol";
import {EcoAgentInsurance} from "../src/agents/EcoAgentInsurance.sol";
import {EcoPaymaster} from "../src/agents/EcoPaymaster.sol";
import {EcoProjectRegistry} from "../src/ecosystem/EcoProjectRegistry.sol";
import {EcoMRVOracle} from "../src/ecosystem/EcoMRVOracle.sol";
import {EcoStaking} from "../src/ecosystem/EcoStaking.sol";
import {EcoHumanOverride} from "../src/governance/EcoHumanOverride.sol";
import {EcoTimelock} from "../src/governance/EcoTimelock.sol";
import {EcoGovernor} from "../src/governance/EcoGovernor.sol";
import {EcoVesting} from "../src/governance/EcoVesting.sol";

/**
 * @title Deploy
 * @notice Full deployment script for all 13 EcoStake Protocol contracts
 */
contract Deploy is Script {
    struct Deployment {
        EcoBurnController burnController;
        EcoToken token;
        EcoTreasury treasury;
        EcoTreasuryPolicy treasuryPolicy;
        EcoHumanOverride humanOverride;
        EcoAgentInsurance insurance;
        EcoAgentRegistry agentRegistry;
        EcoPaymaster paymaster;
        EcoProjectRegistry projectRegistry;
        EcoMRVOracle mrvOracle;
        EcoStaking staking;
        EcoVesting vesting;
        EcoTimelock timelock;
        EcoGovernor governor;
    }

    function run() external {
        uint256 deployerPrivateKey = vm.envUint("DEPLOYER_PRIVATE_KEY");
        address deployer = vm.addr(deployerPrivateKey);

        console.log("Deployer:", deployer);
        console.log("Chain ID:", block.chainid);

        vm.startBroadcast(deployerPrivateKey);
        Deployment memory d;

        // 1. Core Token & Burn Controller
        d.burnController = new EcoBurnController(deployer);
        console.log("EcoBurnController:", address(d.burnController));

        // Token initialized with deployer as placeholder treasury until EcoTreasury is deployed
        d.token = new EcoToken(deployer, deployer, address(d.burnController));
        console.log("EcoToken:", address(d.token));

        // Authorize EcoToken in EcoBurnController
        d.burnController.setEcoToken(address(d.token));

        // 2. Treasury & Policy
        d.treasury = new EcoTreasury(deployer, address(d.token));
        console.log("EcoTreasury:", address(d.treasury));
        d.token.setTreasury(address(d.treasury));

        d.treasuryPolicy = new EcoTreasuryPolicy(deployer);
        console.log("EcoTreasuryPolicy:", address(d.treasuryPolicy));
        d.treasuryPolicy.setTreasury(address(d.treasury));
        d.treasury.setPolicyContract(address(d.treasuryPolicy));

        // 3. Council (7 distinct members) & Insurance
        address[] memory councilMembers = new address[](7);
        for (uint256 i = 0; i < 7; i++) {
            councilMembers[i] = vm.addr(uint256(keccak256(abi.encodePacked("ecostake_council_seat_", i))));
        }
        d.humanOverride = new EcoHumanOverride(deployer, councilMembers);
        console.log("EcoHumanOverride:", address(d.humanOverride));

        d.insurance = new EcoAgentInsurance(deployer, address(d.token), address(d.humanOverride));
        console.log("EcoAgentInsurance:", address(d.insurance));

        // 4. Agents & Paymaster
        d.agentRegistry =
            new EcoAgentRegistry(deployer, address(d.token), address(d.insurance), address(d.humanOverride), 100 ether);
        console.log("EcoAgentRegistry:", address(d.agentRegistry));

        d.paymaster = new EcoPaymaster(deployer, address(d.agentRegistry));
        console.log("EcoPaymaster:", address(d.paymaster));

        // 5. Ecosystem
        d.projectRegistry = new EcoProjectRegistry(deployer, address(d.token), 50 ether);
        console.log("EcoProjectRegistry:", address(d.projectRegistry));

        d.mrvOracle = new EcoMRVOracle(deployer, address(d.token), 1 ether);
        console.log("EcoMRVOracle:", address(d.mrvOracle));
        d.mrvOracle.setAuthorizedVerifier(deployer, true);

        d.staking = new EcoStaking(deployer, address(d.token));
        console.log("EcoStaking:", address(d.staking));

        d.vesting = new EcoVesting(deployer, address(d.token));
        console.log("EcoVesting:", address(d.vesting));

        // 6. Governance
        address[] memory proposers = new address[](0);
        address[] memory executors = new address[](1);
        executors[0] = address(0);

        d.timelock = new EcoTimelock(48 hours, proposers, executors, deployer);
        console.log("EcoTimelock:", address(d.timelock));

        d.governor = new EcoGovernor(d.token, d.timelock, d.agentRegistry, 7200, 50_400, 100_000 ether, 4);
        console.log("EcoGovernor:", address(d.governor));

        d.timelock.grantRole(d.timelock.PROPOSER_ROLE(), address(d.governor));
        d.timelock.grantRole(d.timelock.CANCELLER_ROLE(), address(d.governor));

        // 7. Fee exemptions
        d.token.setFeeExempt(address(d.treasury), true);
        d.token.setFeeExempt(address(d.insurance), true);
        d.token.setFeeExempt(address(d.agentRegistry), true);
        d.token.setFeeExempt(address(d.staking), true);
        d.token.setFeeExempt(address(d.projectRegistry), true);
        d.token.setFeeExempt(address(d.mrvOracle), true);
        d.token.setFeeExempt(address(d.vesting), true);

        vm.stopBroadcast();
        console.log("\n=== Deployment Complete ===");
    }
}

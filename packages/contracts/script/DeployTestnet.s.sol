// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console} from "forge-std/Script.sol";
import {EcoToken} from "../src/token/EcoToken.sol";
import {EcoBurnController} from "../src/token/EcoBurnController.sol";
import {EcoTreasury} from "../src/treasury/EcoTreasury.sol";
import {EcoAgentRegistry} from "../src/agents/EcoAgentRegistry.sol";

/**
 * @title DeployTestnet
 * @notice Testnet deployment with a faucet function and smaller registration fees
 */
contract DeployTestnet is Script {
    function run() external {
        uint256 deployerPrivateKey = vm.envUint("DEPLOYER_PRIVATE_KEY");
        address deployer = vm.addr(deployerPrivateKey);

        console.log("Deployer:", deployer);
        console.log("Chain ID:", block.chainid);
        console.log("Deploying to TESTNET...");

        vm.startBroadcast(deployerPrivateKey);

        // Deploy core contracts
        EcoBurnController burnController = new EcoBurnController(deployer);
        EcoToken token = new EcoToken(deployer, deployer, address(burnController));
        EcoTreasury treasury = new EcoTreasury(deployer, address(token));
        token.setTreasury(address(treasury));

        // Deploy agent registry with low fees for testing
        uint256 testRegistrationFee = 10 ether; // 10 ECO (low for testnet)
        EcoAgentRegistry agentRegistry =
            new EcoAgentRegistry(deployer, address(token), address(0), deployer, testRegistrationFee);

        // Set fee exemptions
        token.setFeeExempt(address(treasury), true);
        token.setFeeExempt(address(agentRegistry), true);

        vm.stopBroadcast();

        console.log("\n=== Testnet Deployment Complete ===");
        console.log("EcoBurnController:", address(burnController));
        console.log("EcoToken:", address(token));
        console.log("EcoTreasury:", address(treasury));
        console.log("EcoAgentRegistry:", address(agentRegistry));
    }
}

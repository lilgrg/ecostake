// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console} from "forge-std/Script.sol";
import {EcoToken} from "../src/token/EcoToken.sol";
import {EcoBurnController} from "../src/token/EcoBurnController.sol";

/**
 * @title DeployToken
 * @notice Deploy only the token and burn controller (for testing or staging)
 */
contract DeployToken is Script {
    function run() external {
        uint256 deployerPrivateKey = vm.envUint("DEPLOYER_PRIVATE_KEY");
        address deployer = vm.addr(deployerPrivateKey);

        vm.startBroadcast(deployerPrivateKey);

        EcoBurnController burnController = new EcoBurnController(deployer);
        console.log("EcoBurnController:", address(burnController));

        EcoToken token = new EcoToken(deployer, deployer, address(burnController));
        console.log("EcoToken:", address(token));

        vm.stopBroadcast();
    }
}

// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {EcoPaymaster} from "../../src/agents/EcoPaymaster.sol";
import {EcoAgentRegistry} from "../../src/agents/EcoAgentRegistry.sol";
import {EcoToken} from "../../src/token/EcoToken.sol";
import {EcoBurnController} from "../../src/token/EcoBurnController.sol";
import {UserOperation, PostOpMode, IEntryPoint} from "../../src/interfaces/IERC4337.sol";

contract MockEntryPoint is IEntryPoint {
    mapping(address => uint256) public deposits;

    function depositTo(address account) external payable override {
        deposits[account] += msg.value;
    }

    function withdrawTo(address payable withdrawAddress, uint256 withdrawAmount) external override {
        require(deposits[msg.sender] >= withdrawAmount, "insufficient deposit");
        deposits[msg.sender] -= withdrawAmount;
        withdrawAddress.transfer(withdrawAmount);
    }

    function getDepositInfo(
        address account
    )
        external
        view
        override
        returns (uint112 deposit, bool staked, uint112 stake, uint32 unstakeDelaySec, uint48 withdrawTime)
    {
        return (uint112(deposits[account]), false, 0, 0, 0);
    }

    function balanceOf(address account) external view override returns (uint256) {
        return deposits[account];
    }

    receive() external payable {}
}

contract EcoPaymasterTest is Test {
    EcoPaymaster public paymaster;
    EcoAgentRegistry public registry;
    EcoToken public token;
    EcoBurnController public burnController;
    MockEntryPoint public mockEntryPoint;

    address public owner = makeAddr("owner");
    address public agent1 = makeAddr("agent1");
    address public nonAgent = makeAddr("nonAgent");

    event AgentSponsored(address indexed agent, uint256 gasUsed);

    function setUp() public {
        vm.startPrank(owner);
        burnController = new EcoBurnController(owner);
        token = new EcoToken(owner, makeAddr("treasury"), address(burnController));
        registry = new EcoAgentRegistry(owner, address(token), makeAddr("insurance"), makeAddr("council"), 100 ether);

        paymaster = new EcoPaymaster(owner, address(registry));
        mockEntryPoint = new MockEntryPoint();
        paymaster.setEntryPoint(address(mockEntryPoint));

        // Deposit 10 ETH into paymaster
        vm.deal(owner, 20 ether);
        paymaster.deposit{value: 10 ether}();
        vm.stopPrank();

        // Register agent1
        vm.startPrank(owner);
        token.setFeeExempt(address(registry), true);
        token.transfer(agent1, 1000 ether);
        vm.stopPrank();

        vm.startPrank(agent1);
        token.approve(address(registry), 100 ether);
        registry.registerAgent("ipfs://agent1");
        vm.stopPrank();
    }

    function test_deposit_and_balance() public view {
        assertEq(paymaster.getDeposit(), 10 ether);
        assertEq(paymaster.totalDeposited(), 10 ether);
    }

    function test_agent_eligibility_via_registry() public view {
        assertTrue(paymaster.checkEligibility(agent1));
        assertFalse(paymaster.checkEligibility(nonAgent));
    }

    function test_manual_agent_eligibility() public {
        vm.prank(owner);
        paymaster.setAgentEligibility(nonAgent, true);
        assertTrue(paymaster.checkEligibility(nonAgent));
    }

    function test_sponsor_gas_and_withdraw() public {
        vm.prank(owner);
        paymaster.sponsorGas(agent1);

        address payable recipient = payable(makeAddr("recipient"));
        vm.prank(owner);
        paymaster.withdrawGas(recipient, 2 ether);

        assertEq(recipient.balance, 2 ether);
        assertEq(paymaster.getDeposit(), 8 ether);
    }

    function test_set_entry_point() public {
        address newEp = makeAddr("newEntryPoint");
        vm.prank(owner);
        paymaster.setEntryPoint(newEp);
        assertEq(address(paymaster.entryPoint()), newEp);
    }

    function test_entry_point_deposit_and_withdraw() public {
        vm.startPrank(owner);
        paymaster.depositToEntryPoint{value: 3 ether}();
        assertEq(mockEntryPoint.balanceOf(address(paymaster)), 3 ether);

        address payable recipient = payable(makeAddr("epRecipient"));
        paymaster.withdrawFromEntryPoint(recipient, 1 ether);
        assertEq(mockEntryPoint.balanceOf(address(paymaster)), 2 ether);
        assertEq(recipient.balance, 1 ether);
        vm.stopPrank();
    }

    function test_validatePaymasterUserOp_success_for_registered_agent() public {
        UserOperation memory userOp = UserOperation({
            sender: agent1,
            nonce: 0,
            initCode: "",
            callData: "",
            callGasLimit: 100_000,
            verificationGasLimit: 100_000,
            preVerificationGas: 21_000,
            maxFeePerGas: 1 gwei,
            maxPriorityFeePerGas: 1 gwei,
            paymasterAndData: abi.encodePacked(address(paymaster)),
            signature: ""
        });

        vm.prank(address(mockEntryPoint));
        (bytes memory context, uint256 validationData) =
            paymaster.validatePaymasterUserOp(userOp, bytes32(0), 0.01 ether);

        assertEq(validationData, 0); // 0 = valid
        (address decodedAgent, uint256 decodedMaxCost) = abi.decode(context, (address, uint256));
        assertEq(decodedAgent, agent1);
        assertEq(decodedMaxCost, 0.01 ether);
    }

    function test_validatePaymasterUserOp_reverts_if_caller_not_entrypoint() public {
        UserOperation memory userOp = UserOperation({
            sender: agent1,
            nonce: 0,
            initCode: "",
            callData: "",
            callGasLimit: 100_000,
            verificationGasLimit: 100_000,
            preVerificationGas: 21_000,
            maxFeePerGas: 1 gwei,
            maxPriorityFeePerGas: 1 gwei,
            paymasterAndData: abi.encodePacked(address(paymaster)),
            signature: ""
        });

        vm.prank(owner);
        vm.expectRevert("EcoPaymaster: caller is not EntryPoint");
        paymaster.validatePaymasterUserOp(userOp, bytes32(0), 0.01 ether);
    }

    function test_validatePaymasterUserOp_reverts_if_agent_not_eligible() public {
        UserOperation memory userOp = UserOperation({
            sender: nonAgent,
            nonce: 0,
            initCode: "",
            callData: "",
            callGasLimit: 100_000,
            verificationGasLimit: 100_000,
            preVerificationGas: 21_000,
            maxFeePerGas: 1 gwei,
            maxPriorityFeePerGas: 1 gwei,
            paymasterAndData: abi.encodePacked(address(paymaster)),
            signature: ""
        });

        vm.prank(address(mockEntryPoint));
        vm.expectRevert("EcoPaymaster: agent not eligible for gas sponsorship");
        paymaster.validatePaymasterUserOp(userOp, bytes32(0), 0.01 ether);
    }

    function test_postOp_tracks_gas_and_emits_event() public {
        bytes memory context = abi.encode(agent1, 0.01 ether);
        uint256 actualGasCost = 0.003 ether;

        vm.expectEmit(true, false, false, true, address(paymaster));
        emit AgentSponsored(agent1, actualGasCost);

        vm.prank(address(mockEntryPoint));
        paymaster.postOp(PostOpMode.opSucceeded, context, actualGasCost);

        assertEq(paymaster.totalSponsored(), actualGasCost);
    }

    function test_postOp_reverts_if_caller_not_entrypoint() public {
        bytes memory context = abi.encode(agent1, 0.01 ether);

        vm.prank(owner);
        vm.expectRevert("EcoPaymaster: caller is not EntryPoint");
        paymaster.postOp(PostOpMode.opSucceeded, context, 0.003 ether);
    }
}

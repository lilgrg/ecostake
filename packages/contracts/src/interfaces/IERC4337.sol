// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title UserOperation
 * @notice Standard ERC-4337 UserOperation struct
 */
struct UserOperation {
    address sender;
    uint256 nonce;
    bytes initCode;
    bytes callData;
    uint256 callGasLimit;
    uint256 verificationGasLimit;
    uint256 preVerificationGas;
    uint256 maxFeePerGas;
    uint256 maxPriorityFeePerGas;
    bytes paymasterAndData;
    bytes signature;
}

/**
 * @notice Mode for postOp execution
 */
enum PostOpMode {
    opSucceeded, // UserOp succeeded
    opReverted, // UserOp reverted (still paymaster pays)
    postOpReverted // Simulation only
}

/**
 * @title IPaymaster
 * @notice Standard ERC-4337 Paymaster interface
 */
interface IPaymaster {
    function validatePaymasterUserOp(
        UserOperation calldata userOp,
        bytes32 userOpHash,
        uint256 maxCost
    )
        external
        returns (bytes memory context, uint256 validationData);

    function postOp(PostOpMode mode, bytes calldata context, uint256 actualGasCost) external;
}

/**
 * @title IEntryPoint
 * @notice Minimal ERC-4337 EntryPoint interface for paymasters
 */
interface IEntryPoint {
    function depositTo(address account) external payable;

    function withdrawTo(address payable withdrawAddress, uint256 withdrawAmount) external;

    function getDepositInfo(
        address account
    )
        external
        view
        returns (uint112 deposit, bool staked, uint112 stake, uint32 unstakeDelaySec, uint48 withdrawTime);

    function balanceOf(address account) external view returns (uint256);
}

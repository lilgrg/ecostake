// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import {IEcoMRVOracle} from "../interfaces/IEcoMRVOracle.sol";

/**
 * @title EcoMRVOracle
 * @author EcoStake Protocol
 * @notice MRV (Measurement, Reporting & Verification) oracle.
 *         Accepts cross-validated ecological data and creates on-chain attestations.
 *         Paid query credit mechanism enforces token utility for programmatic on-chain queries.
 */
contract EcoMRVOracle is IEcoMRVOracle, Ownable {
    using SafeERC20 for IERC20;

    IERC20 public immutable ecoToken;
    uint256 private _queryFee;
    uint256 private _attestationCounter;

    mapping(bytes32 => Attestation) private _attestations;
    mapping(bytes32 => bytes32[]) private _projectAttestations;

    /// @notice Number of paid query credits per address
    mapping(address => uint256) public queryCredits;

    /// @notice Authorized verifier agents that can submit attestations
    mapping(address => bool) public authorizedVerifiers;

    constructor(address initialOwner, address ecoTokenAddr, uint256 initialQueryFee) Ownable(initialOwner) {
        ecoToken = IERC20(ecoTokenAddr);
        _queryFee = initialQueryFee;
    }

    function queryFee() external view override returns (uint256) {
        return _queryFee;
    }

    function submitAttestation(Attestation calldata attestation) external override returns (bytes32) {
        require(authorizedVerifiers[msg.sender], "EcoMRVOracle: not authorized verifier");
        require(attestation.confidenceScore <= 100, "EcoMRVOracle: invalid confidence");
        require(attestation.verifierAgents.length > 0, "EcoMRVOracle: no verifiers");

        _attestationCounter++;
        bytes32 attestationId = keccak256(abi.encodePacked(attestation.projectId, _attestationCounter, block.timestamp));

        _attestations[attestationId] = attestation;
        _projectAttestations[attestation.projectId].push(attestationId);

        emit AttestationCreated(attestation.projectId, attestationId, attestation.confidenceScore);
        return attestationId;
    }

    /// @notice Free view function for general transparency and off-chain indexing
    function getAttestation(bytes32 attestationId) external view override returns (Attestation memory) {
        return _attestations[attestationId];
    }

    /// @notice Gated programmatic query function that consumes 1 query credit
    function queryAttestation(bytes32 attestationId) external override returns (Attestation memory) {
        if (msg.sender != owner() && !authorizedVerifiers[msg.sender] && _queryFee > 0) {
            require(queryCredits[msg.sender] > 0, "EcoMRVOracle: insufficient query credits");
            queryCredits[msg.sender]--;
        }
        require(_attestations[attestationId].timestamp != 0, "EcoMRVOracle: invalid attestation");
        return _attestations[attestationId];
    }

    function getProjectAttestations(bytes32 projectId) external view override returns (bytes32[] memory) {
        return _projectAttestations[projectId];
    }

    /// @notice Pay query fee in ECO to purchase 1 query credit
    function payForQuery() external {
        if (_queryFee > 0) {
            ecoToken.safeTransferFrom(msg.sender, address(this), _queryFee);
        }
        queryCredits[msg.sender]++;
        emit QueryPaid(msg.sender, queryCredits[msg.sender]);
    }

    function setQueryFee(uint256 newFee) external onlyOwner {
        uint256 oldFee = _queryFee;
        _queryFee = newFee;
        emit QueryFeeUpdated(oldFee, newFee);
    }

    function setAuthorizedVerifier(address verifier, bool authorized) external onlyOwner {
        authorizedVerifiers[verifier] = authorized;
    }
}

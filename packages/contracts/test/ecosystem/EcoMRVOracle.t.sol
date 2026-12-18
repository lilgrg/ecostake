// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {EcoMRVOracle} from "../../src/ecosystem/EcoMRVOracle.sol";
import {EcoToken} from "../../src/token/EcoToken.sol";
import {EcoBurnController} from "../../src/token/EcoBurnController.sol";
import {IEcoMRVOracle} from "../../src/interfaces/IEcoMRVOracle.sol";

contract EcoMRVOracleTest is Test {
    EcoMRVOracle public oracle;
    EcoToken public token;
    EcoBurnController public burnController;

    address public owner = makeAddr("owner");
    address public verifier = makeAddr("verifier");
    address public querier = makeAddr("querier");

    uint256 public constant QUERY_FEE = 1 ether;

    function setUp() public {
        vm.startPrank(owner);
        burnController = new EcoBurnController(owner);
        token = new EcoToken(owner, makeAddr("treasury"), address(burnController));
        burnController.setEcoToken(address(token));
        oracle = new EcoMRVOracle(owner, address(token), QUERY_FEE);

        oracle.setAuthorizedVerifier(verifier, true);

        token.setFeeExempt(address(oracle), true);
        token.transfer(querier, 100 ether);
        vm.stopPrank();
    }

    function _createSampleAttestation() internal returns (bytes32) {
        address[] memory verifiers = new address[](1);
        verifiers[0] = verifier;

        string[] memory evidenceURIs = new string[](1);
        evidenceURIs[0] = "ipfs://satellite-evidence";

        bytes32 projectId = keccak256("project-1");

        IEcoMRVOracle.Attestation memory attestation = IEcoMRVOracle.Attestation({
            projectId: projectId,
            impactCategory: "Reforestation",
            metricName: "CanopyCoverage_m2",
            metricValue: 50_000,
            metricUnit: "m2",
            confidenceScore: 92,
            geoLocation: "8828308281fffff",
            timestamp: block.timestamp,
            verifierAgents: verifiers,
            evidenceURIs: evidenceURIs
        });

        vm.prank(verifier);
        return oracle.submitAttestation(attestation);
    }

    function test_submit_and_get_attestation() public {
        bytes32 attestationId = _createSampleAttestation();
        assertTrue(attestationId != bytes32(0));

        IEcoMRVOracle.Attestation memory retrieved = oracle.getAttestation(attestationId);
        assertEq(retrieved.impactCategory, "Reforestation");
        assertEq(retrieved.confidenceScore, 92);
        assertEq(retrieved.metricValue, 50_000);

        bytes32[] memory projectAttestations = oracle.getProjectAttestations(keccak256("project-1"));
        assertEq(projectAttestations.length, 1);
        assertEq(projectAttestations[0], attestationId);
    }

    function test_unauthorized_verifier_reverts() public {
        address[] memory verifiers = new address[](1);
        verifiers[0] = makeAddr("random");
        string[] memory evidenceURIs = new string[](0);

        IEcoMRVOracle.Attestation memory attestation = IEcoMRVOracle.Attestation({
            projectId: keccak256("project-1"),
            impactCategory: "Ocean Cleanup",
            metricName: "Debris_kg",
            metricValue: 10_000,
            metricUnit: "kg",
            confidenceScore: 88,
            geoLocation: "geo-hash",
            timestamp: block.timestamp,
            verifierAgents: verifiers,
            evidenceURIs: evidenceURIs
        });

        vm.prank(makeAddr("random"));
        vm.expectRevert("EcoMRVOracle: not authorized verifier");
        oracle.submitAttestation(attestation);
    }

    function test_pay_query_fee_and_query_attestation() public {
        bytes32 attestationId = _createSampleAttestation();

        // Querier with no credits trying to queryAttestation reverts
        vm.prank(querier);
        vm.expectRevert("EcoMRVOracle: insufficient query credits");
        oracle.queryAttestation(attestationId);

        // Querier buys 2 query credits
        vm.startPrank(querier);
        token.approve(address(oracle), QUERY_FEE * 2);
        oracle.payForQuery();
        oracle.payForQuery();
        assertEq(oracle.queryCredits(querier), 2);

        // First query succeeds and decrements credit to 1
        IEcoMRVOracle.Attestation memory att = oracle.queryAttestation(attestationId);
        assertEq(att.metricValue, 50_000);
        assertEq(oracle.queryCredits(querier), 1);

        // Second query succeeds and decrements credit to 0
        oracle.queryAttestation(attestationId);
        assertEq(oracle.queryCredits(querier), 0);

        // Third query reverts
        vm.expectRevert("EcoMRVOracle: insufficient query credits");
        oracle.queryAttestation(attestationId);
        vm.stopPrank();

        assertEq(token.balanceOf(address(oracle)), QUERY_FEE * 2);
    }

    function test_verifier_and_owner_exempt_from_credits() public {
        bytes32 attestationId = _createSampleAttestation();

        // Verifier can call queryAttestation without paying credits
        vm.prank(verifier);
        IEcoMRVOracle.Attestation memory att = oracle.queryAttestation(attestationId);
        assertEq(att.confidenceScore, 92);

        // Owner can call queryAttestation without paying credits
        vm.prank(owner);
        IEcoMRVOracle.Attestation memory att2 = oracle.queryAttestation(attestationId);
        assertEq(att2.confidenceScore, 92);
    }
}

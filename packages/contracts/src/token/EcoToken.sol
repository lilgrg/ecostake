// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {ERC20Permit} from "@openzeppelin/contracts/token/ERC20/extensions/ERC20Permit.sol";
import {ERC20Votes} from "@openzeppelin/contracts/token/ERC20/extensions/ERC20Votes.sol";
import {Nonces} from "@openzeppelin/contracts/utils/Nonces.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
import {IEcoToken} from "../interfaces/IEcoToken.sol";
import {IEcoBurnController} from "../interfaces/IEcoBurnController.sol";

/**
 * @title EcoToken
 * @author EcoStake Protocol
 * @notice ERC-20 token with dynamic deflationary burn mechanics.
 *
 *         On every transfer, a dynamic fee (0.1%–0.5%) is applied:
 *           - 50% of the fee is permanently burned (reducing total supply)
 *           - 50% is sent to the ecological treasury
 *
 *         Burns cease when circulating supply reaches the burn floor (200M ECO),
 *         at which point the full fee is redirected to the treasury.
 *
 * @dev Key design decisions:
 *      - Fixed supply of 1B tokens, minted entirely to deployer at construction.
 *      - No mint function exists — supply can only decrease via burns.
 *      - Fee is computed by an external EcoBurnController for upgradeability.
 *      - Fee-exempt addresses (treasury, burn controller, staking) can be whitelisted.
 *      - Uses OZ v5 ERC20._update() hook for transfer interception.
 *      - Includes ERC20Votes for governance vote delegation and checkpoints.
 *      - Includes Pausable for emergency intervention by governance.
 */
contract EcoToken is ERC20, ERC20Permit, ERC20Votes, Pausable, Ownable, IEcoToken {
    // ──────────────────────────────────────────────
    //  Constants
    // ──────────────────────────────────────────────

    /// @notice Total supply: 1 billion tokens with 18 decimals
    uint256 public constant TOTAL_SUPPLY = 1_000_000_000 ether;

    /// @notice Burn floor: burns stop when supply falls to 200 million
    uint256 public constant BURN_FLOOR = 200_000_000 ether;

    /// @notice Basis points denominator
    uint256 private constant BPS_DENOMINATOR = 10_000;

    // ──────────────────────────────────────────────
    //  State
    // ──────────────────────────────────────────────

    /// @notice Address of the EcoBurnController contract
    address private _burnController;

    /// @notice Address of the ecological treasury
    address private _treasury;

    /// @notice Cumulative tokens burned
    uint256 private _totalBurned;

    /// @notice Addresses exempt from burn fees (treasury, staking, etc.)
    mapping(address => bool) public feeExempt;

    // ──────────────────────────────────────────────
    //  Constructor
    // ──────────────────────────────────────────────

    /**
     * @param initialOwner  The governance address (timelock) that owns the token
     * @param treasuryAddr  The ecological treasury contract address
     * @param burnControllerAddr  The EcoBurnController contract address
     */
    constructor(
        address initialOwner,
        address treasuryAddr,
        address burnControllerAddr
    )
        ERC20("EcoStake", "ECO")
        ERC20Permit("EcoStake")
        Ownable(initialOwner)
    {
        require(treasuryAddr != address(0), "EcoToken: zero treasury");
        require(burnControllerAddr != address(0), "EcoToken: zero burn controller");

        _treasury = treasuryAddr;
        _burnController = burnControllerAddr;

        // Fee-exempt addresses
        feeExempt[treasuryAddr] = true;
        feeExempt[burnControllerAddr] = true;
        feeExempt[initialOwner] = true;

        // Mint entire supply to the deployer for distribution
        _mint(initialOwner, TOTAL_SUPPLY);
    }

    // ──────────────────────────────────────────────
    //  IEcoToken Views
    // ──────────────────────────────────────────────

    /// @inheritdoc IEcoToken
    function totalBurned() external view override returns (uint256) {
        return _totalBurned;
    }

    /// @inheritdoc IEcoToken
    function burnFloor() external pure override returns (uint256) {
        return BURN_FLOOR;
    }

    /// @inheritdoc IEcoToken
    function isBurnActive() public view override returns (bool) {
        return totalSupply() > BURN_FLOOR;
    }

    /// @inheritdoc IEcoToken
    function burnController() external view override returns (address) {
        return _burnController;
    }

    /// @inheritdoc IEcoToken
    function treasury() external view override returns (address) {
        return _treasury;
    }

    /// @notice Get the current circulating supply (total supply minus burned)
    function circulatingSupply() external view returns (uint256) {
        return totalSupply();
    }

    // ──────────────────────────────────────────────
    //  IEcoToken Admin & Burning
    // ──────────────────────────────────────────────

    /// @inheritdoc IEcoToken
    function burn(uint256 amount) external override {
        require(amount > 0, "EcoToken: zero amount");
        super._update(msg.sender, address(0), amount);
        _totalBurned += amount;
        emit TokensBurned(msg.sender, amount);
    }

    /// @notice Pause token transfers (governance only)
    function pause() external onlyOwner {
        _pause();
    }

    /// @notice Unpause token transfers (governance only)
    function unpause() external onlyOwner {
        _unpause();
    }

    /// @inheritdoc IEcoToken
    function setBurnController(address newController) external override onlyOwner {
        require(newController != address(0), "EcoToken: zero address");
        address old = _burnController;
        feeExempt[old] = false;
        _burnController = newController;
        feeExempt[newController] = true;
        emit BurnControllerUpdated(old, newController);
    }

    /// @inheritdoc IEcoToken
    function setTreasury(address newTreasury) external override onlyOwner {
        require(newTreasury != address(0), "EcoToken: zero address");
        address old = _treasury;
        feeExempt[old] = false;
        _treasury = newTreasury;
        feeExempt[newTreasury] = true;
        emit TreasuryUpdated(old, newTreasury);
    }

    /// @notice Set fee exemption for an address (governance only)
    function setFeeExempt(address account, bool exempt) external onlyOwner {
        feeExempt[account] = exempt;
    }

    /// @inheritdoc ERC20Permit
    function nonces(address owner) public view override(ERC20Permit, Nonces) returns (uint256) {
        return super.nonces(owner);
    }

    // ──────────────────────────────────────────────
    //  Internal Transfer Hook
    // ──────────────────────────────────────────────

    /**
     * @dev Override ERC20._update to apply dynamic fee on every transfer.
     *      - Minting (from == address(0)) and burning (to == address(0)) are exempt.
     *      - Fee-exempt addresses bypass the fee.
     *      - If burn floor is reached, full fee goes to treasury (no burn).
     *      - Updates voting power checkpoints via ERC20Votes.
     *      - Enforces pause check for non-mint/burn transfers.
     */
    function _update(address from, address to, uint256 value) internal override(ERC20, ERC20Votes) {
        // Mint and burn operations bypass fee logic and pause checks
        if (from == address(0) || to == address(0)) {
            super._update(from, to, value);
            return;
        }

        _requireNotPaused();

        // Fee-exempt transfers
        if (feeExempt[from] || feeExempt[to]) {
            super._update(from, to, value);
            return;
        }

        // Get current fee rate from burn controller
        IEcoBurnController controller = IEcoBurnController(_burnController);
        controller.recordTransaction();
        uint16 burnBps = controller.burnPortionBps();
        uint16 treasuryBps = controller.treasuryPortionBps();

        uint256 burnAmount = (value * burnBps) / BPS_DENOMINATOR;
        uint256 treasuryAmount = (value * treasuryBps) / BPS_DENOMINATOR;
        uint256 recipientAmount = value - burnAmount - treasuryAmount;

        // Apply burn floor protection
        if (isBurnActive() && burnAmount > 0) {
            // Check if this burn would breach the floor
            uint256 maxBurnable = totalSupply() - BURN_FLOOR;
            if (burnAmount > maxBurnable) {
                // Redirect excess burn to treasury
                treasuryAmount += (burnAmount - maxBurnable);
                burnAmount = maxBurnable;
            }

            // Execute burn
            if (burnAmount > 0) {
                super._update(from, address(0), burnAmount);
                _totalBurned += burnAmount;
                emit TokensBurned(from, burnAmount);
            }
        } else {
            // Burn floor reached — redirect all burn portion to treasury
            treasuryAmount += burnAmount;
            burnAmount = 0;
        }

        // Send treasury portion
        if (treasuryAmount > 0) {
            super._update(from, _treasury, treasuryAmount);
            emit TreasuryFunded(from, treasuryAmount);
        }

        // Send remainder to recipient
        super._update(from, to, recipientAmount);
    }
}

// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "./CrowdfundingEscrow.sol";

/**
 * @title CrowdfundingFactory
 * @notice Deployed once. Creates and registers all campaign escrow contracts.
 *         The frontend calls this contract to create campaigns and get the full list.
 *
 * @dev The campaign description is stored off-chain in Firebase Firestore.
 *      Only title, goal and deadline are passed to the escrow contract.
 */
contract CrowdfundingFactory {

    // ─────────────────────────────────────────────
    // State variables
    // ─────────────────────────────────────────────

    /// @notice List of all deployed campaign (escrow) addresses
    address[] public campaigns;

    // ─────────────────────────────────────────────
    // Events
    // ─────────────────────────────────────────────

    /// @notice Emitted when a new campaign is created
    event CampaignCreated(
        address indexed campaignAddress,
        address indexed creator,
        string title,
        uint256 goal,
        uint256 deadline
    );

    // ─────────────────────────────────────────────
    // Core functions
    // ─────────────────────────────────────────────

    /**
     * @notice Creates a new campaign escrow contract and registers it.
     * @dev The description is NOT passed here — it is saved to Firebase
     *      Firestore by the frontend after receiving the campaign address.
     * @param _title    Campaign title
     * @param _goal     Funding goal in wei
     * @param _deadline Unix timestamp of the campaign deadline
     * @return The address of the newly deployed escrow contract
     */
    function createCampaign(
        string memory _title,
        uint256 _goal,
        uint256 _deadline
    ) external returns (address) {
        // Deploy a new escrow contract for this campaign
        CrowdfundingEscrow escrow = new CrowdfundingEscrow(
            msg.sender,
            _title,
            _goal,
            _deadline
        );

        // Register the new campaign address
        address campaignAddress = address(escrow);
        campaigns.push(campaignAddress);

        emit CampaignCreated(campaignAddress, msg.sender, _title, _goal, _deadline);

        return campaignAddress;
    }

    // ─────────────────────────────────────────────
    // View functions (read-only, free to call)
    // ─────────────────────────────────────────────

    /// @notice Returns all campaign addresses (used by frontend to load all campaigns)
    function getCampaigns() external view returns (address[] memory) {
        return campaigns;
    }

    /// @notice Returns the total number of campaigns created
    function getCampaignCount() external view returns (uint256) {
        return campaigns.length;
    }
}

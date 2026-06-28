// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

/**
 * @title CrowdfundingEscrow
 * @notice One contract deployed per campaign.
 *         Holds ETH from investors and resolves automatically:
 *         - Goal reached before deadline → funds sent to creator (Success)
 *         - Deadline passed, goal not reached → investors can claim refund (Failed)
 *
 * @dev Architecture note: Only financially critical data is stored on-chain
 *      (title, goal, deadline, balances, state). The campaign description is
 *      stored off-chain in Firebase Firestore, keyed by this contract address.
 *      This reduces gas costs by ~60-70% compared to storing all text on-chain.
 */
contract CrowdfundingEscrow {

    // ─────────────────────────────────────────────
    // State variables
    // ─────────────────────────────────────────────

    /// @notice Address of the campaign creator (receives funds on success)
    address public creator;

    /// @notice Campaign title (short, stored on-chain for traceability)
    string public title;

    /// @notice Funding goal in wei (1 ETH = 1e18 wei)
    uint256 public goal;

    /// @notice Campaign deadline as a Unix timestamp
    uint256 public deadline;

    /// @notice ETH contributed by each investor address
    mapping(address => uint256) public contributions;

    /// @notice List of all investor addresses (to iterate on refund)
    address[] public investors;

    /// @notice Possible states of a campaign
    enum State { Active, Successful, Failed }

    /// @notice Current state of this campaign
    State public state;

    // ─────────────────────────────────────────────
    // Events
    // ─────────────────────────────────────────────

    /// @notice Emitted when an investor contributes ETH
    event Contribution(address indexed investor, uint256 amount);

    /// @notice Emitted when the goal is reached and funds are released to creator
    event GoalReached(address indexed creator, uint256 totalAmount);

    /// @notice Emitted when an investor claims their refund
    event Refunded(address indexed investor, uint256 amount);

    // ─────────────────────────────────────────────
    // Modifiers
    // ─────────────────────────────────────────────

    /// @dev Restricts to campaign creator only
    modifier onlyCreator() {
        require(msg.sender == creator, "Only the campaign creator can call this");
        _;
    }

    /// @dev Restricts to Active campaigns only
    modifier onlyActive() {
        require(state == State.Active, "Campaign is not active");
        _;
    }

    // ─────────────────────────────────────────────
    // Constructor
    // ─────────────────────────────────────────────

    /**
     * @notice Initialises the campaign with its core metadata.
     *         Called by CrowdfundingFactory when creating a new campaign.
     *         The description is NOT stored here — it is saved to Firebase
     *         Firestore off-chain, keyed by this contract's address.
     * @param _creator  Address of the campaign creator
     * @param _title    Campaign title (short text, stored on-chain)
     * @param _goal     Funding goal in wei
     * @param _deadline Unix timestamp of the campaign deadline
     */
    constructor(
        address _creator,
        string memory _title,
        uint256 _goal,
        uint256 _deadline
    ) {
        require(_goal > 0, "Goal must be greater than zero");
        require(_deadline > block.timestamp, "Deadline must be in the future");

        creator  = _creator;
        title    = _title;
        goal     = _goal;
        deadline = _deadline;
        state    = State.Active;
    }

    // ─────────────────────────────────────────────
    // Core functions
    // ─────────────────────────────────────────────

    /**
     * @notice Invest ETH in this campaign.
     *         Can be called by MetaMask users directly.
     */
    function contribute() external payable onlyActive {
        require(block.timestamp < deadline, "Campaign deadline has passed");
        require(msg.value > 0, "Contribution must be greater than zero");

        if (contributions[msg.sender] == 0) {
            investors.push(msg.sender);
        }

        contributions[msg.sender] += msg.value;

        emit Contribution(msg.sender, msg.value);

        if (address(this).balance >= goal) {
            _finaliseSuccess();
        }
    }

    /**
     * @notice Allows anyone to trigger finalisation after the deadline.
     */
    function checkAndFinalize() external {
        require(state == State.Active, "Campaign already finalised");
        require(block.timestamp >= deadline, "Deadline has not passed yet");

        if (address(this).balance >= goal) {
            _finaliseSuccess();
        } else {
            state = State.Failed;
        }
    }

    /**
     * @notice Creator withdraws funds after a successful campaign.
     */
    function withdrawFunds() external onlyCreator {
        require(state == State.Successful, "Campaign did not succeed");

        uint256 amount = address(this).balance;
        require(amount > 0, "No funds to withdraw");

        (bool sent, ) = payable(creator).call{value: amount}("");
        require(sent, "Transfer to creator failed");
    }

    /**
     * @notice Investor claims their refund after a failed campaign.
     */
    function refund() external {
        require(state == State.Failed, "Campaign did not fail");

        uint256 amount = contributions[msg.sender];
        require(amount > 0, "No contribution to refund");

        contributions[msg.sender] = 0;

        (bool sent, ) = payable(msg.sender).call{value: amount}("");
        require(sent, "Refund transfer failed");

        emit Refunded(msg.sender, amount);
    }

    // ─────────────────────────────────────────────
    // Receive ETH (plain transfer fallback)
    // ─────────────────────────────────────────────

    receive() external payable onlyActive {
        require(block.timestamp < deadline, "Campaign deadline has passed");
        require(msg.value > 0, "Must send ETH");

        if (contributions[msg.sender] == 0) {
            investors.push(msg.sender);
        }

        contributions[msg.sender] += msg.value;

        emit Contribution(msg.sender, msg.value);

        if (address(this).balance >= goal) {
            _finaliseSuccess();
        }
    }

    // ─────────────────────────────────────────────
    // Internal helpers
    // ─────────────────────────────────────────────

    function _finaliseSuccess() internal {
        state = State.Successful;
        uint256 amount = address(this).balance;
        emit GoalReached(creator, amount);
        // Funds stay in the contract — creator withdraws via withdrawFunds()
        // This is the "pull over push" pattern: safer and avoids reentrancy risks
    }

    // ─────────────────────────────────────────────
    // View functions (read-only, free to call)
    // ─────────────────────────────────────────────

    /// @notice Returns the total ETH raised so far (in wei)
    function getBalance() external view returns (uint256) {
        return address(this).balance;
    }

    /// @notice Returns the number of unique investors
    function getInvestorCount() external view returns (uint256) {
        return investors.length;
    }

    /// @notice Returns all campaign data in a single call (used by the frontend).
    /// @dev Description is intentionally omitted — read it from Firebase Firestore
    ///      using this contract address as the document ID.
    function getCampaignInfo() external view returns (
        address _creator,
        string memory _title,
        uint256 _goal,
        uint256 _deadline,
        uint256 _balance,
        uint256 _investorCount,
        State _state
    ) {
        return (
            creator,
            title,
            goal,
            deadline,
            address(this).balance,
            investors.length,
            state
        );
    }
}

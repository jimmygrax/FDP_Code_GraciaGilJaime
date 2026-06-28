import { ethers } from "ethers";
import { getCampaignDescription } from "./firebase";

// ─────────────────────────────────────────────────────────────
// Contract address (set in frontend/.env.local after deploy)
// ─────────────────────────────────────────────────────────────
export const FACTORY_ADDRESS = process.env.NEXT_PUBLIC_FACTORY_ADDRESS;

// ─────────────────────────────────────────────────────────────
// ABIs — only the functions the frontend actually calls
// ─────────────────────────────────────────────────────────────

export const FACTORY_ABI = [
  // Create a new campaign → returns the new escrow address
  // Note: description is no longer stored on-chain (saved to Firebase instead)
  "function createCampaign(string _title, uint256 _goal, uint256 _deadline) returns (address)",
  // Get all campaign addresses
  "function getCampaigns() view returns (address[])",
  // Get total campaign count
  "function getCampaignCount() view returns (uint256)",
  // Event emitted on campaign creation
  "event CampaignCreated(address indexed campaignAddress, address indexed creator, string title, uint256 goal, uint256 deadline)",
];

export const ESCROW_ABI = [
  // Read all campaign data in one call
  // Note: description is omitted — read it from Firebase Firestore instead
  "function getCampaignInfo() view returns (address creator, string title, uint256 goal, uint256 deadline, uint256 balance, uint256 investorCount, uint8 state)",
  // Invest ETH into the campaign
  "function contribute() payable",
  // Trigger finalisation after deadline (anyone can call)
  "function checkAndFinalize()",
  // Creator withdraws funds on success
  "function withdrawFunds()",
  // Investor claims refund on failure
  "function refund()",
  // Read individual contribution
  "function contributions(address) view returns (uint256)",
  // Events
  "event Contribution(address indexed investor, uint256 amount)",
  "event GoalReached(address indexed creator, uint256 totalAmount)",
  "event Refunded(address indexed investor, uint256 amount)",
];

// Campaign state enum — must match the Solidity enum order
export const CampaignState = {
  0: "Active",
  1: "Successful",
  2: "Failed",
};

// ─────────────────────────────────────────────────────────────
// Provider helpers
// ─────────────────────────────────────────────────────────────

/**
 * Returns a read-only provider connected to Sepolia.
 * Used to read data without a wallet (no MetaMask needed).
 */
export function getReadProvider() {
  // Uses the user's MetaMask provider if available, otherwise falls back to a public RPC
  if (typeof window !== "undefined" && window.ethereum) {
    return new ethers.BrowserProvider(window.ethereum);
  }
  // Local Hardhat node as fallback (read-only, no signing)
  return new ethers.JsonRpcProvider(
    process.env.NEXT_PUBLIC_RPC_URL || "http://127.0.0.1:8545"
  );
}

/**
 * Returns a signer (write access) from MetaMask.
 * Throws if MetaMask is not installed.
 */
export async function getSigner() {
  if (typeof window === "undefined" || !window.ethereum) {
    throw new Error("MetaMask is not installed");
  }
  const provider = new ethers.BrowserProvider(window.ethereum);

  // ── 1. Check account is connected ──────────────────────────
  // Use whatever account is currently active in MetaMask (the one the user
  // chose at login). Do NOT call wallet_requestPermissions here — that would
  // pop up the account chooser on *every* transaction, which is confusing.
  const accounts = await provider.send("eth_accounts", []);
  if (!accounts || accounts.length === 0) {
    throw new Error(
      "No MetaMask account connected. Please connect your wallet first."
    );
  }

  // ── 2. Ensure we are on Sepolia (chainId 11155111 = 0xaa36a7) ──
  const { chainId } = await provider.getNetwork();
  const SEPOLIA_CHAIN_ID = 11155111n;

  if (chainId !== SEPOLIA_CHAIN_ID) {
    try {
      // Ask MetaMask to switch to Sepolia
      await window.ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: "0xaa36a7" }],
      });
    } catch (switchError) {
      // Error 4902 = Sepolia not added to MetaMask yet → add it automatically
      if (switchError.code === 4902) {
        await window.ethereum.request({
          method: "wallet_addEthereumChain",
          params: [
            {
              chainId: "0xaa36a7",
              chainName: "Sepolia Testnet",
              nativeCurrency: { name: "SepoliaETH", symbol: "ETH", decimals: 18 },
              rpcUrls: ["https://rpc.sepolia.org"],
              blockExplorerUrls: ["https://sepolia.etherscan.io"],
            },
          ],
        });
      } else {
        throw new Error("Please switch MetaMask to the Sepolia network.");
      }
    }
  }

  // Re-create provider after potential network switch so it uses the new chain
  const freshProvider = new ethers.BrowserProvider(window.ethereum);
  return freshProvider.getSigner();
}

// ─────────────────────────────────────────────────────────────
// Contract instance helpers
// ─────────────────────────────────────────────────────────────

/**
 * Returns a read-only Factory contract instance.
 * Used to load the list of campaigns without a wallet.
 */
export async function getFactory() {
  const provider = getReadProvider();
  return new ethers.Contract(FACTORY_ADDRESS, FACTORY_ABI, provider);
}

/**
 * Returns a writable Factory contract instance (MetaMask required).
 * Used to create a new campaign.
 */
export async function getFactoryWithSigner() {
  const signer = await getSigner();
  return new ethers.Contract(FACTORY_ADDRESS, FACTORY_ABI, signer);
}

/**
 * Returns a read-only Escrow contract instance for a given campaign address.
 * Used to read campaign data without a wallet.
 * @param {string} address - The escrow contract address
 */
export async function getEscrow(address) {
  const provider = getReadProvider();
  return new ethers.Contract(address, ESCROW_ABI, provider);
}

/**
 * Returns a writable Escrow contract instance (MetaMask required).
 * Used to contribute, finalize, withdraw or claim refund.
 * @param {string} address - The escrow contract address
 */
export async function getEscrowWithSigner(address) {
  const signer = await getSigner();
  return new ethers.Contract(address, ESCROW_ABI, signer);
}

// ─────────────────────────────────────────────────────────────
// Data helpers
// ─────────────────────────────────────────────────────────────

/**
 * Loads and returns all campaigns with their on-chain data.
 * @returns {Array} List of campaign objects ready to display in the UI
 */
export async function getAllCampaigns() {
  const factory = await getFactory();
  const addresses = await factory.getCampaigns();

  // Read each campaign's on-chain data + off-chain description from Firebase in parallel
  const campaigns = await Promise.all(
    addresses.map(async (address) => {
      const escrow = await getEscrow(address);
      const [info, description] = await Promise.all([
        escrow.getCampaignInfo(),
        getCampaignDescription(address),   // reads from Firebase Firestore
      ]);
      return {
        address,
        creator: info.creator,
        title: info.title,
        description,                                 // from Firebase
        goal: ethers.formatEther(info.goal),         // convert wei → ETH
        balance: ethers.formatEther(info.balance),   // convert wei → ETH
        deadline: Number(info.deadline),             // unix timestamp
        investorCount: Number(info.investorCount),
        state: Number(info.state),                   // 0=Active, 1=Successful, 2=Failed
        stateLabel: CampaignState[Number(info.state)],
      };
    })
  );

  return campaigns;
}

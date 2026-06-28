# FDP_Code_GraciaGilJaime

**Final Degree Project — Jaime Gracia Gil**
Decentralized Crowdfunding Platform built on Ethereum using Solidity smart contracts and a Next.js frontend.

---

## Project Structure

```
TFG FINAL/
├── contracts/
│   ├── CrowdfundingFactory.sol   # Factory contract to create campaigns
│   └── CrowdfundingEscrow.sol    # Escrow logic for each campaign
├── scripts/
│   └── deploy.js                 # Hardhat deployment script
├── frontend/                     # Next.js web application
│   ├── app/                      # Pages and components
│   ├── utils/                    # Contract and Firebase helpers
│   └── package.json
├── hardhat.config.js             # Hardhat and network configuration
├── package.json                  # Root dependencies (Hardhat)
└── .env                          # Environment variables (not included in repo)
```

---

## Prerequisites

Make sure the following are installed before starting:

- Node.js v18 or higher: https://nodejs.org
- npm (included with Node.js)
- MetaMask browser extension: https://metamask.io
- Git (optional, to clone the repository)

---

## Installation

### 1. Clone or extract the project

If you have the ZIP file, extract it to your preferred location.
To clone from GitHub:

```bash
git clone https://github.com/jimmygrax/FDP_Code_GraciaGilJaime.git
cd FDP_Code_GraciaGilJaime
```

### 2. Install root dependencies (Hardhat)

Run this from the **root folder** of the project, where `hardhat.config.js` is located:

```bash
npm install
```

This installs Hardhat and its toolchain into the root `node_modules/` folder.

### 3. Install frontend dependencies

```bash
cd frontend
npm install
```

This installs Next.js, ethers.js, Firebase, and all other frontend libraries.

### 4. Configure environment variables

Create a `.env` file in the **root of the project** with the following content:

```
PRIVATE_KEY=your_wallet_private_key_here
SEPOLIA_RPC_URL=https://eth-sepolia.g.alchemy.com/v2/your_api_key
ETHERSCAN_API_KEY=your_etherscan_api_key
```

You can get a free RPC URL from https://alchemy.com or https://infura.io.
The Etherscan API key is optional and only needed for contract verification.

Do not share your private key or commit the `.env` file to any repository.

---

## Running the Project Locally

### Step 1 — Compile the contracts

From the root folder:

```bash
npx hardhat compile
```

This generates the ABI and bytecode files inside the `artifacts/` folder.

### Step 2 — Start the local Hardhat network

```bash
npx hardhat node
```

This starts a local blockchain at `http://127.0.0.1:8545` with 20 pre-funded test accounts. Keep this terminal open.

### Step 3 — Deploy the contracts

Open a second terminal in the root folder and run:

```bash
npx hardhat run scripts/deploy.js --network hardhat
```

Copy the `CrowdfundingFactory` contract address printed in the console. You will need it in the frontend configuration.

### Step 4 — Configure MetaMask

1. Open MetaMask and go to Add Network manually.
2. Enter the following details:
   - Network name: Hardhat Local
   - RPC URL: http://127.0.0.1:8545
   - Chain ID: 1337
   - Currency symbol: ETH
3. Import one of the test accounts shown by `npx hardhat node` using its private key.

### Step 5 — Run the frontend

From the `frontend/` folder:

```bash
npm run dev
```

The application will be available at http://localhost:3000.

---

## Deploying to Sepolia Testnet (Optional)

To deploy on the public Sepolia test network:

1. Make sure `PRIVATE_KEY` and `SEPOLIA_RPC_URL` are set in `.env`.
2. Get test ETH from https://sepoliafaucet.com.
3. Run:

```bash
npx hardhat run scripts/deploy.js --network sepolia
```

---

## Smart Contracts

| Contract | Description |
|---|---|
| CrowdfundingFactory.sol | Creates and registers new crowdfunding campaigns |
| CrowdfundingEscrow.sol | Manages funds for each campaign using escrow logic |

- Solidity version: 0.8.20
- Framework: Hardhat 2.x

---

## Tech Stack

| Layer | Technology |
|---|---|
| Smart Contracts | Solidity 0.8.20 |
| Blockchain Environment | Hardhat |
| Frontend | Next.js 14, React 18 |
| Web3 Library | ethers.js v6 |
| Authentication | Firebase |
| Wallet | MetaMask |
| Testnet | Ethereum Sepolia |

---

## Common Issues

**Cannot find module error**
Run `npm install` in both the root folder and the `frontend/` folder.

**Cannot connect to network**
Make sure `npx hardhat node` is running in a separate terminal.

**MetaMask not connecting to local network**
Verify the Chain ID is 1337 and the RPC URL is http://127.0.0.1:8545.

**Nonce too high error in MetaMask**
Go to MetaMask > Settings > Advanced > Clear activity data. This happens when the local network is restarted.

**Frontend cannot find the contract**
Update the contract address in `frontend/utils/contracts.js` with the address printed during deployment.

---

## Author

Jaime Gracia Gil
Final Degree Project — Universidad Francisco de Vitoria (UFV)
Academic year 2025-2026

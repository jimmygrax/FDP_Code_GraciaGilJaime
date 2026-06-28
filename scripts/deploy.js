const { ethers } = require("hardhat");

async function main() {
  console.log("Starting deployment to Sepolia...\n");

  // Get the deployer account (from PRIVATE_KEY in .env)
  const [deployer] = await ethers.getSigners();
  console.log("Deploying with account:", deployer.address);

  const balance = await ethers.provider.getBalance(deployer.address);
  console.log("Account balance:", ethers.formatEther(balance), "ETH\n");

  // Deploy CrowdfundingFactory
  // (this is the only contract we deploy manually — it creates Escrows on its own)
  console.log("Deploying CrowdfundingFactory...");
  const Factory = await ethers.getContractFactory("CrowdfundingFactory");
  const factory = await Factory.deploy();
  await factory.waitForDeployment();

  const factoryAddress = await factory.getAddress();
  console.log("✅ CrowdfundingFactory deployed at:", factoryAddress);
  console.log(
    "   Etherscan:",
    `https://sepolia.etherscan.io/address/${factoryAddress}`
  );

  console.log("\n─────────────────────────────────────────");
  console.log("SAVE THIS ADDRESS IN YOUR FRONTEND .env:");
  console.log(`NEXT_PUBLIC_FACTORY_ADDRESS=${factoryAddress}`);
  console.log("─────────────────────────────────────────\n");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Deployment failed:", error);
    process.exit(1);
  });

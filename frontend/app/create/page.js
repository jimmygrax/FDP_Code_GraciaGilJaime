"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ethers } from "ethers";
import { getFactoryWithSigner } from "../../utils/contracts";
import { saveCampaignDescription } from "../../utils/firebase";

export default function CreatePage() {
  const router = useRouter();

  // Form fields
  const [title, setTitle]           = useState("");
  const [description, setDescription] = useState("");
  const [goal, setGoal]             = useState("");
  const [deadline, setDeadline]     = useState("");

  // UI state
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState("");
  const [txHash, setTxHash]   = useState("");

  // Minimum date: tomorrow
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const minDate = tomorrow.toISOString().split("T")[0];

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setTxHash("");

    // ── Validation ──────────────────────────────────────────
    if (!title.trim())       return setError("Title is required.");
    if (!description.trim()) return setError("Description is required.");
    if (!goal || parseFloat(goal) <= 0) return setError("Goal must be greater than 0 ETH.");
    if (!deadline)           return setError("Deadline is required.");

    const deadlineTimestamp = Math.floor(new Date(deadline).getTime() / 1000);
    if (deadlineTimestamp <= Math.floor(Date.now() / 1000)) {
      return setError("Deadline must be in the future.");
    }

    // ── Send transaction ─────────────────────────────────────
    try {
      setLoading(true);

      // Get Factory contract with MetaMask signer
      const factory = await getFactoryWithSigner();

      // Convert ETH goal to wei
      const goalInWei = ethers.parseEther(goal);

      // Call createCampaign on the Factory contract
      // Note: description is no longer passed on-chain (saves ~60% gas)
      const tx = await factory.createCampaign(
        title.trim(),
        goalInWei,
        deadlineTimestamp
      );

      setTxHash(tx.hash);

      // Wait for the transaction to be mined
      const receipt = await tx.wait();

      // Extract the new campaign address from the CampaignCreated event
      const event = receipt.logs.find(
        (log) => log.fragment?.name === "CampaignCreated"
      );

      if (event) {
        const campaignAddress = event.args.campaignAddress;

        // Save description to Firebase Firestore (off-chain, cheaper than on-chain)
        await saveCampaignDescription(campaignAddress, description.trim());

        // Redirect to the new campaign page
        router.push(`/campaign/${campaignAddress}`);
      } else {
        router.push("/");
      }
    } catch (err) {
      console.error(err);
      if (err.code === 4001) {
        setError("Transaction cancelled by user.");
      } else {
        setError(err.message || "Transaction failed. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container" style={{ paddingTop: "48px", paddingBottom: "80px" }}>
      <div className="form-card">
        <h1 className="form-title">Launch a campaign</h1>

        {/* Info alert */}
        <div className="alert alert-info" style={{ marginBottom: "24px" }}>
          💡 You need MetaMask connected to create a campaign. Your wallet address will be set as the campaign creator.
        </div>

        <form onSubmit={handleSubmit}>
          {/* Title */}
          <div className="form-group">
            <label htmlFor="campaign-title">Campaign title</label>
            <input
              id="campaign-title"
              type="text"
              placeholder="e.g. Solar panels for rural schools"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={100}
              disabled={loading}
            />
          </div>

          {/* Description */}
          <div className="form-group">
            <label htmlFor="campaign-description">Description</label>
            <textarea
              id="campaign-description"
              rows={4}
              placeholder="Explain what you're raising funds for and how you'll use them."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={1000}
              disabled={loading}
            />
          </div>

          {/* Goal */}
          <div className="form-group">
            <label htmlFor="campaign-goal">Funding goal (ETH)</label>
            <input
              id="campaign-goal"
              type="number"
              step="0.001"
              min="0.001"
              placeholder="e.g. 0.5"
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              disabled={loading}
            />
            <span className="form-hint">
              Enter the amount in ETH. 1 ETH ≈ current market price.
            </span>
          </div>

          {/* Deadline */}
          <div className="form-group">
            <label htmlFor="campaign-deadline">Deadline</label>
            <input
              id="campaign-deadline"
              type="date"
              min={minDate}
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              disabled={loading}
            />
            <span className="form-hint">
              After this date, if the goal is not reached, all investors are automatically refunded.
            </span>
          </div>

          {/* Error */}
          {error && <div className="alert alert-error">{error}</div>}

          {/* Pending tx link */}
          {txHash && (
            <div className="alert alert-info">
              ⏳ Transaction sent. Waiting for confirmation...{" "}
              <a
                href={`https://sepolia.etherscan.io/tx/${txHash}`}
                target="_blank"
                rel="noopener noreferrer"
                className="etherscan-link"
              >
                View on Etherscan ↗
              </a>
            </div>
          )}

          {/* Submit */}
          <button
            id="create-campaign-btn"
            type="submit"
            className="btn btn-primary"
            style={{ width: "100%", justifyContent: "center", marginTop: "8px" }}
            disabled={loading}
          >
            {loading ? "⏳ Creating campaign..." : "Create campaign →"}
          </button>
        </form>
      </div>
    </div>
  );
}

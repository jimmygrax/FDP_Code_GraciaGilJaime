"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { ethers } from "ethers";
import {
  getEscrow,
  getEscrowWithSigner,
  CampaignState,
} from "../../../utils/contracts";
import { getCampaignDescription } from "../../../utils/firebase";

// ── Helpers ───────────────────────────────────────────────────

function progressPercent(balance, goal) {
  if (!goal || parseFloat(goal) === 0) return 0;
  return Math.min((parseFloat(balance) / parseFloat(goal)) * 100, 100);
}

function formatDate(timestamp) {
  return new Date(timestamp * 1000).toLocaleDateString("en-GB", {
    day: "numeric", month: "long", year: "numeric",
  });
}

function formatDeadline(timestamp) {
  const diffMs = timestamp * 1000 - Date.now();
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return "Campaign ended";
  if (diffDays === 0) return "Ends today";
  if (diffDays === 1) return "1 day left";
  return `${diffDays} days left`;
}

function StateBadge({ state }) {
  const map = {
    0: { label: "Active",     cls: "badge-active"     },
    1: { label: "Successful", cls: "badge-successful" },
    2: { label: "Failed",     cls: "badge-failed"     },
  };
  const { label, cls } = map[state] ?? map[0];
  return <span className={`badge ${cls}`}>{label}</span>;
}

// ── Main page ─────────────────────────────────────────────────

export default function CampaignPage() {
  const { address } = useParams();

  // Campaign data
  const [campaign, setCampaign] = useState(null);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState("");

  // Funding with MetaMask
  const [amount, setAmount]     = useState("");
  const [funding, setFunding]   = useState(false);
  const [fundTx, setFundTx]     = useState("");
  const [fundError, setFundError] = useState("");
  const [fundSuccess, setFundSuccess] = useState("");

  // Card Payment Modal
  const [showCardPay, setShowCardPay]   = useState(false);
  const [cardStep, setCardStep]         = useState("form"); // form | processing | success
  const [cardNum, setCardNum]           = useState("");
  const [cardName, setCardName]         = useState("");
  const [cardExpiry, setCardExpiry]     = useState("");
  const [cardCvv, setCardCvv]           = useState("");
  const [cardEmail, setCardEmail]       = useState("");
  const [cardError, setCardError]       = useState("");
  const [procStep, setProcStep]         = useState(0); // 0-3 processing steps
  const [payAmount]                     = useState("0.01"); // fixed demo amount

  // Finalise / withdraw / refund
  const [actionLoading, setActionLoading] = useState(false);
  const [actionMsg, setActionMsg]         = useState("");
  const [actionError, setActionError]     = useState("");

  // Load campaign data
  async function loadCampaign() {
    try {
      const escrow = await getEscrow(address);
      const [info, description] = await Promise.all([
        escrow.getCampaignInfo(),
        getCampaignDescription(address),   // reads from Firebase Firestore
      ]);
      setCampaign({
        address,
        creator:       info.creator,
        title:         info.title,
        description,                           // from Firebase
        goal:          ethers.formatEther(info.goal),
        balance:       ethers.formatEther(info.balance),
        deadline:      Number(info.deadline),
        investorCount: Number(info.investorCount),
        state:         Number(info.state),
      });
    } catch (err) {
      console.error(err);
      setError("Could not load campaign data.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadCampaign(); }, [address]);

  // ── Fund with MetaMask ──────────────────────────────────────
  async function handleFund() {
    setFundError("");
    setFundSuccess("");
    setFundTx("");

    if (!amount || parseFloat(amount) <= 0) {
      return setFundError("Enter a valid ETH amount.");
    }
    try {
      setFunding(true);
      const escrow = await getEscrowWithSigner(address);
      // gasLimit avoids estimateGas failures on public Sepolia RPCs
      const tx = await escrow.contribute({
        value: ethers.parseEther(amount),
        gasLimit: 300000,
      });
      setFundTx(tx.hash);
      await tx.wait();
      setFundSuccess(`Successfully contributed ${amount} ETH!`);
      setAmount("");
      loadCampaign(); // refresh data
    } catch (err) {
      console.error(err);
      if (err.code === 4001) setFundError("Transaction cancelled.");
      else if (err.message?.includes("not active")) setFundError("Campaign is no longer active.");
      else if (err.message?.includes("deadline")) setFundError("Campaign deadline has passed.");
      else setFundError(err.reason || err.message || "Transaction failed.");
    } finally {
      setFunding(false);
    }
  }

  // ── Finalise campaign ───────────────────────────────────────
  async function handleFinalize() {
    setActionError("");
    setActionMsg("");
    try {
      setActionLoading(true);
      const escrow = await getEscrowWithSigner(address);
      const tx = await escrow.checkAndFinalize({ gasLimit: 200000 });
      await tx.wait();
      setActionMsg("Campaign finalised!");
      loadCampaign();
    } catch (err) {
      setActionError(err.reason || err.message || "Failed to finalise.");
    } finally {
      setActionLoading(false);
    }
  }

  // ── Withdraw funds (creator on success) ────────────────────
  async function handleWithdraw() {
    setActionError("");
    setActionMsg("");
    try {
      setActionLoading(true);
      const escrow = await getEscrowWithSigner(address);
      const tx = await escrow.withdrawFunds({ gasLimit: 200000 });
      await tx.wait();
      setActionMsg("Funds withdrawn to your wallet!");
      loadCampaign();
    } catch (err) {
      setActionError(err.reason || err.message || "Withdraw failed.");
    } finally {
      setActionLoading(false);
    }
  }

  // ── Claim refund (investor on failure) ─────────────────────
  async function handleRefund() {
    setActionError("");
    setActionMsg("");
    try {
      setActionLoading(true);
      const escrow = await getEscrowWithSigner(address);
      const tx = await escrow.refund({ gasLimit: 200000 });
      await tx.wait();
      setActionMsg("Refund claimed successfully!");
      loadCampaign();
    } catch (err) {
      setActionError(err.reason || err.message || "Refund failed.");
    } finally {
      setActionLoading(false);
    }
  }

  // ── Render ──────────────────────────────────────────────────

  if (loading) return (
    <div className="spinner-wrap"><div className="spinner" /></div>
  );

  if (error) return (
    <div className="container" style={{ paddingTop: 48 }}>
      <div className="alert alert-error">{error}</div>
    </div>
  );

  const pct = progressPercent(campaign.balance, campaign.goal);
  const isActive     = campaign.state === 0;
  const isSuccessful = campaign.state === 1;
  const isFailed     = campaign.state === 2;
  const deadlinePassed = Date.now() > campaign.deadline * 1000;

  return (
    <div className="container">
      <div className="detail-layout">

        {/* ── Left: campaign info ── */}
        <div className="detail-main detail-main-panel">
          <div style={{ marginBottom: 16 }}>
            <StateBadge state={campaign.state} />
          </div>

          <h1 style={{ color: "#1a2a3a" }}>{campaign.title}</h1>

          <div className="detail-meta">
            <div className="meta-item">
              <span className="meta-label" style={{ color: "#4a6080" }}>Goal</span>
              <span className="meta-value" style={{ color: "#1a2a3a" }}>{campaign.goal} ETH</span>
            </div>
            <div className="meta-item">
              <span className="meta-label" style={{ color: "#4a6080" }}>Raised</span>
              <span className="meta-value" style={{ color: "#1a2a3a" }}>{parseFloat(campaign.balance).toFixed(4)} ETH</span>
            </div>
            <div className="meta-item">
              <span className="meta-label" style={{ color: "#4a6080" }}>Investors</span>
              <span className="meta-value" style={{ color: "#1a2a3a" }}>{campaign.investorCount}</span>
            </div>
            <div className="meta-item">
              <span className="meta-label" style={{ color: "#4a6080" }}>Deadline</span>
              <span className="meta-value" style={{ color: "#1a2a3a" }}>{formatDate(campaign.deadline)}</span>
            </div>
          </div>

          {/* Progress bar */}
          <div className="progress-wrap" style={{ marginBottom: 24 }}>
            <div className="progress-bar-bg">
              <div
                className={`progress-bar-fill${pct >= 100 ? " full" : ""}`}
                style={{ width: `${pct}%` }}
              />
            </div>
            <div className="progress-stats">
              <span className="progress-raised" style={{ color: "#1a2a3a" }}>{pct.toFixed(1)}% funded</span>
              <span className="progress-goal" style={{ color: "#4a6080" }}>{formatDeadline(campaign.deadline)}</span>
            </div>
          </div>

          <p className="description" style={{ color: "#2d4060" }}>{campaign.description}</p>

          {/* Creator */}
          <div style={{ marginTop: 24 }}>
            <span className="meta-label" style={{ color: "#4a6080" }}>Created by</span>
            <br />
            <span className="wallet-address" style={{ marginTop: 6, display: "inline-block", background: "rgba(255,255,255,0.35)", border: "1px solid rgba(26,42,58,0.2)", color: "#1a2a3a" }}>
              {campaign.creator}
            </span>
          </div>
        </div>

        {/* ── Right: sidebar actions ── */}
        <div className="detail-sidebar">

          {/* Fund with MetaMask */}
          {isActive && (
            <div className="sidebar-card">
              <h3>Fund with MetaMask</h3>

              <div className="fund-input-wrap" style={{ marginBottom: 12 }}>
                <input
                  id="fund-amount"
                  type="number"
                  step="0.001"
                  min="0.001"
                  placeholder="0.01"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  disabled={funding}
                />
                <span>ETH</span>
              </div>

              {fundError   && <div className="alert alert-error"   style={{ marginBottom: 10 }}>{fundError}</div>}
              {fundSuccess && <div className="alert alert-success" style={{ marginBottom: 10 }}>{fundSuccess}</div>}
              {fundTx && !fundSuccess && (
                <div className="alert alert-info" style={{ marginBottom: 10 }}>
                  Confirming...{" "}
                  <a href={`https://sepolia.etherscan.io/tx/${fundTx}`} target="_blank" rel="noopener noreferrer" className="etherscan-link">
                    Etherscan ↗
                  </a>
                </div>
              )}

              <button
                id="fund-metamask-btn"
                className="btn btn-primary"
                style={{ width: "100%", justifyContent: "center" }}
                onClick={handleFund}
                disabled={funding}
              >
                {funding ? "Processing..." : "Fund with MetaMask"}
              </button>
            </div>
          )}

          {/* Fund with Card (Simulated) */}
          {isActive && (
            <div className="sidebar-card">
              <h3>Fund with Credit Card</h3>
              <p style={{ fontSize: "0.85rem", color: "var(--text-muted)", marginBottom: 8 }}>
                No crypto wallet? Fund this campaign directly with your card.
              </p>
              <div className="alert alert-info" style={{ fontSize: "0.78rem", marginBottom: 12, padding: "8px 12px" }}>
                <strong>Demo mode:</strong> Simulated payment flow. No real funds transferred.
              </div>
              <button
                id="fund-card-btn"
                className="btn btn-outline"
                style={{ width: "100%", justifyContent: "center" }}
                onClick={() => { setShowCardPay(true); setCardStep("form"); setCardError(""); }}
              >
                Fund with Card
              </button>
            </div>
          )}


          {/* Finalise (anyone can call after deadline) */}
          {isActive && deadlinePassed && (
            <div className="sidebar-card">
              <h3>Finalise Campaign</h3>
              <p style={{ fontSize: "0.85rem", color: "var(--text-muted)", marginBottom: 12 }}>
                The deadline has passed. Anyone can trigger the final resolution.
              </p>
              <button
                id="finalize-btn"
                className="btn btn-outline"
                style={{ width: "100%", justifyContent: "center" }}
                onClick={handleFinalize}
                disabled={actionLoading}
              >
                {actionLoading ? "Processing..." : "Finalise campaign"}
              </button>
            </div>
          )}

          {/* Withdraw (creator, on success) */}
          {isSuccessful && (
            <div className="sidebar-card">
              <h3>Withdraw Funds</h3>
              <p style={{ fontSize: "0.85rem", color: "var(--text-muted)", marginBottom: 12 }}>
                Goal reached! Withdraw the funds to your wallet.
              </p>
              <button
                id="withdraw-btn"
                className="btn btn-success"
                style={{ width: "100%", justifyContent: "center" }}
                onClick={handleWithdraw}
                disabled={actionLoading}
              >
                {actionLoading ? "Processing..." : "Withdraw funds"}
              </button>
            </div>
          )}

          {/* Refund (investor, on failure) */}
          {isFailed && (
            <div className="sidebar-card">
              <h3>Claim Refund</h3>
              <p style={{ fontSize: "0.85rem", color: "var(--text-muted)", marginBottom: 12 }}>
                Campaign did not reach its goal. Claim your refund.
              </p>
              <button
                id="refund-btn"
                className="btn btn-danger"
                style={{ width: "100%", justifyContent: "center" }}
                onClick={handleRefund}
                disabled={actionLoading}
              >
                {actionLoading ? "Processing..." : "Claim refund"}
              </button>
            </div>
          )}

          {/* Action feedback */}
          {actionMsg   && <div className="alert alert-success">{actionMsg}</div>}
          {actionError && <div className="alert alert-error">{actionError}</div>}

          {/* Etherscan link */}
          <div className="sidebar-card">
            <h3>Verify on-chain</h3>
            <a
              href={`https://sepolia.etherscan.io/address/${address}`}
              target="_blank"
              rel="noopener noreferrer"
              className="etherscan-link"
            >
              View contract on Etherscan ↗
            </a>
            <div className="divider" />
            <span className="wallet-address" style={{ fontSize: "0.75rem", wordBreak: "break-all" }}>
              {address}
            </span>
          </div>

        </div>
      </div>

      {/* ── Card Payment Modal ── */}
      {showCardPay && (
        <div className="modal-overlay" onClick={() => { if (cardStep !== "processing") setShowCardPay(false); }}>
          <div className="modal-content" onClick={e => e.stopPropagation()} style={{ height: "auto", maxHeight: "92vh" }}>

            <div className="modal-header">
              <h3>{cardStep === "success" ? "Payment Confirmed" : cardStep === "processing" ? "Processing Payment" : "Fund with Card"}</h3>
              {cardStep !== "processing" && (
                <button className="modal-close-btn" onClick={() => setShowCardPay(false)}>&times;</button>
              )}
            </div>

            <div className="modal-body">

              {/* ── STEP 1: Form ── */}
              {cardStep === "form" && (
                <div className="card-pay-step">

                  {/* Exchange rate + amount */}
                  <div className="pay-amount-display">
                    <span>Amount to pay</span>
                    <strong>{payAmount} ETH ≈ €{(parseFloat(payAmount) * 2800).toFixed(2)}</strong>
                  </div>

                  {/* Card number */}
                  <div className="pay-field">
                    <label>Card number</label>
                    <input
                      type="text"
                      inputMode="numeric"
                      placeholder="1234 5678 9012 3456"
                      maxLength={19}
                      value={cardNum}
                      onChange={e => {
                        const v = e.target.value.replace(/\D/g, "").substring(0, 16);
                        setCardNum(v);
                      }}
                      className={cardError && !cardNum ? "error" : ""}
                    />
                  </div>

                  {/* Name */}
                  <div className="pay-field">
                    <label>Cardholder name</label>
                    <input
                      type="text"
                      placeholder="John Smith"
                      value={cardName}
                      onChange={e => setCardName(e.target.value.toUpperCase())}
                      className={cardError && !cardName ? "error" : ""}
                    />
                  </div>

                  {/* Expiry + CVV */}
                  <div className="pay-row">
                    <div className="pay-field">
                      <label>Expiry date</label>
                      <input
                        type="text"
                        placeholder="MM/YY"
                        maxLength={5}
                        value={cardExpiry}
                        onChange={e => {
                          let v = e.target.value.replace(/\D/g, "");
                          if (v.length >= 3) v = v.substring(0,2) + "/" + v.substring(2,4);
                          setCardExpiry(v);
                        }}
                        className={cardError && !cardExpiry ? "error" : ""}
                      />
                    </div>
                    <div className="pay-field">
                      <label>CVV</label>
                      <input
                        type="password"
                        placeholder="•••"
                        maxLength={4}
                        value={cardCvv}
                        onChange={e => setCardCvv(e.target.value.replace(/\D/g, "").substring(0,4))}
                        className={cardError && !cardCvv ? "error" : ""}
                      />
                    </div>
                  </div>

                  {/* Email */}
                  <div className="pay-field">
                    <label>Email</label>
                    <input
                      type="email"
                      placeholder="you@example.com"
                      value={cardEmail}
                      onChange={e => setCardEmail(e.target.value)}
                      className={cardError && !cardEmail ? "error" : ""}
                    />
                  </div>

                  {cardError && (
                    <div className="alert alert-error" style={{ fontSize: "0.83rem" }}>{cardError}</div>
                  )}

                  <button
                    className="btn btn-primary"
                    style={{ width: "100%", justifyContent: "center", marginTop: 4 }}
                    onClick={() => {
                      if (!cardNum || cardNum.length < 16) return setCardError("Enter a valid 16-digit card number.");
                      if (!cardName.trim()) return setCardError("Enter the cardholder name.");
                      if (!cardExpiry || cardExpiry.length < 5) return setCardError("Enter a valid expiry date (MM/YY).");
                      if (!cardCvv || cardCvv.length < 3) return setCardError("Enter a valid CVV.");
                      if (!cardEmail.includes("@")) return setCardError("Enter a valid email address.");
                      setCardError("");
                      setCardStep("processing");
                      setProcStep(0);
                      // Simulate processing steps
                      setTimeout(() => setProcStep(1), 1000);
                      setTimeout(() => setProcStep(2), 2500);
                      setTimeout(() => setProcStep(3), 4000);
                      setTimeout(() => setCardStep("success"), 5200);
                    }}
                  >
                    Pay {payAmount} ETH →
                  </button>

                  <p className="pay-sandbox-note">Simulated payment — no real funds transferred</p>
                </div>
              )}

              {/* ── STEP 2: Processing ── */}
              {cardStep === "processing" && (
                <div className="pay-processing">
                  <div className="pay-processing-spinner" />
                  <p style={{ fontWeight: 600, margin: 0 }}>Processing your payment...</p>
                  <ul className="pay-step-list">
                    {[
                      "Verifying card details",
                      "3D Secure authentication",
                      "Converting EUR → ETH",
                      "Sending ETH to smart contract",
                    ].map((label, i) => (
                      <li key={i} className={procStep > i ? "done" : procStep === i ? "active" : ""}>
                        <span className="step-icon">
                          {procStep > i ? "✓" : procStep === i ? "●" : i + 1}
                        </span>
                        {label}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* ── STEP 3: Success ── */}
              {cardStep === "success" && (
                <div className="pay-success">
                  <div className="pay-success-icon">✓</div>
                  <h3>Payment Successful!</h3>
                  <p>
                    Your contribution of <strong>{payAmount} ETH</strong> has been sent<br />
                    to the campaign smart contract.
                  </p>
                  <div className="pay-success-details">
                    <div className="detail-row">
                      <span>Amount paid</span>
                      <span>{payAmount} ETH</span>
                    </div>
                    <div className="detail-row">
                      <span>Card</span>
                      <span>•••• {cardNum.slice(-4)}</span>
                    </div>
                    <div className="detail-row">
                      <span>Contract</span>
                      <span>{address.slice(0,6)}...{address.slice(-4)}</span>
                    </div>
                    <div className="detail-row">
                      <span>Status</span>
                      <span style={{ color: "#4ade80" }}>✓ Confirmed</span>
                    </div>
                  </div>
                  <button
                    className="btn btn-primary"
                    style={{ width: "100%", justifyContent: "center" }}
                    onClick={() => { setShowCardPay(false); setCardStep("form"); setCardNum(""); setCardName(""); setCardExpiry(""); setCardCvv(""); setCardEmail(""); }}
                  >
                    Close
                  </button>
                  <p className="pay-sandbox-note">Demo mode — transaction simulated for TFG purposes</p>
                </div>
              )}

            </div>
          </div>
        </div>
      )}

    </div>
  );
}

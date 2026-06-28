"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getAllCampaigns } from "../utils/contracts";

// ── Helpers ───────────────────────────────────────────────────

function progressPercent(balance, goal) {
  if (!goal || goal === "0") return 0;
  return Math.min((parseFloat(balance) / parseFloat(goal)) * 100, 100);
}

function formatDeadline(timestamp) {
  const date = new Date(timestamp * 1000);
  const now = new Date();
  const diffDays = Math.ceil((date - now) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return "Ended";
  if (diffDays === 0) return "Ends today";
  if (diffDays === 1) return "1 day left";
  return `${diffDays} days left`;
}

function StateBadge({ state }) {
  const map = {
    0: { label: "Active",      cls: "badge-active"     },
    1: { label: "Successful",  cls: "badge-successful" },
    2: { label: "Failed",      cls: "badge-failed"     },
  };
  const { label, cls } = map[state] ?? map[0];
  const dot = { 0: "🟡", 1: "🟢", 2: "🔴" }[state];
  return <span className={`badge ${cls}`}>{dot} {label}</span>;
}

// ── Campaign card ─────────────────────────────────────────────

function CampaignCard({ campaign }) {
  const pct = progressPercent(campaign.balance, campaign.goal);
  return (
    <Link href={`/campaign/${campaign.address}`} className="campaign-card">
      <div className="campaign-card-header">
        <h3>{campaign.title}</h3>
        <StateBadge state={campaign.state} />
      </div>

      <p>{campaign.description}</p>

      <div className="progress-wrap">
        <div className="progress-bar-bg">
          <div
            className={`progress-bar-fill${pct >= 100 ? " full" : ""}`}
            style={{ width: `${pct}%` }}
          />
        </div>
        <div className="progress-stats">
          <span className="progress-raised">{parseFloat(campaign.balance).toFixed(4)} ETH raised</span>
          <span className="progress-goal">of {campaign.goal} ETH</span>
        </div>
      </div>

      <div className="campaign-card-footer">
        <span>👥 {campaign.investorCount} investor{campaign.investorCount !== 1 ? "s" : ""}</span>
        <span>⏱ {formatDeadline(campaign.deadline)}</span>
      </div>
    </Link>
  );
}

// ── Main page ─────────────────────────────────────────────────

export default function HomePage() {
  const [campaigns, setCampaigns] = useState([]);
  const [loading, setLoading]     = useState(true);
  const [error, setError]         = useState(null);

  useEffect(() => {
    getAllCampaigns()
      .then(setCampaigns)
      .catch((err) => {
        console.error(err);
        setError("Could not load campaigns. Check your connection.");
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      {/* ── Hero ── */}
      <section className="hero container">
        <div className="hero-eyebrow">⬡ Powered by Ethereum Sepolia</div>
        <h1 style={{ color: "#1a2a3a" }}>
          Crowdfunding with<br />
          <span>zero intermediaries</span>
        </h1>
        <p>
          Smart contracts hold funds automatically. Money goes to creators only
          if the goal is met — otherwise investors get a full refund.
        </p>
        <Link href="/create" className="btn btn-primary">
          Start a campaign →
        </Link>
      </section>

      {/* ── Campaign list ── */}
      <section className="container">
        <div className="campaigns-section">
          <div className="page-header">
            <h1>Live campaigns</h1>
            {!loading && (
              <span style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>
                {campaigns.length} campaign{campaigns.length !== 1 ? "s" : ""} on-chain
              </span>
            )}
          </div>

          {loading && (
            <div className="spinner-wrap">
              <div className="spinner" />
            </div>
          )}

          {error && <div className="alert alert-error">{error}</div>}

          {!loading && !error && campaigns.length === 0 && (
            <div className="empty-state">
              <h3>No campaigns yet</h3>
              <p>Be the first to launch one.</p>
              <br />
              <Link href="/create" className="btn btn-primary">
                Create campaign
              </Link>
            </div>
          )}

          {!loading && !error && campaigns.length > 0 && (
            <div className="campaigns-grid">
              {campaigns.map((c) => (
                <CampaignCard key={c.address} campaign={c} />
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}

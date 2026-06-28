"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { logout } from "../../utils/firebase";
import { useRouter } from "next/navigation";

export default function Navbar() {
  const { user } = useAuth();       // Firebase user (Web2)
  const [wallet, setWallet] = useState(null); // MetaMask wallet (Web3)
  const router = useRouter();

  useEffect(() => {
    if (typeof window !== "undefined" && window.ethereum) {
      // Check if already connected
      window.ethereum
        .request({ method: "eth_accounts" })
        .then((accounts) => {
          if (accounts.length > 0) setWallet(accounts[0]);
        });

      // Listen for account changes
      window.ethereum.on("accountsChanged", (accounts) => {
        setWallet(accounts.length > 0 ? accounts[0] : null);
      });
    }
  }, []);

  // Connect MetaMask and treat it as login
  // wallet_requestPermissions forces the account chooser popup every time,
  // even if the user has already connected accounts previously.
  async function connectWallet() {
    if (!window.ethereum) {
      alert("MetaMask is not installed. Please install it from metamask.io");
      return;
    }
    try {
      // Force the account selection popup
      await window.ethereum.request({
        method: "wallet_requestPermissions",
        params: [{ eth_accounts: {} }],
      });
      // After user selects an account, retrieve the active one
      const accounts = await window.ethereum.request({
        method: "eth_accounts",
      });
      if (accounts.length > 0) setWallet(accounts[0]);
    } catch (err) {
      if (err.code !== 4001) {
        // 4001 = user rejected — ignore silently
        alert("Could not connect MetaMask: " + (err.message || err));
      }
    }
  }

  // Disconnect MetaMask (Web3 logout)
  function disconnectWallet() {
    setWallet(null);
  }

  // Shorten wallet address: 0x1234...5678
  function shortAddress(addr) {
    return addr.slice(0, 6) + "..." + addr.slice(-4);
  }

  // A user is "logged in" if they have either a Firebase account or a wallet
  const isLoggedIn = !!user || !!wallet;

  return (
    <nav className="navbar">
      <div className="container navbar-inner">
        {/* Logo */}
        <Link href="/" className="navbar-logo">
          ⬡ CW2.5
        </Link>

        <div className="navbar-links">
          <Link href="/" className="btn btn-outline btn-sm">
            Campaigns
          </Link>
          <Link href="/create" className="btn btn-outline btn-sm">
            + New Campaign
          </Link>

          {/* ── Web3: MetaMask wallet ── */}
          {wallet ? (
            // Wallet connected → show address + disconnect option
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span
                className="wallet-address"
                title={wallet}
                style={{ cursor: "default" }}
              >
                🦊 {shortAddress(wallet)}
              </span>
              <button
                id="disconnect-wallet-btn"
                className="btn btn-outline btn-sm"
                onClick={disconnectWallet}
                title="Disconnect wallet"
              >
                ✕
              </button>
            </div>
          ) : (
            // No wallet → show connect button (only if not logged in via email)
            !user && (
              <button
                id="connect-wallet-btn"
                className="btn btn-outline btn-sm"
                onClick={connectWallet}
              >
                🦊 Connect Wallet
              </button>
            )
          )}

          {/* ── Web2: Firebase email user ── */}
          {user ? (
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ fontSize: "0.82rem", color: "var(--text-muted)" }}>
                {user.email}
              </span>
              <button
                id="logout-btn"
                className="btn btn-outline btn-sm"
                onClick={logout}
              >
                Log out
              </button>
            </div>
          ) : (
            // No Firebase user and no wallet → show Log in button
            !wallet && (
              <Link href="/login" className="btn btn-primary btn-sm">
                Log in
              </Link>
            )
          )}
        </div>
      </div>
    </nav>
  );
}

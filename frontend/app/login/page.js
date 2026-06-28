"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { loginWithEmail } from "../../utils/firebase";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState("");

  async function handleLogin(e) {
    e.preventDefault();
    setError("");

    if (!email || !password) return setError("Email and password are required.");

    try {
      setLoading(true);
      await loginWithEmail(email, password);
      router.push("/"); // redirect to homepage on success
    } catch (err) {
      if (
        err.code === "auth/user-not-found" ||
        err.code === "auth/wrong-password" ||
        err.code === "auth/invalid-credential"
      ) {
        setError("Incorrect email or password.");
      } else if (err.code === "auth/invalid-email") {
        setError("Invalid email address.");
      } else if (err.code === "auth/too-many-requests") {
        setError("Too many attempts. Please try again later.");
      } else {
        setError(err.message || "Login failed. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }

  // Connect MetaMask (Web3 login) — wallet connection IS the login
  // wallet_requestPermissions forces the account chooser popup every time.
  async function handleMetaMask() {
    if (!window.ethereum) {
      return alert(
        "MetaMask is not installed. Get it at metamask.io"
      );
    }
    try {
      // Force the account selection popup — always shows, even if already connected
      await window.ethereum.request({
        method: "wallet_requestPermissions",
        params: [{ eth_accounts: {} }],
      });
      // Read the account the user just selected
      const accounts = await window.ethereum.request({ method: "eth_accounts" });
      if (!accounts || accounts.length === 0) {
        setError("No account selected. Please try again.");
        return;
      }
      // Redirect — Navbar will detect the active account via eth_accounts on mount
      router.push("/");
    } catch (err) {
      if (err.code === 4001) {
        setError("MetaMask connection cancelled.");
      } else {
        setError("Could not connect MetaMask.");
      }
    }
  }

  return (
    <div className="container" style={{ paddingTop: 64, paddingBottom: 80 }}>
      <div className="form-card">
        <h1 className="form-title">Log in</h1>

        {/* Web3 login */}
        <button
          id="login-metamask-btn"
          className="btn btn-outline"
          style={{ width: "100%", justifyContent: "center", marginBottom: 20 }}
          onClick={handleMetaMask}
        >
          🦊 Continue with MetaMask
        </button>

        {/* Divider */}
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 20 }}>
          <div className="divider" style={{ flex: 1, margin: 0 }} />
          <span style={{ color: "var(--text-muted)", fontSize: "0.8rem" }}>or</span>
          <div className="divider" style={{ flex: 1, margin: 0 }} />
        </div>

        {/* Web2 login */}
        <form onSubmit={handleLogin}>
          <div className="form-group">
            <label htmlFor="login-email">Email</label>
            <input
              id="login-email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <label htmlFor="login-password">Password</label>
            <input
              id="login-password"
              type="password"
              placeholder="Your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
            />
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          <button
            id="login-btn"
            type="submit"
            className="btn btn-primary"
            style={{ width: "100%", justifyContent: "center" }}
            disabled={loading}
          >
            {loading ? "⏳ Logging in..." : "Log in →"}
          </button>
        </form>

        <div className="divider" />

        <p style={{ textAlign: "center", fontSize: "0.88rem", color: "var(--text-muted)" }}>
          Don't have an account?{" "}
          <Link href="/register" style={{ color: "var(--accent-2)" }}>Register</Link>
        </p>
      </div>
    </div>
  );
}

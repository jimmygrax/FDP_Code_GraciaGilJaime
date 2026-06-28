import "./globals.css";
import Navbar from "./components/Navbar";
import { AuthProvider } from "./context/AuthContext";

export const metadata = {
  title: "CW2.5 — Crowdfunding on Ethereum",
  description:
    "A trustless crowdfunding platform on Ethereum Sepolia. Fund campaigns with ETH or card. No intermediaries.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        {/* AuthProvider makes the current user available to all components */}
        <AuthProvider>
          <Navbar />
          <main>{children}</main>
        </AuthProvider>
      </body>
    </html>
  );
}

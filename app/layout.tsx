import type { Metadata } from "next";
import { Nav } from "@/components/nav";
import Link from "next/link";
import { Flame } from "lucide-react";
import { isDemo } from "@/lib/supabase";
import "./globals.css";
export const metadata: Metadata = {
  title: "Village Esports | Own the Battleground",
  description:
    "Compete in Free Fire MAX tournaments, track your registrations and rise through the leaderboard.",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <Nav />
        {isDemo && (
          <div className="demo-banner">
            <span className="live-dot" /> DEMO MODE{" "}
            <span>Fee previews · No payment collection</span>
          </div>
        )}
        <main>{children}</main>
        <footer>
          <div className="wrap footer-layout">
            <Link className="brand" href="/">
              <span className="brand-icon">
                <Flame size={21} />
              </span>
              <span>
                VILLAGE<span className="brand-sub">ESPORTS</span>
              </span>
            </Link>
            <span>Independent community tournaments for Free Fire MAX.</span>
            <div className="footer-links">
              <Link href="/tournaments">Tournaments</Link>
              <Link href="/leaderboard">Leaderboard</Link>
              <Link href="/login">Account</Link>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}

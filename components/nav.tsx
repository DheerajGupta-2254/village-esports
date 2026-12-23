import Link from "next/link";
import {
  Flame,
  Trophy,
  LayoutDashboard,
  LogIn,
  Menu,
  ShieldCheck,
} from "lucide-react";
import { currentUser } from "@/lib/auth";
import { logoutAction } from "@/app/actions";
export async function Nav() {
  const user = await currentUser();
  return (
    <header className="header">
      <div className="nav wrap">
        <Link className="brand" href="/">
          <span className="brand-icon">
            <Flame size={24} fill="currentColor" />
          </span>
          <span>
            VILLAGE<span className="brand-sub">ESPORTS</span>
          </span>
        </Link>
        <nav className="nav-links" aria-label="Main navigation">
          <Link href="/tournaments">Tournaments</Link>
          <Link href="/leaderboard">Leaderboard</Link>
          {user && <Link href="/dashboard">My dashboard</Link>}
          {user?.role === "admin" && <Link href="/admin">Admin</Link>}
        </nav>
        <div className="nav-actions">
          {user ? (
            <form action={logoutAction}>
              <button className="button ghost">Sign out</button>
            </form>
          ) : (
            <Link className="button primary" href="/login">
              <LogIn size={16} /> Sign in
            </Link>
          )}
        </div>
        <details className="mobile-menu">
          <summary aria-label="Navigation">
            <Menu />
          </summary>
          <div>
            <Link href="/tournaments">
              <Trophy size={16} /> Tournaments
            </Link>
            <Link href="/leaderboard">Leaderboard</Link>
            {user ? (
              <>
                <Link href="/dashboard">
                  <LayoutDashboard size={16} /> My dashboard
                </Link>
                {user.role === "admin" && (
                  <Link href="/admin">
                    <ShieldCheck size={16} /> Admin
                  </Link>
                )}
                <form action={logoutAction}>
                  <button className="button ghost">Sign out</button>
                </form>
              </>
            ) : (
              <Link href="/login">
                <LogIn size={16} /> Sign in
              </Link>
            )}
          </div>
        </details>
      </div>
    </header>
  );
}

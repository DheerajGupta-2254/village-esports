import Link from "next/link";
import {
  ArrowRight,
  Crosshair,
  ShieldCheck,
  Trophy,
  Users,
  Zap,
  Swords,
} from "lucide-react";
import { TournamentCard } from "@/components/cards";
import { tournaments } from "@/lib/data";
export const dynamic = "force-dynamic";
export default async function Home() {
  const all = await tournaments();
  const upcoming = all.filter((t) => t.status === "upcoming");
  return (
    <>
      <section className="hero">
        <div className="wrap hero-layout">
          <div className="hero-copy">
            <div className="eyebrow">
              <span className="live-dot" /> FREE FIRE MAX · COMMUNITY ESPORTS
            </div>
            <h1>
              OWN THE
              <br />
              BATTLE<span className="accent">GROUND.</span>
            </h1>
            <p>
              Rally your squad. Challenge the village. Compete in organized Free
              Fire MAX tournaments and earn your place on the leaderboard.
            </p>
            <div className="hero-actions">
              <Link className="button primary large" href="/tournaments">
                Explore tournaments <ArrowRight size={20} />
              </Link>
              <Link className="button secondary large" href="/leaderboard">
                <Trophy size={19} /> Leaderboard
              </Link>
            </div>
            <div className="hero-notes">
              <span>
                <ShieldCheck size={16} /> Simple registration
              </span>
              <span>
                <Zap size={16} /> Real competition
              </span>
            </div>
          </div>
          <div className="hero-visual" aria-hidden="true">
            <div className="target target-outer" />
            <div className="target target-inner" />
            <div className="target target-inner small" />
            <div className="hero-emblem">
              <Swords size={116} strokeWidth={1.2} />
              <div>
                VILLAGE
                <br />
                <b>ESPORTS</b>
              </div>
            </div>
            <div className="visual-label">
              <span className="live-dot" /> MATCH READY
            </div>
            <Crosshair className="side-cross" size={48} strokeWidth={1} />
          </div>
        </div>
      </section>
      <div className="stat-band">
        <div className="wrap stats">
          <div>
            <Trophy />
            <span>
              <strong>{upcoming.length}</strong>
              <small>Upcoming tournaments</small>
            </span>
          </div>
          <div>
            <Users />
            <span>
              <strong>3</strong>
              <small>Game modes</small>
            </span>
          </div>
          <div>
            <Crosshair />
            <span>
              <strong>FLEXIBLE</strong>
              <small>Admin-set entry fees</small>
            </span>
          </div>
          <div>
            <ShieldCheck />
            <span>
              <strong>100%</strong>
              <small>Community focused</small>
            </span>
          </div>
        </div>
      </div>
      <section className="wrap section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">READY TO DROP</span>
            <h2>Upcoming tournaments</h2>
            <p>Find your next challenge and secure your slot.</p>
          </div>
          <Link className="text-link" href="/tournaments">
            View all <ArrowRight size={17} />
          </Link>
        </div>
        {upcoming.length ? (
          <div className="cards">
            {upcoming.slice(0, 6).map((t) => (
              <TournamentCard key={t.id} tournament={t} />
            ))}
          </div>
        ) : (
          <div className="empty">New tournaments are on the way.</div>
        )}
      </section>
      <section className="wrap section how">
        <div className="section-heading">
          <div>
            <span className="eyebrow">YOUR NEXT MATCH</span>
            <h2>How it works</h2>
          </div>
        </div>
        <div className="how-grid">
          {[
            {
              icon: Users,
              title: "Choose your mode",
              text: "Enter solo, duo or squad tournaments.",
            },
            {
              icon: ShieldCheck,
              title: "Secure your slot",
              text: "Submit your Free Fire details for approval.",
            },
            {
              icon: Trophy,
              title: "Play for glory",
              text: "Get room details, compete and climb the leaderboard.",
            },
          ].map(({ icon: Icon, title, text }) => (
            <div className="panel how-item" key={title}>
              <div className="mini-icon">
                <Icon />
              </div>
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

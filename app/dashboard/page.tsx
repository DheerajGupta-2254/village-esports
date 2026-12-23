import Link from "next/link";
import { ArrowRight, Trophy, UserRound, CalendarDays } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { registrations, tournaments, rooms, results } from "@/lib/data";
import { formatDate } from "@/lib/format";
import { formatFee } from "@/lib/fees";
import { PaymentBadge } from "@/components/payment-badge";
export const dynamic = "force-dynamic";
export default async function Dashboard() {
  const user = await requireUser();
  const [entries, events, roomList, ranks] = await Promise.all([
    registrations(user),
    tournaments(),
    rooms(user),
    results(),
  ]);
  const own = entries.filter((r) => r.owner_id === user.id);
  return (
    <section className="wrap section page-section">
      <div className="section-heading">
        <div>
          <span className="eyebrow">PLAYER HQ</span>
          <h1 className="page-title">Hi, {user.name}</h1>
          <p>Manage your entries, match schedules and results.</p>
        </div>
        {user.role === "admin" && (
          <Link className="button primary" href="/admin">
            Admin dashboard <ArrowRight size={17} />
          </Link>
        )}
      </div>
      <div className="dashboard-stats">
        {[
          { label: "My registrations", value: own.length, Icon: UserRound },
          {
            label: "Approved",
            value: own.filter((r) => r.status === "approved").length,
            Icon: CalendarDays,
          },
          {
            label: "Wins",
            value: ranks.filter(
              (r) =>
                r.place === 1 && own.some((e) => e.id === r.registration_id),
            ).length,
            Icon: Trophy,
          },
        ].map(({ label, value, Icon }) => (
          <div className="panel stat" key={label}>
            <Icon />
            <div>
              <strong>{value}</strong>
              <p>{label}</p>
            </div>
          </div>
        ))}
      </div>
      <h2>My registrations</h2>
      {own.length ? (
        <div className="stack">
          {own.map((r) => {
            const t = events.find((t) => t.id === r.tournament_id);
            const room = roomList.find(
              (room) => room.tournament_id === r.tournament_id,
            );
            const rank = ranks.find((rank) => rank.registration_id === r.id);
            return (
              <article className="panel" key={r.id}>
                <div className="row">
                  <h3>{t?.title || "Tournament"}</h3>
                  <div className="status-group">
                    <span className={"status " + r.status}>{r.status}</span>
                    <PaymentBadge status={r.payment_status} />
                  </div>
                </div>
                <p>
                  {r.team_name} · {r.members.length} player(s)
                </p>
                <p>
                  Registered entry fee:{" "}
                  <strong>{formatFee(r.entry_fee_paise)}</strong>
                </p>
                {t && (
                  <p>
                    <CalendarDays size={16} /> {formatDate(t.starts_at)}
                  </p>
                )}
                {room && r.status === "approved" && (
                  <div className="notice success">
                    Room ID <b>{room.room_id}</b> · Password{" "}
                    <b>{room.password}</b>
                  </div>
                )}
                {rank && (
                  <p>
                    Rank #{rank.place} · {rank.points} points · {rank.kills}{" "}
                    kills
                  </p>
                )}
                <div className="row start">
                  <Link className="text-link" href={"/registrations/" + r.id}>
                    Registration details <ArrowRight size={16} />
                  </Link>
                  <Link
                    className="text-link"
                    href={"/tournaments/" + r.tournament_id}
                  >
                    View match <ArrowRight size={16} />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="empty">
          <Trophy size={32} />
          <h3>No registrations yet</h3>
          <p>Find your next tournament and submit your registration.</p>
          <Link className="button primary" href="/tournaments">
            Browse tournaments
          </Link>
        </div>
      )}
    </section>
  );
}

import Link from "next/link";
import {
  ShieldCheck,
  Plus,
  Search,
  Users,
  Trophy,
  CalendarDays,
} from "lucide-react";
import { requireAdminUser } from "@/lib/auth";
import { tournaments, registrations, results, rooms } from "@/lib/data";
import { formatDate } from "@/lib/format";
import { formatFee } from "@/lib/fees";
import { PaymentBadge } from "@/components/payment-badge";
import {
  RoomForm,
  RegistrationControls,
  RosterForm,
} from "@/components/admin-forms";
import { deleteTournamentAction } from "@/app/actions";
import { DeleteButton } from "@/components/delete-button";
export const dynamic = "force-dynamic";
export default async function Admin({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; tournament?: string }>;
}) {
  const user = await requireAdminUser();
  const [events, entries, ranks, roomList] = await Promise.all([
    tournaments(true),
    registrations(user),
    results(),
    rooms(user),
  ]);
  const filters = await searchParams;
  const query = (filters.q || "").toLowerCase();
  const filtered = entries.filter(
    (r) =>
      (!filters.status || filters.status === r.status) &&
      (!filters.tournament || filters.tournament === r.tournament_id) &&
      (!query ||
        [
          r.team_name,
          ...r.members.flatMap((m) => [m.name, m.uid, m.ign, m.mobile]),
        ].some((v) => v.toLowerCase().includes(query))),
  );
  return (
    <section className="wrap section page-section">
      <div className="section-heading">
        <div>
          <span className="eyebrow">
            <ShieldCheck size={16} /> ADMIN CONTROL
          </span>
          <h1 className="page-title">Tournament management</h1>
          <p>Organize events, approve teams and publish match results.</p>
        </div>
        <Link className="button primary" href="/admin/tournaments/new">
          <Plus size={18} /> New tournament
        </Link>
      </div>
      <div className="dashboard-stats">
        {[
          { label: "Tournaments", count: events.length, Icon: Trophy },
          { label: "Registrations", count: entries.length, Icon: Users },
          {
            label: "Pending approvals",
            count: entries.filter((r) => r.status === "pending").length,
            Icon: CalendarDays,
          },
        ].map(({ label, count, Icon }) => (
          <div className="panel stat" key={label}>
            <Icon />
            <div>
              <strong>{count}</strong>
              <p>{label}</p>
            </div>
          </div>
        ))}
      </div>
      <h2>Tournaments</h2>
      <div className="stack">
        {events.map((t) => (
          <article className="panel" key={t.id}>
            <div className="row">
              <div>
                <h3>{t.title}</h3>
                <p>
                  {t.category} · {formatDate(t.starts_at)} · {t.registered}/
                  {t.max_slots} slots · Entry fee:{" "}
                  {formatFee(t.entry_fee_paise)}
                </p>
              </div>
              <span className={"status " + t.status}>{t.status}</span>
            </div>
            <div className="row start">
              <Link
                className="button secondary"
                href={"/admin/tournaments/" + t.id}
              >
                Edit tournament
              </Link>
              <DeleteButton action={deleteTournamentAction.bind(null, t.id)} />
            </div>
            <details className="admin-details">
              <summary>Room information</summary>
              <RoomForm
                id={t.id}
                room={roomList.find((r) => r.tournament_id === t.id)}
              />
            </details>
          </article>
        ))}
      </div>
      <div className="section-heading admin-heading">
        <div>
          <h2>Registrations & teams</h2>
          <p>
            Search player names, UID, mobile numbers or team names. Track
            payment status manually while collection remains disabled.
          </p>
        </div>
      </div>
      <form method="get" className="panel filter-form">
        <label className="field">
          <span>
            <Search size={15} /> Search players
          </span>
          <input
            name="q"
            defaultValue={filters.q}
            placeholder="Name, UID or team"
          />
        </label>
        <label className="field">
          <span>Status</span>
          <select name="status" defaultValue={filters.status || ""}>
            <option value="">All statuses</option>
            {["pending", "approved", "rejected"].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Tournament</span>
          <select name="tournament" defaultValue={filters.tournament || ""}>
            <option value="">All tournaments</option>
            {events.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </select>
        </label>
        <button className="button primary">Apply filters</button>
      </form>
      {filtered.length ? (
        <div className="stack">
          {filtered.map((r) => (
            <article className="panel" key={r.id}>
              <div className="row">
                <div>
                  <h3>{r.team_name}</h3>
                  <p>{events.find((t) => t.id === r.tournament_id)?.title}</p>
                  <p>
                    Registered entry fee:{" "}
                    <strong>{formatFee(r.entry_fee_paise)}</strong>
                  </p>
                  <p className="registration-id">Registration ID: {r.id}</p>
                </div>
                <div className="status-group">
                  <span className={"status " + r.status}>{r.status}</span>
                  <PaymentBadge status={r.payment_status} />
                </div>
              </div>
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Player</th>
                      <th>IGN</th>
                      <th>UID</th>
                      <th>Mobile</th>
                    </tr>
                  </thead>
                  <tbody>
                    {r.members.map((m) => (
                      <tr key={m.uid}>
                        <td>{m.name}</td>
                        <td>{m.ign}</td>
                        <td>{m.uid}</td>
                        <td>{m.mobile}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <RosterForm r={r} />
              <RegistrationControls
                r={r}
                result={ranks.find((rank) => rank.registration_id === r.id)}
              />
            </article>
          ))}
        </div>
      ) : (
        <div className="empty">No registrations match your filters.</div>
      )}
    </section>
  );
}

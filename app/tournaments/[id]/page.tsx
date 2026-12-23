import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CalendarDays,
  MapPin,
  Trophy,
  Users,
  ShieldCheck,
} from "lucide-react";
import { tournaments, rooms, results } from "@/lib/data";
import { currentUser } from "@/lib/auth";
import { CATEGORY_SIZE } from "@/lib/types";
import { isRegistrationOpen } from "@/lib/validation";
import { formatDate } from "@/lib/format";
import { formatFee } from "@/lib/fees";
import { ActionForm } from "@/components/action-form";
import { Field } from "@/components/fields";
import { registerAction } from "@/app/actions";
export const dynamic = "force-dynamic";
export default async function Details({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const t = (await tournaments()).find((item) => item.id === id);
  if (!t) notFound();
  const user = await currentUser();
  const room = user
    ? (await rooms(user)).find((r) => r.tournament_id === id)
    : null;
  const ranks = (await results()).filter((r) => r.tournament_id === id);
  const open = isRegistrationOpen(t) && t.registered < t.max_slots;
  return (
    <section className="wrap section page-section">
      <Link className="text-link back" href="/tournaments">
        <ArrowLeft size={18} /> All tournaments
      </Link>
      <div className="detail-banner">
        <span className="tag">{t.category.toUpperCase()}</span>
        <span className={"status " + t.status}>{t.status}</span>
        <h1 className="page-title">{t.title}</h1>
        <p>{t.description}</p>
        <div className="detail-grid">
          <span>
            <CalendarDays /> {formatDate(t.starts_at)}
          </span>
          <span>
            <MapPin /> {t.map}
          </span>
          <span>
            <Users /> {t.registered}/{t.max_slots} slots
          </span>
          <span>
            <Trophy /> {t.prize}
          </span>
          <span className="entry-fee-detail">
            Entry fee: {formatFee(t.entry_fee_paise)}
          </span>
        </div>
      </div>
      <div className="two-col">
        <div className="panel">
          <h2>Match information</h2>
          <p>
            Free Fire MAX · {t.category} · {t.map}
          </p>
          <hr />
          <h3>Schedule</h3>
          <p>{formatDate(t.starts_at)}</p>
          <hr />
          <h3>Room details</h3>
          {room ? (
            <div className="notice success">
              <b>Room ID</b> {room.room_id}
              <br />
              <b>Password</b> {room.password}
            </div>
          ) : (
            <p>
              Room credentials become available to approved participants when
              published.
            </p>
          )}
          <hr />
          <h3>Results</h3>
          {ranks.length ? (
            <div className="stack">
              {ranks.map((r) => (
                <div className="row" key={r.id}>
                  <span>
                    #{r.place} {r.team_name}
                  </span>
                  <b>{r.points} pts</b>
                </div>
              ))}
            </div>
          ) : (
            <p>Results will be posted here after the match.</p>
          )}
        </div>
        <div className="panel">
          <h2>Register for tournament</h2>
          <div className="notice">
            <ShieldCheck size={18} /> Entry fee:{" "}
            <strong>{formatFee(t.entry_fee_paise)}</strong>
            {" · "}
            {CATEGORY_SIZE[t.category]} player
            {CATEGORY_SIZE[t.category] > 1 ? "s" : ""} per entry
            <br />
            <span>
              Payment collection is disabled. Submit your details for
              registration review.
            </span>
          </div>
          {!open ? (
            <p className="notice error">
              Registration is closed or slots are full.
            </p>
          ) : !user ? (
            <>
              <p>Sign in or create a player account to register.</p>
              <Link className="button primary" href="/login">
                Sign in to register
              </Link>
            </>
          ) : (
            <ActionForm
              action={registerAction.bind(null, id)}
              label="Submit registration"
              className="stack"
            >
              <input
                type="hidden"
                name="entry_fee_paise"
                value={t.entry_fee_paise}
              />
              {t.category !== "solo" && (
                <Field
                  name="team_name"
                  label="Team name"
                  placeholder="Enter your team name"
                  required
                  maxLength={60}
                />
              )}
              {Array.from({ length: CATEGORY_SIZE[t.category] }, (_, i) => (
                <fieldset key={i} className="player-fields">
                  <legend>
                    {t.category === "solo"
                      ? "Player details"
                      : i === 0
                        ? "Captain details"
                        : "Teammate " + i}
                  </legend>
                  <Field
                    name={"name" + i}
                    label="Player name"
                    required
                    maxLength={80}
                  />
                  <Field
                    name={"mobile" + i}
                    label="Mobile number"
                    placeholder="10-digit number"
                    inputMode="tel"
                    required
                    pattern="[6-9][0-9]{9}"
                  />
                  <Field
                    name={"uid" + i}
                    label="Free Fire UID"
                    inputMode="numeric"
                    required
                    pattern="[0-9]{6,15}"
                  />
                  <Field
                    name={"ign" + i}
                    label="In-game name"
                    required
                    maxLength={40}
                  />
                </fieldset>
              ))}
            </ActionForm>
          )}
        </div>
      </div>
    </section>
  );
}

import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, ArrowRight, ShieldCheck } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { registrations, tournaments } from "@/lib/data";
import { formatCategory, formatFee, whatsappRegistrationUrl } from "@/lib/fees";
import { PaymentBadge } from "@/components/payment-badge";
import type { Category } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function RegistrationDetails({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const [entries, events] = await Promise.all([
    registrations(user),
    tournaments(),
  ]);
  const registration = entries.find(
    (entry) => entry.id === id && entry.owner_id === user.id,
  );
  if (!registration) notFound();

  const tournament = events.find(
    (event) => event.id === registration.tournament_id,
  );
  const category: Category =
    tournament?.category ??
    (registration.members.length === 4
      ? "squad"
      : registration.members.length === 2
        ? "duo"
        : "solo");
  const event = { title: tournament?.title || "Tournament", category };
  const fee = formatFee(registration.entry_fee_paise);

  return (
    <section className="wrap section page-section">
      <div className="panel registration-success">
        <div className="success-symbol">
          <CheckCircle2 size={46} />
        </div>
        <span className="eyebrow">Village Esports registration</span>
        <h1 className="page-title">REGISTRATION SUBMITTED SUCCESSFULLY!</h1>
        <p>Your registration has been received.</p>
        <div className="receipt-summary">
          <div>
            <span className="muted">Tournament</span>
            <h3>{event.title}</h3>
            <p>
              {formatCategory(category)} · {registration.team_name}
            </p>
          </div>
          <div>
            <span className="muted">Entry Fee</span>
            <strong className="receipt-fee">{fee}</strong>
          </div>
        </div>
        <p className="registration-id">
          <strong>Registration ID:</strong> {registration.id}
        </p>
        <div className="status-group">
          <span className={"status " + registration.status}>
            Registration: {registration.status}
          </span>
          <PaymentBadge status={registration.payment_status} />
        </div>
        <h2>Player details</h2>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Player Name</th>
                <th>Free Fire UID</th>
                <th>In-game Name</th>
              </tr>
            </thead>
            <tbody>
              {registration.members.map((player, index) => (
                <tr key={player.uid}>
                  <td>
                    {player.name}
                    {index === 0 && category !== "solo" ? " (Captain)" : ""}
                  </td>
                  <td>{player.uid}</td>
                  <td>{player.ign}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="notice payment-notice">
          <ShieldCheck size={20} /> Payment collection is disabled. Do not send
          money until applicable eligibility and payment-provider requirements
          have been confirmed.
        </div>
        <h2>Your next step</h2>
        <p>
          Please contact the Village Esports admin on WhatsApp to receive
          payment instructions and complete your registration when payment
          collection is authorized.
        </p>
        <p>
          {registration.entry_fee_paise === 0
            ? "No payment is required for this entry."
            : "After completing the payment, please wait for admin verification."}
        </p>
        <a
          className="button whatsapp-button"
          href={whatsappRegistrationUrl(registration, event)}
          target="_blank"
          rel="noopener noreferrer"
        >
          <svg
            aria-hidden="true"
            width="25"
            height="25"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M20.6 11.7a8.5 8.5 0 0 1-12.7 7.4L3 20.4l1.3-4.7A8.5 8.5 0 1 1 20.6 11.7Z" />
            <path
              d="M8 8.1c.5-.7 1.3-.6 1.5 0l.8 1.8c.1.3-.2.7-.6 1.1a7 7 0 0 0 3.1 3.1c.4-.4.8-.8 1.1-.6l1.8.8c.6.3.7 1 .1 1.5-2.2 1.9-8.8-3.5-8.1-6.7Z"
              fill="currentColor"
              stroke="none"
            />
          </svg>
          CONTACT ADMIN ON WHATSAPP
        </a>
        <Link className="button secondary" href="/dashboard">
          Back to dashboard <ArrowRight size={17} />
        </Link>
      </div>
    </section>
  );
}

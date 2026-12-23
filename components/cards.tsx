import Link from "next/link";
import {
  ArrowUpRight,
  CalendarDays,
  MapPin,
  Trophy,
  Users,
  UserRound,
  Swords,
  Crosshair,
} from "lucide-react";
import { formatDate } from "@/lib/format";
import { formatFee } from "@/lib/fees";
import type { Tournament } from "@/lib/types";
const icons = { solo: UserRound, duo: Swords, squad: Users };
export function TournamentCard({ tournament: t }: { tournament: Tournament }) {
  const Icon = icons[t.category];
  const percent = Math.min(100, Math.round((t.registered / t.max_slots) * 100));
  return (
    <article className="tournament-card">
      <div className={"card-art " + t.category}>
        <div className="card-cross">
          <Crosshair size={110} strokeWidth={0.65} />
        </div>
        <span className="tag">
          <Icon size={14} /> {t.category.toUpperCase()}
        </span>
        <span className={"status " + t.status}>{t.status}</span>
        <div className="art-symbol">
          <Icon size={54} strokeWidth={1.5} />
        </div>
        <div className="art-map">{t.map.toUpperCase()}</div>
      </div>
      <div className="card-content">
        <h3>{t.title}</h3>
        <p className="muted detail">
          <CalendarDays size={15} />
          {formatDate(t.starts_at)}
        </p>
        <p className="muted detail">
          <MapPin size={15} />
          {t.map} · Free Fire MAX
        </p>
        <div className="prize">
          <Trophy size={17} />
          <span>{t.prize}</span>
        </div>
        <div className="fee-row">
          <span>Entry fee</span>
          <strong>{formatFee(t.entry_fee_paise)}</strong>
        </div>
        <div className="slots">
          <span>Slots filled</span>
          <strong>
            {t.registered}/{t.max_slots}
          </strong>
        </div>
        <div className="progress">
          <span style={{ width: percent + "%" }} />
        </div>
        <Link className="button card-button" href={"/tournaments/" + t.id}>
          View tournament <ArrowUpRight size={17} />
        </Link>
      </div>
    </article>
  );
}

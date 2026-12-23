import Link from "next/link";
import { TournamentCard } from "@/components/cards";
import { tournaments } from "@/lib/data";
export const dynamic = "force-dynamic";
export default async function Tournaments({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string }>;
}) {
  const { mode } = await searchParams;
  const all = await tournaments();
  const filtered = all.filter(
    (t) => !mode || mode === "all" || t.category === mode,
  );
  return (
    <section className="wrap section page-section">
      <div className="section-heading">
        <div>
          <span className="eyebrow">THE ARENA</span>
          <h1 className="page-title">Tournaments</h1>
          <p>Choose your game mode and prepare for battle.</p>
        </div>
      </div>
      <div className="filters">
        {["all", "solo", "duo", "squad"].map((category) => (
          <Link
            key={category}
            href={
              category === "all"
                ? "/tournaments"
                : "/tournaments?mode=" + category
            }
            className={
              "filter " + ((mode || "all") === category ? "active" : "")
            }
          >
            {category === "all" ? "All tournaments" : category}
          </Link>
        ))}
      </div>
      {filtered.length ? (
        <div className="cards">
          {filtered.map((t) => (
            <TournamentCard tournament={t} key={t.id} />
          ))}
        </div>
      ) : (
        <div className="empty">No tournaments in this category.</div>
      )}
    </section>
  );
}

import { Trophy, Medal } from "lucide-react";
import { results, tournaments } from "@/lib/data";
export const dynamic = "force-dynamic";
export default async function Leaderboard() {
  const [ranks, events] = await Promise.all([results(), tournaments()]);
  const winners = ranks.filter((r) => r.place === 1);
  return (
    <section className="wrap section page-section">
      <div className="section-heading">
        <div>
          <span className="eyebrow">HALL OF FAME</span>
          <h1 className="page-title">Leaderboard</h1>
          <p>Celebrate champions and see the latest tournament standings.</p>
        </div>
      </div>
      {winners.length > 0 && (
        <>
          <h2>Champions</h2>
          <div className="cards">
            {winners.map((r) => (
              <div className="panel champion" key={r.id}>
                <Trophy size={35} />
                <span className="eyebrow">WINNER</span>
                <h3>{r.team_name}</h3>
                <p>{events.find((t) => t.id === r.tournament_id)?.title}</p>
              </div>
            ))}
          </div>
        </>
      )}
      <div className="panel">
        <h2>Standings</h2>
        {ranks.length ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Player / team</th>
                  <th>Tournament</th>
                  <th>Kills</th>
                  <th>Points</th>
                </tr>
              </thead>
              <tbody>
                {ranks.map((r) => (
                  <tr key={r.id}>
                    <td className={r.place === 1 ? "accent" : ""}>
                      {r.place === 1 && <Medal size={17} />} #{r.place}
                    </td>
                    <td>{r.team_name}</td>
                    <td>
                      {events.find((t) => t.id === r.tournament_id)?.title}
                    </td>
                    <td>{r.kills}</td>
                    <td>{r.points}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty">
            <Trophy size={36} />
            <h3>The leaderboard awaits</h3>
            <p>Rankings will appear as tournament results are published.</p>
          </div>
        )}
      </div>
    </section>
  );
}

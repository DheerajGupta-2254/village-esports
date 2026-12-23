import Link from "next/link";
export default function NotFound() {
  return (
    <section className="wrap section">
      <div className="empty">
        <h1>Page not found</h1>
        <p>This page or tournament is unavailable.</p>
        <Link className="button primary" href="/tournaments">
          Browse tournaments
        </Link>
      </div>
    </section>
  );
}

import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireAdminUser } from "@/lib/auth";
import { tournaments } from "@/lib/data";
import { TournamentForm } from "@/components/admin-forms";
export const dynamic = "force-dynamic";
export default async function Edit({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireAdminUser();
  const { id } = await params;
  const t =
    id === "new"
      ? undefined
      : (await tournaments(true)).find((t) => t.id === id);
  if (id !== "new" && !t) notFound();
  return (
    <section className="wrap section page-section">
      <Link className="text-link back" href="/admin">
        <ArrowLeft size={16} /> Back to admin
      </Link>
      <div className="panel editor">
        <h1 className="page-title">
          {t ? "Edit tournament" : "Create tournament"}
        </h1>
        <p>Set the mode, schedule, slot limit and community prize.</p>
        <TournamentForm tournament={t} />
      </div>
    </section>
  );
}

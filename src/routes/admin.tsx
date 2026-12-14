import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useCases, type CaseOverride } from "@/lib/progress";
import type { GameCase } from "@/data/cases";
import { Shell } from "@/components/Shell";
import { Button } from '@/components/ui/button';

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Case Admin Dashboard | Bhoot Chor: Ghost Hunt AR" },
      { name: "description", content: "Manage cases: titles, story summaries, difficulty, rewards and publish status." },
      { property: "og:title", content: "Case Admin Dashboard | Bhoot Chor: Ghost Hunt AR" },
      { property: "og:description", content: "Edit and publish ghost cases." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Admin,
});

function Admin() {
  const { cases: allCases, saveOverride, isAdmin, adminLoading, user, busy } = useCases();
  const cases = allCases.filter(c => !c.campaign);
  const [editing, setEditing] = useState<string | null>(null);

  if (adminLoading) return <Shell><p role="status">Checking admin access…</p></Shell>;
  if (!isAdmin) return <Shell><h1 className="font-display text-3xl">Case Admin</h1><p className="mt-4 text-sm">{user ? 'Admin access has not been assigned to this account.' : 'Sign in with an approved admin account.'}</p><Button asChild variant="outline" className="mt-4"><Link to="/auth">Account</Link></Button></Shell>;

  return (
    <Shell>
      <h1 className="font-display text-3xl">Case Admin</h1>
      <p className="mt-1 text-xs text-muted-foreground">
        Case management · Online
      </p>

      <div className="mt-5 grid grid-cols-3 gap-2 text-center">
        <Stat label="Cases" value={cases.length} />
        <Stat label="Published" value={cases.filter((c) => c.status === "published").length} />
        <Stat label="Clues" value={cases.reduce((n, c) => n + c.clues.length, 0)} />
      </div>

      <div className="mt-6 space-y-3">
        {cases.map((c) =>
          editing === c.id ? (
            <Editor key={c.id} c={c} busy={busy} onCancel={() => setEditing(null)} onSave={async (o) => { if (await saveOverride(c.id, o)) setEditing(null); }} />
          ) : (
            <div key={c.id} className="rounded-lg border border-border bg-card p-4">
              <div className="flex justify-between text-xs">
                <span className="text-ghost">{c.id} · #{c.order}</span>
                <span className={c.status === "published" ? "text-ghost" : "text-primary"}>{c.status}</span>
              </div>
              <p className="font-display mt-1 text-lg">{c.title}</p>
              <p className="text-xs text-muted-foreground">{c.difficulty} · {c.rewardXp} XP · {c.clues.length} clues · {c.ghost.name}</p>
              <div className="mt-3 flex gap-2 text-xs">
                <Button size="sm" variant="outline" disabled={busy} onClick={() => setEditing(c.id)} className="border-ghost text-ghost">Edit</Button>
                <Button size="sm" variant="outline" disabled={busy}
                  onClick={() => saveOverride(c.id, { status: c.status === "published" ? "draft" : "published" })}
                  className="rounded border border-border px-3 py-1"
                >
                  {c.status === "published" ? "Unpublish" : "Publish"}
                </Button>
              </div>
            </div>
          ),
        )}
      </div>
    </Shell>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-md border border-border bg-card p-3">
      <p className="font-display text-xl text-ghost">{value}</p>
      <p className="text-[10px] uppercase text-muted-foreground">{label}</p>
    </div>
  );
}

function Editor({ c, onSave, onCancel, busy }: { c: GameCase; onSave: (o: CaseOverride) => void; onCancel: () => void; busy: boolean }) {
  const [f, setF] = useState({ title: c.title, summary: c.summary, difficulty: c.difficulty, rewardXp: c.rewardXp, order: c.order });
  const input = "w-full rounded border border-input bg-background px-3 py-2 text-sm";
  return (
    <div className="space-y-3 rounded-lg border border-ghost bg-card p-4">
      <label className="block text-xs text-muted-foreground">Title<input className={input} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></label>
      <label className="block text-xs text-muted-foreground">Story summary<textarea rows={4} className={input} value={f.summary} onChange={(e) => setF({ ...f, summary: e.target.value })} /></label>
      <div className="grid grid-cols-3 gap-2">
        <label className="block text-xs text-muted-foreground">Difficulty<input className={input} value={f.difficulty} onChange={(e) => setF({ ...f, difficulty: e.target.value })} /></label>
        <label className="block text-xs text-muted-foreground">XP<input type="number" min={0} max={1000} className={input} value={f.rewardXp} onChange={(e) => setF({ ...f, rewardXp: Math.min(1000, Math.max(0, +e.target.value)) })} /></label>
        <label className="block text-xs text-muted-foreground">Order<input type="number" min={1} max={3} className={input} value={f.order} onChange={(e) => setF({ ...f, order: +e.target.value })} /></label>
      </div>
      <div className="flex gap-2 text-sm">
        <Button disabled={busy} onClick={() => onSave(f)}>Save</Button>
        <Button disabled={busy} variant="outline" onClick={onCancel}>Cancel</Button>
      </div>
    </div>
  );
}

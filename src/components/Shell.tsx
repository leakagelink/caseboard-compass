import { Link } from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { useGame } from './GameProvider';
import { Button } from './ui/button';
import { MusicControl } from './GameAudio';
import { GhostMascot, mascotCue, mascotRest } from './GhostMascot';
import { Fingerprint, FolderSearch, UserRound, Shield, LogOut } from 'lucide-react';
import { useNavigate } from '@tanstack/react-router';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { GAME_TITLE } from '@/data/case001';

export function Shell({ children, nav = true }: { children: ReactNode; nav?: boolean }) {
  const { user, guest, setGuest, loading, busy, error, retry, isAdmin } = useGame();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const signOut = async () => {
    await queryClient.cancelQueries();
    queryClient.removeQueries({ queryKey: ['player'] });
    setGuest(false);
    await supabase.auth.signOut();
    void navigate({ to: '/auth', replace: true });
  };
  // The mascot thinks while a save is running — presentation only.
  useEffect(() => { if (busy) mascotCue('think', 20000, true); else mascotRest('think'); }, [busy]);
  return (
    <div className="game-shell min-h-screen">
      <main className={`screen-enter mx-auto w-full max-w-5xl px-4 pt-[max(1rem,env(safe-area-inset-top))] sm:px-6 sm:pt-6 ${nav ? "pb-[calc(7rem+env(safe-area-inset-bottom))]" : "pb-10"}`}>
        <div className="mb-6 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-border pb-3"><Link to="/" aria-label={GAME_TITLE} className="flex min-w-0 items-center gap-3 text-xs uppercase tracking-widest"><Fingerprint className="h-7 w-7 shrink-0 text-ghost" /><span className="min-w-0 break-words">Bhoot Chor<span className="mt-1 block text-[9px] text-muted-foreground">Ghost Hunt AR</span></span></Link><div className="flex items-center gap-2"><MusicControl />{user && <Button size="sm" variant="outline" onClick={() => void signOut()}><LogOut className="h-4 w-4" />Logout</Button>}</div></div>
        {user && <p className="-mt-4 mb-4 truncate text-[11px] text-muted-foreground">Logged in: {(user.user_metadata?.['phone'] as string | undefined) ?? user.email}</p>}
        {loading && <p role="status" className="mb-4 text-xs text-ghost">Loading your detective file…</p>}
        {!loading && !user && <div className="mb-5 flex items-center justify-between border-b border-border pb-3"><span className="text-xs text-muted-foreground">{guest ? 'Guest · sirf Case 001, progress save nahi hoga' : 'Visitor'}</span><Button asChild size="sm" variant="outline"><Link to="/auth">Mobile se login</Link></Button></div>}
        {busy && <p role="status" className="mb-3 text-xs text-ghost">Saving…</p>}
        {error && <div role="alert" className="mb-4 border border-primary p-3 text-sm"><p>{error}</p><Button variant="link" onClick={retry}>Retry</Button></div>}
        {children}
      </main>
      {nav && <GhostMascot />}
      {nav && (
        <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 backdrop-blur">
          <div className="mx-auto grid max-w-md grid-cols-3 text-center text-xs">
            {[
              { to: "/", label: "Cases" },
              { to: "/profile", label: "Profile" },
              { to: isAdmin ? "/admin" : "/auth", label: isAdmin ? "Admin" : "Account" },
            ].map((l) => (
              <Link
                key={l.to}
                to={l.to}
                activeOptions={{ exact: l.to === "/" }}
                className="flex flex-col items-center gap-1 py-3 uppercase tracking-widest text-muted-foreground transition-colors hover:text-ghost"
                activeProps={{ className: "text-ghost" }}
              >
                {l.label === 'Cases' ? <FolderSearch className="h-4 w-4" /> : l.label === 'Profile' ? <UserRound className="h-4 w-4" /> : <Shield className="h-4 w-4" />}{l.label}
              </Link>
            ))}
          </div>
        </nav>
      )}
    </div>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-6">
      <h2 className="mb-3 text-xs uppercase tracking-[0.25em] text-muted-foreground">{title}</h2>
      {children}
    </section>
  );
}

export function Bar({ value, max, tone }: { value: number; max: number; tone: "ghost" | "primary" }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded bg-muted">
      <div
        className={`h-full transition-all ${tone === "ghost" ? "bg-ghost" : "bg-primary"}`}
        style={{ width: `${Math.max(0, (value / max) * 100)}%` }}
      />
    </div>
  );
}

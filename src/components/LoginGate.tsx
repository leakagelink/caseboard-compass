import { Link, useRouterState } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import { useGame } from './GameProvider';
import { Button } from './ui/button';
import { GAME_TITLE } from '@/data/case001';
import { LegalLinks } from './LegalPage';

// Every game screen requires an account; only the sign-in page is open to visitors.
export function LoginGate({ children }: { children: ReactNode }) {
  const { user, guest, setGuest, authLoading } = useGame();
  const path = useRouterState({ select: s => s.location.pathname });
  if (['/auth', '/privacy', '/terms', '/delete-account'].includes(path) || path.startsWith('/api')) return <>{children}</>;
  if (authLoading) return <div className="game-shell flex min-h-screen items-center justify-center"><p role="status" className="text-sm text-ghost">Loading…</p></div>;
  if (user || guest) return <>{children}</>;
  return <div className="game-shell flex min-h-screen items-center justify-center px-6">
    <div className="w-full max-w-sm text-center">
      <p className="text-xs uppercase tracking-widest text-ghost">{GAME_TITLE}</p>
      <h1 className="font-display mt-4 text-3xl">Khelne ke liye login karein</h1>
      <p className="mt-3 text-sm text-muted-foreground">Mobile number se login karein — aapki progress save rahegi. Ya guest bankar Case 001 aazmaiye.</p>
      <Button asChild className="mt-6 h-12 w-full"><Link to="/auth">Mobile se Login / Sign Up</Link></Button>
      <Button variant="outline" className="mt-3 h-12 w-full" onClick={() => setGuest(true)}>Guest ke roop mein khelein</Button>
      <p className="mt-5 text-[11px] text-muted-foreground">Kaalpanik kahaniyan · 13+ · Daraavne drishya aur achanak effects</p>
      <LegalLinks className="mt-3" />
    </div>
  </div>;
}

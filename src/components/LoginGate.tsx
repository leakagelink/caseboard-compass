import { Link, useRouterState } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import { useGame } from './GameProvider';
import { Button } from './ui/button';
import { GAME_TITLE } from '@/data/case001';

// Every game screen requires an account; only the sign-in page is open to visitors.
export function LoginGate({ children }: { children: ReactNode }) {
  const { user, authLoading } = useGame();
  const path = useRouterState({ select: s => s.location.pathname });
  if (path === '/auth' || path.startsWith('/api')) return <>{children}</>;
  if (authLoading) return <div className="game-shell flex min-h-screen items-center justify-center"><p role="status" className="text-sm text-ghost">Loading…</p></div>;
  if (user) return <>{children}</>;
  return <div className="game-shell flex min-h-screen items-center justify-center px-6">
    <div className="w-full max-w-sm text-center">
      <p className="text-xs uppercase tracking-widest text-ghost">{GAME_TITLE}</p>
      <h1 className="font-display mt-4 text-3xl">Khelne ke liye login karein</h1>
      <p className="mt-3 text-sm text-muted-foreground">Mobile number, email ya Google se account banaiye — aapki progress save rahegi.</p>
      <Button asChild className="mt-6 h-12 w-full"><Link to="/auth">Login / Sign Up</Link></Button>
    </div>
  </div>;
}

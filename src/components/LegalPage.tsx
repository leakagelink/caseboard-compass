import { Link } from '@tanstack/react-router';
import type { ReactNode } from 'react';
import { GAME_TITLE } from '@/data/case001';
import { LEGAL } from '@/data/legal';

export function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  return <div className="game-shell min-h-screen">
    <main className="mx-auto w-full max-w-2xl px-4 pb-16 pt-[max(1.5rem,env(safe-area-inset-top))] sm:px-6">
      <Link to="/" className="text-xs uppercase tracking-widest text-ghost">← {GAME_TITLE}</Link>
      <h1 className="font-display mt-4 text-3xl">{title}</h1>
      <p className="mt-2 text-xs text-muted-foreground">Last updated: {LEGAL.updated}</p>
      <div className="mt-6 space-y-6 text-sm leading-relaxed text-foreground/90">{children}</div>
      <LegalLinks className="mt-10 border-t border-border pt-4" />
    </main>
  </div>;
}

export function LegalBlock({ title, children }: { title: string; children: ReactNode }) {
  return <section><h2 className="font-display text-lg text-ghost">{title}</h2><div className="mt-2 space-y-2 [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5 [&_a]:underline">{children}</div></section>;
}

export function LegalLinks({ className = '' }: { className?: string }) {
  return <nav aria-label="Legal" className={`flex flex-wrap justify-center gap-x-4 gap-y-2 text-[11px] text-muted-foreground ${className}`}>
    <Link to="/privacy" className="underline">Privacy Policy</Link>
    <Link to="/terms" className="underline">Terms</Link>
    <Link to="/delete-account" className="underline">Delete account</Link>
    <a href={`mailto:${LEGAL.email}`} className="underline">Contact support</a>
  </nav>;
}

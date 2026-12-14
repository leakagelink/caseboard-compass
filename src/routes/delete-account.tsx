import { createFileRoute, Link } from '@tanstack/react-router';
import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useServerFn } from '@tanstack/react-start';
import { LegalBlock, LegalPage } from '@/components/LegalPage';
import { Button } from '@/components/ui/button';
import { useGame } from '@/components/GameProvider';
import { GAME_TITLE } from '@/data/case001';
import { LEGAL } from '@/data/legal';
import { supabase } from '@/integrations/supabase/client';
import { deleteMyAccount } from '@/lib/account.functions';

export const Route = createFileRoute('/delete-account')({
  head: () => ({ meta: [
    { title: `Delete your account | ${GAME_TITLE}` },
    { name: 'description', content: `How to delete your ${GAME_TITLE} account and all data stored for it.` },
    { property: 'og:title', content: `Delete your account | ${GAME_TITLE}` },
    { property: 'og:description', content: 'Delete your account and all data stored for it.' },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary' },
  ] }),
  component: DeleteAccount,
});

function DeleteAccount() {
  const { user, authLoading } = useGame();
  const queryClient = useQueryClient();
  const remove = useServerFn(deleteMyAccount);
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = async () => {
    setPending(true); setError(null);
    try {
      const r = await remove();
      if (!r.ok) { setError('Account delete nahi ho paaya. Dobara try karein ya humein email karein.'); return; }
      setDone(true);
      queryClient.removeQueries({ queryKey: ['player'] });
      try { localStorage.removeItem('casezero-difficulty'); localStorage.removeItem('casezero-camera-prefs'); } catch { /* nothing stored */ }
      await supabase.auth.signOut({ scope: 'local' });
    } catch { setError('Account delete nahi ho paaya. Dobara try karein ya humein email karein.'); }
    finally { setPending(false); }
  };
  return <LegalPage title="Delete your account">
    <LegalBlock title="What gets deleted">
      <p>Deleting your {GAME_TITLE} account permanently removes:</p>
      <ul>
        <li>your account and the mobile number linked to it</li>
        <li>all game progress: solved cases, XP, achievements and hunt results</li>
        <li>your saved approximate area and its local cases</li>
        <li>the sign-in safety records kept for your number</li>
      </ul>
      <p>Nothing is kept afterwards and this cannot be undone. Anonymous visit statistics cannot be linked to you and expire on their own (see the <Link to="/privacy">Privacy Policy</Link>).</p>
    </LegalBlock>
    <LegalBlock title="Delete it now">
      {done ? <p role="status" className="text-ghost">Aapka account aur saara data delete ho gaya hai.</p>
        : authLoading ? <p role="status">Loading…</p>
        : user ? <div className="space-y-3">
            <p>Signed in as {(user.user_metadata?.['phone'] as string | undefined) ?? user.email}.</p>
            {!confirming ? <Button variant="outline" onClick={() => setConfirming(true)}>Delete my account</Button> : <>
              <p className="text-primary">Pakka? Aapki saari progress hamesha ke liye chali jaayegi.</p>
              <div className="flex flex-wrap gap-2">
                <Button disabled={pending} onClick={() => void run()}>{pending ? 'Deleting…' : 'Yes, delete everything'}</Button>
                <Button variant="outline" disabled={pending} onClick={() => setConfirming(false)}>Cancel</Button>
              </div>
            </>}
            {error && <p role="alert" className="text-primary">{error}</p>}
          </div>
        : <div className="space-y-3">
            <p>Sign in with your mobile number first, then come back to this page to delete the account.</p>
            <Button asChild><Link to="/auth">Mobile se login</Link></Button>
          </div>}
    </LegalBlock>
    <LegalBlock title="Cannot sign in?">
      <p>Email <a href={`mailto:${LEGAL.email}?subject=Delete%20my%20Bhoot%20Chor%20account`}>{LEGAL.email}</a> from any address, tell us the mobile number of the account, and we will delete it within 30 days after confirming the number is yours.</p>
    </LegalBlock>
  </LegalPage>;
}

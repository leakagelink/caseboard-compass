import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { GAME_TITLE } from '@/data/case001';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Shell } from '@/components/Shell';
import { mascotCue } from '@/components/GhostMascot';
import { useGame } from '@/components/GameProvider';
import { useServerFn } from '@tanstack/react-start';
import { sendPhoneCode, verifyPhoneCode } from '@/lib/phone-auth.functions';

export const Route = createFileRoute('/auth')({ head: () => ({ meta: [ { title: 'Detective Sign In | Bhoot Chor: Ghost Hunt AR' }, { name: 'description', content: 'Sign in to keep your ghost cases, detective XP and achievements online.' }, { property: 'og:title', content: 'Detective Sign In | Bhoot Chor: Ghost Hunt AR' }, { property: 'og:description', content: 'Return to your investigation from any device.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' } ] }), component: Auth });
function Auth() {
  const { user, setGuest } = useGame();
  const navigate = useNavigate();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mobile, setMobile] = useState('');
  const [otp, setOtp] = useState('');
  const [codeSent, setCodeSent] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const sendCode = useServerFn(sendPhoneCode);
  const checkCode = useServerFn(verifyPhoneCode);
  const submitPhone = async () => {
    setPending(true); setError(null); setNote(null);
    try {
      if (!codeSent) {
        const r = await sendCode({ data: { mobile } });
        if (!r.ok) { setError(r.message); return; }
        setCodeSent(true); setNote(r.message);
      } else {
        const r = await checkCode({ data: { mobile, otp } });
        if (!r.ok) { setError(r.message); return; }
        const s = await supabase.auth.verifyOtp({ token_hash: r.tokenHash, type: 'magiclink' });
        if (s.error) throw s.error;
        mascotCue('wave', 6000);
        void navigate({ to: '/' });
      }
    } catch { setError('Login nahi ho paaya. Dobara try karein.'); }
    finally { setPending(false); }
  };
  return <Shell><p className="text-xs uppercase text-ghost">{GAME_TITLE}</p><h1 className="font-display mt-4 text-3xl">Detective Sign In</h1>{user ? <div className="mt-6 space-y-4"><p className="text-sm text-ghost">Signed in. Your investigation is ready.</p><Button asChild className="w-full"><Link to="/">Return to Case Map</Link></Button></div> : <div className="mt-8 space-y-3">
    <form className="space-y-3" onSubmit={e => { e.preventDefault(); void submitPhone(); }}>
      <Input type="tel" inputMode="tel" required autoComplete="tel" placeholder="Mobile number (+91)" value={mobile} disabled={codeSent} onChange={e => setMobile(e.target.value)} aria-label="Mobile number" />
      {codeSent && <Input inputMode="numeric" required autoComplete="one-time-code" maxLength={8} placeholder="SMS code" value={otp} onChange={e => setOtp(e.target.value.replace(/\D/g, ''))} aria-label="SMS code" />}
      <Button type="submit" disabled={pending} className="w-full">{pending ? 'Please wait…' : codeSent ? 'Verify & sign in' : 'Send code to mobile'}</Button>
      {codeSent && <button type="button" className="w-full text-xs text-muted-foreground underline" onClick={() => { setCodeSent(false); setOtp(''); setNote(null); }}>Number badlein / code dobara bhejein</button>}
      {note && <p className="text-sm text-ghost">{note}</p>}
    </form>
    <p className="text-center text-xs text-muted-foreground">ya</p>
    <Button type="button" variant="outline" disabled={pending} className="w-full" onClick={() => { setGuest(true); void navigate({ to: '/' }); }}>Guest ke roop mein khelein</Button>
    <p className="text-center text-[11px] text-muted-foreground">Guest: sirf Case 001, progress save nahi hoga.</p>
    <p className="pt-2 text-center text-[11px] text-muted-foreground">Aage badhkar aap hamare <Link to="/terms" className="underline">Terms</Link> aur <Link to="/privacy" className="underline">Privacy Policy</Link> se sehmat hain. Game 13+ ke liye hai.</p>
    {error && <p role="alert" className="text-sm text-primary">{error}</p>}
  </div>}</Shell>;
}

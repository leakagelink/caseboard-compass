import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { GAME_TITLE } from '@/data/case001';
import { lovable } from '@/integrations/lovable';
import { supabase } from '@/integrations/supabase/client';
import '@lovable.dev/cloud-auth-js/styles.css';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Shell } from '@/components/Shell';
import { mascotCue } from '@/components/GhostMascot';
import { useGame } from '@/components/GameProvider';
import { useServerFn } from '@tanstack/react-start';
import { sendPhoneCode, verifyPhoneCode } from '@/lib/phone-auth.functions';

export const Route = createFileRoute('/auth')({ head: () => ({ meta: [ { title: 'Detective Sign In | Bhoot Chor: Ghost Hunt AR' }, { name: 'description', content: 'Sign in to keep your ghost cases, detective XP and achievements online.' }, { property: 'og:title', content: 'Detective Sign In | Bhoot Chor: Ghost Hunt AR' }, { property: 'og:description', content: 'Return to your investigation from any device.' }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' } ] }), component: Auth });
function Auth() {
  const { user } = useGame();
  const navigate = useNavigate();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<'signin' | 'signup'>('signup');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const signIn = async (provider: 'google' | 'lovable') => {
    setPending(true); setError(null);
    try { const r = await lovable.auth.signInWithOAuth(provider, { redirect_uri: `${window.location.origin}/auth` }); if (r.error) setError('Sign-in could not finish. Please try again.'); }
    catch { setError('Sign-in could not finish. Please try again.'); }
    finally { setPending(false); }
  };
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
  const submitEmail = async () => {
    setPending(true); setError(null);
    try {
      if (mode === 'signup') {
        const r = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin } });
        if (r.error) throw r.error;
        if (!r.data.session) { setError('Account bana, par session nahi mila — ab Sign In se login karein.'); setMode('signin'); return; }
      } else {
        const r = await supabase.auth.signInWithPassword({ email, password });
        if (r.error) throw r.error;
      }
      mascotCue('wave', 6000);
      void navigate({ to: '/' });
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not finish. Please try again.'); }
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
    <p className="text-center text-xs text-muted-foreground">ya email se</p>
    <div className="flex gap-2" role="tablist"><Button variant={mode === 'signup' ? 'default' : 'outline'} className="flex-1" onClick={() => setMode('signup')}>Sign Up</Button><Button variant={mode === 'signin' ? 'default' : 'outline'} className="flex-1" onClick={() => setMode('signin')}>Sign In</Button></div>
    <form className="space-y-3" onSubmit={e => { e.preventDefault(); void submitEmail(); }}>
      <Input type="email" required autoComplete="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)} aria-label="Email" />
      <Input type="password" required minLength={6} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} placeholder="Password (min 6 characters)" value={password} onChange={e => setPassword(e.target.value)} aria-label="Password" />
      <Button type="submit" disabled={pending} className="w-full">{pending ? 'Please wait…' : mode === 'signup' ? 'Create account — no email verification needed' : 'Sign in with email'}</Button>
    </form>
    <Button hidden variant="outline" disabled={pending} className="w-full" onClick={() => void signIn('google')}>Continue with Google</Button>
    <Button hidden disabled={pending} variant="outline" className="lovable-auth-button w-full" onClick={() => void signIn('lovable')}>Continue with Lovable</Button>
    {error && <p role="alert" className="text-sm text-primary">{error}</p>}
  </div>}</Shell>;
}

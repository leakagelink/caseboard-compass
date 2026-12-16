import { useState } from 'react';
import { ArrowUpRight, MapPin, LoaderCircle, ShieldCheck } from 'lucide-react';
import { Link } from '@tanstack/react-router';
import { useGame } from '@/components/GameProvider';
import { Button } from '@/components/ui/button';
import { locationArea } from '@/lib/location-cases';

export function LocationStart({ invitation = false, onLocated, onSkip }: { invitation?: boolean; onLocated?: () => void; onSkip?: () => void }) {
  const { user, guest, busy, authLoading, selectLocation } = useGame();
  const [finding, setFinding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [signInNeeded, setSignInNeeded] = useState(false);
  function locate() {
    if (!user) { setSignInNeeded(true); return; }
    if (!navigator.geolocation) { setError('Location is unavailable on this device. Existing cases remain available.'); return; }
    setFinding(true); setError(null);
    navigator.geolocation.getCurrentPosition(position => {
      if (position.coords.accuracy > 5000) { setError('Location saaf nahi mili. Phone ki Location / GPS on karein (High accuracy), phir dobara Yes dabayein.'); setFinding(false); return; }
      void selectLocation(locationArea(position.coords.latitude, position.coords.longitude)).then(saved => {
        if (saved) onLocated?.();
        else setError('Your area could not be saved. Please retry.');
      }).catch(() => setError('Your area could not be saved. Please retry.')).finally(() => setFinding(false));
    }, e => { setFinding(false); setError(e.code === 1 ? 'Location permission denied. Allow location and retry, or play an existing case.' : 'Could not locate you. Retry from a safe place.'); }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 });
  }
  // Guests never see the location invitation: it needs an account, so they go straight into the game.
  if (invitation && guest) return <div className="intro-choices">
    <Button className="intro-yes h-14 w-full" onClick={onSkip}>Guest — Case 001 khelein<ArrowUpRight /></Button>
    <p className="mt-3 text-center text-[11px] text-muted-foreground">Guest mode: sirf Case 001, progress save nahi hoga. Apne area ke cases ke liye baad mein mobile se login karein.</p>
  </div>;
  if (invitation) return <div className="intro-choices">
    {signInNeeded && !user ? <>
      <p role="status" className="mb-3 text-sm text-ghost">Detective, sign in to save your location cases.</p>
      <Button asChild className="intro-yes h-14 w-full"><Link to="/auth"><ShieldCheck />Sign in & enter<ArrowUpRight /></Link></Button>
    </> : <Button className="intro-yes h-14 w-full" disabled={busy || finding || authLoading} onClick={locate}>{finding ? <LoaderCircle className="animate-spin" /> : <MapPin />}{finding ? 'Finding your case…' : 'YES — Hunt near me'}<ArrowUpRight /></Button>}
    <Button variant="ghost" className="mt-2 h-11 w-full text-muted-foreground" disabled={finding || busy} onClick={onSkip}>NO — Explore case files</Button>
    {error && <p role="alert" className="mt-2 text-sm text-signal">{error}</p>}
    <p className="mt-3 flex justify-center gap-2 text-[11px] text-muted-foreground"><ShieldCheck className="h-3.5 w-3.5 shrink-0" /><span>YES dabane par phone aapki location maangega. Hum sirf lagbhag 1 km ka area save karte hain, taaki aapke aas-paas ke kaalpanik cases mil saken. Approximate area only. No movement tracking. <Link to="/privacy" className="underline">Privacy Policy</Link></span></p>
  </div>;
  return <section className="mt-6 border-y border-border py-5">
    <h2 className="font-display text-xl">Your area’s cold cases</h2>
    <p className="mt-2 text-xs text-muted-foreground">Fictional stories, not reports of real local crimes. The button asks for your location; only an approximate area (about 1 km) is saved to your account, with no movement trail.</p>
    {user ? <Button className="mt-4 w-full" disabled={busy || finding} onClick={locate}><MapPin />{finding ? 'Finding your area…' : 'Find cases at my location'}</Button> : <Button asChild className="mt-4 w-full"><Link to="/auth">Mobile se login karke apne area ke cases kholein</Link></Button>}
    {error && <p role="alert" className="mt-3 text-sm text-primary">{error}</p>}
  </section>;
}
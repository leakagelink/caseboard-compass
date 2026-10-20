import { useEffect, useRef, useState } from 'react';

/**
 * Presentation-only animated backdrop for the Case Map mission card.
 * Plays the uploaded story clips one after another (10s each) and loops the
 * sequence, so the card shows a ~30s cinematic story behind the buttons.
 * Falls back to the static scene image when clips are missing or the player
 * prefers reduced motion. Never touches game state or progress.
 */
export function CaseSceneVideo({ clips, poster, alt }: { clips: string[]; poster: string; alt: string }) {
  const [index, setIndex] = useState(0);
  const [failed, setFailed] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const reduceMotion = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    const video = videoRef.current;
    if (!video || failed || reduceMotion || clips.length === 0) return;
    video.play().catch(() => setFailed(true));
  }, [index, failed, reduceMotion, clips.length]);

  if (failed || reduceMotion || clips.length === 0) {
    return <img src={poster} alt={alt} width={1536} height={1024} className="scene-image absolute inset-0 h-full w-full" />;
  }

  return (
    <video
      ref={videoRef}
      key={index}
      className="scene-image scene-video absolute inset-0 h-full w-full"
      src={clips[index % clips.length]}
      poster={poster}
      autoPlay
      muted
      playsInline
      preload="auto"
      aria-label={alt}
      onEnded={() => setIndex((i) => (i + 1) % clips.length)}
      onError={() => setFailed(true)}
    />
  );
}

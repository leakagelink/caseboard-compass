<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Use GameProvider for shared account, case-settings and player-progress state; it keeps all game screens consistent without device-only saves.
- Keep gameplay rules in the pure game engine and perform mutations through authenticated server functions with revision checks; clients cannot grant rewards or bypass case progression.
- Store admin privileges only in user_roles and check them on every edit; no signup or client storage may confer admin access.
- Keep case stories bundled and store editable metadata in case_settings; this preserves the Phase 1 case catalogue while sharing admin changes.
- Store server-assigned location campaign snapshots in private game saves and scope unlocks per campaign; revisits preserve stories without tying local cases to demo progression.
- Keep native AR integration specifications separate from web camera overlays; the web project cannot supply ARCore/ARKit spatial tracking or native builds.
- Expose camera preview independently of encounter eligibility; preview must not mutate progress and combat must retain authenticated deduction and unlock checks.
- Share server-only game persistence between web RPCs and versioned native HTTP handlers; this prevents divergent rewards and progression rules.
- Native HTTP handlers verify user tokens independently and return stage-allowlisted data; the public URL prefix is not an authorization boundary.
- Persist native retry receipts and rate counters atomically with revision-checked saves; replay never executes an action twice and returns current progress plus the original applied revision.
- Select authored location plots deterministically with collision-free geographic IDs; preserve already assigned snapshots so catalogue changes cannot rewrite ongoing cases.
- Keep background audio in GameAudioProvider with gesture-started local synthesis and ducking during built-in narration; playback never calls a paid audio service. Combat proximity drives the tension layer only through setIntensity (0–1); it is presentation feedback and must never mutate encounter state.
- Keep cinematic scenery and motion presentation-only, with shared semantic effect tokens and reduced-motion fallbacks; visual feedback must not alter server-validated combat.
- Keep uploaded ghost clips in a presentation-only GhostAnimation layer using asset pointers and screen blending; playback, clip transitions, mute and reduced-motion fallback must never mutate combat or pretend to provide spatial tracking.
- Keep the session-scoped opening on the case-map route and reuse LocationStart for explicit location consent; skipping must never request coordinates or change saved progress.
- Keep the cute mascot (GhostMascot) presentation-only on nav screens: it reacts to taps via a capture listener but never blocks or delays navigation or game actions.
- Ghost search and difficulty modes (src/lib/ghost-search.ts) are presentation-only gates on striking; they never change server-validated damage or rewards.
- Select bundled animated 3D ghosts by case ID in Ghost3D and normalize their framing; model swaps are presentation-only and cannot change boss rules, rewards or progression.
- Torch and charm power-ups are presentation-only search aids; the Energy pack heals only through the server-validated energy action (once per encounter, capped health).
- Hunt suspense rules (timer, battery, heartbeat, decoys, rage) live in src/lib/hunt-suspense.ts and are presentation-only; a timeout returns to the briefing and never changes saved progress or rewards.
- Phone sign-in: server verifies Comnexa OTP, maps the number to a synthetic auth email and returns a magic-link token hash; the Comnexa key and rate limits (phone_otp_events) stay server-only.

- Use the existing GAME_TITLE export for shared visible game branding; keep case IDs and persistence keys unchanged so renaming cannot reset progress.
- Guest mode is a per-tab flag exposed by GameProvider (guest/setGuest); guests run Case 001 through the on-device engine only and never call save or case-settings endpoints.
- Legal pages (/privacy, /terms, /delete-account) are public routes exempt from LoginGate and read owner details from src/data/legal.ts; account deletion runs only through the authenticated deleteMyAccount server function, which removes the caller's own rows and auth user.

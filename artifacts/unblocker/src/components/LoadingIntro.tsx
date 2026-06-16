import { motion, AnimatePresence } from "framer-motion";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import introAudioUrl from "@assets/ssstik.io_1781644774446_1781644847395.mp3";

// Concept: "WARP" — a hyperspace jump out through the school firewall and into
// the open web. Charge → accelerate into the warp on the track's energy peak
// (~9s) → arrive at the CocoX wordmark as the music tapers.
const SCENE_DURATIONS = [3600, 5200, 3000]; // charge, warp, arrival
const AUDIO_VOLUME = 0.7;
const FADE_MS = 600;
const MONO = "'JetBrains Mono', monospace";
const DISPLAY = "'Space Grotesk', sans-serif";

function rampVolume(audio: HTMLAudioElement, to: number, ms: number, onDone?: () => void) {
  const from = audio.volume;
  const start = performance.now();
  let raf = 0;
  const step = (t: number) => {
    const p = Math.min(1, (t - start) / ms);
    // Clamp to [0,1] — float drift / overlapping ramps can otherwise push the
    // value a hair out of range, which throws on HTMLMediaElement.volume.
    audio.volume = Math.max(0, Math.min(1, from + (to - from) * p));
    if (p < 1) raf = requestAnimationFrame(step);
    else onDone?.();
  };
  raf = requestAnimationFrame(step);
  return () => cancelAnimationFrame(raf);
}

/* ---------- Hyperspace warp field (rAF-driven) ---------- */
const STREAK_COUNT = 120;
const RING_COUNT = 18;
// Target field speed per scene; the loop eases toward it (accel then decel).
const SPEED_TARGETS = [0.16, 0.95, 0.05];

function WarpField({ scene }: { scene: number }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const streakRefs = useRef<(HTMLDivElement | null)[]>([]);
  const ringRefs = useRef<(HTMLDivElement | null)[]>([]);
  const sceneRef = useRef(scene);
  sceneRef.current = scene;

  const streaks = useMemo(
    () =>
      Array.from({ length: STREAK_COUNT }, () => ({
        angle: Math.random() * Math.PI * 2,
        r: Math.random(), // staggered so the field is full on the first frame
        hot: Math.random() > 0.72, // a few white-hot streaks near the core
        len: 0.6 + Math.random() * 0.9,
        jitter: 0.7 + Math.random() * 0.6,
      })),
    [],
  );
  const rings = useMemo(
    () => Array.from({ length: RING_COUNT }, (_, i) => ({ r: i / RING_COUNT })),
    [],
  );

  useEffect(() => {
    const prefersReduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    let raf = 0;
    let last = performance.now();
    let speed = 0.12;
    let prevScene = sceneRef.current;
    const sr = streaks.map((s) => s.r);
    const ang = streaks.map((s) => s.angle);
    const rr = rings.map((r) => r.r);

    const frame = (now: number) => {
      const dt = Math.min(50, now - last);
      last = now;
      const f = dt / 16.67;
      if (sceneRef.current !== prevScene) {
        // Punch the throttle on warp entry for a kick into hyperspace.
        if (sceneRef.current === 1) speed = 1.4;
        prevScene = sceneRef.current;
      }
      const target = SPEED_TARGETS[sceneRef.current] ?? 0.16;
      speed += (target - speed) * Math.min(1, 0.05 * f);

      const wrap = wrapRef.current;
      const w = wrap?.clientWidth ?? window.innerWidth;
      const h = wrap?.clientHeight ?? window.innerHeight;
      const maxR = Math.hypot(w, h) / 2 + 120;

      for (let i = 0; i < sr.length; i++) {
        sr[i] += speed * 0.03 * f * streaks[i].jitter;
        if (sr[i] >= 1) {
          sr[i] -= 1;
          ang[i] = Math.random() * Math.PI * 2;
        }
        const p = sr[i];
        const radius = Math.pow(p, 1.7) * maxR;
        const deg = (ang[i] * 180) / Math.PI;
        const length = (0.4 + speed * 8) * streaks[i].len;
        const opacity = Math.min(1, p * 4) * Math.max(0, 1 - p * 0.9);
        const el = streakRefs.current[i];
        if (el) {
          el.style.transform = `translate(-50%,-50%) rotate(${deg}deg) translateY(${-radius}px) scaleY(${length})`;
          el.style.opacity = String(opacity);
        }
      }

      for (let i = 0; i < rr.length; i++) {
        rr[i] += speed * 0.018 * f;
        if (rr[i] >= 1) rr[i] -= 1;
        const p = rr[i];
        const scale = 0.04 + Math.pow(p, 2.2) * 5.5;
        const opacity = Math.min(1, p * 3) * Math.max(0, 1 - p) * 0.5;
        const el = ringRefs.current[i];
        if (el) {
          el.style.transform = `translate(-50%,-50%) scale(${scale})`;
          el.style.opacity = String(opacity);
        }
      }

      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [streaks, rings]);

  return (
    <div
      ref={wrapRef}
      className="absolute inset-0 overflow-hidden pointer-events-none"
      style={{ perspective: "600px" }}
    >
      {rings.map((_, i) => (
        <div
          key={`ring-${i}`}
          ref={(el) => {
            ringRefs.current[i] = el;
          }}
          className="absolute left-1/2 top-1/2 rounded-full border"
          style={{
            width: "40vmax",
            height: "40vmax",
            borderColor: "rgba(249,115,22,0.35)",
            willChange: "transform, opacity",
          }}
        />
      ))}
      {streaks.map((s, i) => (
        <div
          key={`streak-${i}`}
          ref={(el) => {
            streakRefs.current[i] = el;
          }}
          className="absolute left-1/2 top-1/2"
          style={{
            width: "2px",
            height: "40px",
            borderRadius: "2px",
            background: s.hot
              ? "linear-gradient(to top, rgba(255,255,255,0), rgba(255,255,255,0.95))"
              : "linear-gradient(to top, rgba(249,115,22,0), rgba(251,146,60,0.95))",
            willChange: "transform, opacity",
          }}
        />
      ))}
    </div>
  );
}

/* ---------- Scene 1: Charge ---------- */
function Scene1() {
  return (
    <motion.div
      className="absolute inset-0 z-10 flex flex-col items-center justify-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.15, filter: "blur(8px)" }}
      transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
    >
      <motion.div
        className="w-[120px] h-[120px] rounded-full border border-primary/40"
        style={{ boxShadow: "0 0 60px rgba(249,115,22,0.5), inset 0 0 30px rgba(249,115,22,0.3)" }}
        animate={{ scale: [0.6, 1, 0.6], opacity: [0.3, 0.85, 0.3] }}
        transition={{ duration: 0.4, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.p
        className="mt-10 text-[clamp(11px,1.4vw,15px)] uppercase tracking-[0.4em] text-white/60"
        style={{ fontFamily: MONO }}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4, duration: 0.8 }}
      >
        establishing secure tunnel
      </motion.p>
    </motion.div>
  );
}

/* ---------- Scene 2: Warp ---------- */
function Scene2() {
  return (
    <motion.div
      className="absolute inset-0 z-10 flex flex-col items-center justify-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.5, filter: "blur(24px)" }}
      transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
    >
      <motion.p
        className="text-[clamp(12px,1.6vw,18px)] uppercase tracking-[0.5em] text-white/85"
        style={{ fontFamily: MONO, textShadow: "0 0 24px rgba(249,115,22,0.9)" }}
        animate={{ opacity: [0.4, 1, 0.4] }}
        transition={{ duration: 0.4, repeat: Infinity, ease: "easeInOut" }}
      >
        bypassing filters
      </motion.p>
    </motion.div>
  );
}

/* ---------- Scene 3: Arrival ---------- */
function Scene3() {
  const [phase, setPhase] = useState(0);
  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 80),
      setTimeout(() => setPhase(2), 700),
    ];
    return () => timers.forEach((t) => clearTimeout(t));
  }, []);

  return (
    <motion.div
      className="absolute inset-0 z-10 flex flex-col items-center justify-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.2, filter: "blur(20px)" }}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
    >
      {/* Shockwave rings — dropping out of warp */}
      {[0, 0.12].map((d, i) => (
        <motion.div
          key={i}
          className="absolute rounded-full border border-primary/40"
          style={{ width: "30vmax", height: "30vmax" }}
          initial={{ scale: 0.1, opacity: 0.8 }}
          animate={{ scale: 3, opacity: 0 }}
          transition={{ duration: 1.4, ease: "easeOut", delay: d }}
        />
      ))}

      {/* Wordmark with chromatic-aberration settle + light sweep */}
      <div className="relative px-2">
        <motion.h1
          className="flex font-black tracking-tighter leading-none text-white text-[clamp(48px,12vw,180px)]"
          style={{ fontFamily: DISPLAY }}
          initial={{ scale: 0.2, opacity: 0, filter: "blur(30px)" }}
          animate={{ scale: 1, opacity: 1, filter: "blur(0px)" }}
          transition={{ type: "spring", stiffness: 120, damping: 16 }}
        >
          <span>Coco</span>
          <span className="text-primary drop-shadow-[0_0_50px_rgba(249,115,22,0.9)]">X</span>
        </motion.h1>

        <motion.h1
          aria-hidden
          className="absolute inset-0 flex px-2 font-black tracking-tighter leading-none text-cyan-400/70 mix-blend-screen text-[clamp(48px,12vw,180px)]"
          style={{ fontFamily: DISPLAY }}
          initial={{ x: -14, opacity: 0.7 }}
          animate={{ x: 0, opacity: 0 }}
          transition={{ duration: 0.7, ease: "easeOut" }}
        >
          CocoX
        </motion.h1>
        <motion.h1
          aria-hidden
          className="absolute inset-0 flex px-2 font-black tracking-tighter leading-none text-red-500/70 mix-blend-screen text-[clamp(48px,12vw,180px)]"
          style={{ fontFamily: DISPLAY }}
          initial={{ x: 14, opacity: 0.7 }}
          animate={{ x: 0, opacity: 0 }}
          transition={{ duration: 0.7, ease: "easeOut" }}
        >
          CocoX
        </motion.h1>

        <motion.div
          className="absolute inset-0 pointer-events-none mix-blend-overlay"
          style={{
            background:
              "linear-gradient(105deg, transparent 35%, rgba(255,255,255,0.85) 50%, transparent 65%)",
          }}
          initial={{ x: "-120%" }}
          animate={phase >= 1 ? { x: "120%" } : { x: "-120%" }}
          transition={{ duration: 0.9, ease: "easeInOut", delay: 0.15 }}
        />
      </div>

      <motion.div
        className="mt-6 h-[2px] bg-gradient-to-r from-transparent via-primary to-transparent"
        initial={{ width: 0, opacity: 0 }}
        animate={phase >= 1 ? { width: "min(420px, 70vw)", opacity: 1 } : { width: 0, opacity: 0 }}
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
      />

      <motion.p
        className="mt-6 text-[clamp(12px,1.8vw,20px)] uppercase tracking-[0.45em] text-white/70"
        style={{ fontFamily: MONO }}
        initial={{ opacity: 0, y: 12 }}
        animate={phase >= 2 ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
        transition={{ duration: 0.6 }}
      >
        the web, unblocked
      </motion.p>
    </motion.div>
  );
}

/* ---------- Controller ---------- */
export default function LoadingIntro({ onComplete }: { onComplete: () => void }) {
  const [currentScene, setCurrentScene] = useState(0);
  const [done, setDone] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const rampCancelRef = useRef<(() => void) | undefined>(undefined);
  const dismissedRef = useRef(false);
  // When autoplay is blocked, the first user gesture is "spent" enabling sound
  // rather than skipping the intro. This flag tells the skip handler to ignore it.
  const suppressSkipRef = useRef(false);

  const skip = useCallback(() => {
    if (suppressSkipRef.current) {
      suppressSkipRef.current = false;
      return;
    }
    setDone(true);
  }, []);

  // Respect reduced-motion + allow keyboard skip.
  useEffect(() => {
    const prefersReduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) {
      setDone(true);
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Enter" || e.key === " ") skip();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [skip]);

  // Soundtrack: autoplay if allowed, otherwise unlock on the first user gesture.
  useEffect(() => {
    const prefersReduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    const audio = new Audio(introAudioUrl);
    audio.preload = "auto";
    audio.volume = 0;
    audioRef.current = audio;

    const opts = { capture: true } as const;
    let playing = false;
    let attempting = false;
    let disposed = false;

    const removeGestureListeners = () => {
      window.removeEventListener("pointerdown", unlock, opts);
      window.removeEventListener("keydown", unlock, opts);
      window.removeEventListener("touchstart", unlock, opts);
    };

    const start = (viaGesture: boolean) => {
      if (disposed || playing || dismissedRef.current) return;
      // A real user gesture always grants playback, even if an auto-attempt is
      // still pending — so never let a pending auto-attempt swallow a gesture.
      if (attempting && !viaGesture) return;
      attempting = true;
      void audio
        .play()
        .then(() => {
          attempting = false;
          if (disposed || playing) return;
          playing = true;
          removeGestureListeners(); // one-shot
          if (dismissedRef.current) {
            audio.pause();
            return;
          }
          rampCancelRef.current?.();
          rampCancelRef.current = rampVolume(audio, AUDIO_VOLUME, FADE_MS);
        })
        .catch(() => {
          attempting = false; // autoplay blocked — wait for a gesture
          // A gesture-start that failed shouldn't poison a future skip.
          if (viaGesture) suppressSkipRef.current = false;
        });
    };

    const SKIP_KEYS = ["Escape", "Enter", " "];
    function unlock(e: Event) {
      // Any gesture can enable sound, but only suppress the skip for the same
      // interaction when it will ALSO call skip(): pointer/touch (overlay click)
      // and the skip keys. Other keys enable sound without consuming a skip.
      if (!playing) {
        const willAlsoSkip = e.type !== "keydown" || SKIP_KEYS.includes((e as KeyboardEvent).key);
        if (willAlsoSkip) suppressSkipRef.current = true;
      }
      start(true);
    }

    window.addEventListener("pointerdown", unlock, opts);
    window.addEventListener("keydown", unlock, opts);
    window.addEventListener("touchstart", unlock, opts);

    start(false);

    return () => {
      disposed = true;
      removeGestureListeners();
      rampCancelRef.current?.();
      rampCancelRef.current = undefined;
      audio.pause();
      audio.src = "";
      audioRef.current = null;
    };
  }, []);

  // Fade the soundtrack out when the intro is dismissed.
  useEffect(() => {
    if (!done) return;
    dismissedRef.current = true;
    const audio = audioRef.current;
    if (!audio) return;
    rampCancelRef.current?.();
    rampCancelRef.current = rampVolume(audio, 0, FADE_MS, () => audio.pause());
    return () => rampCancelRef.current?.();
  }, [done]);

  useEffect(() => {
    if (done) return;
    let cancelled = false;
    const timers: ReturnType<typeof setTimeout>[] = [];
    let acc = 0;
    SCENE_DURATIONS.forEach((d, i) => {
      acc += d;
      const at = acc;
      if (i < SCENE_DURATIONS.length - 1) {
        timers.push(setTimeout(() => !cancelled && setCurrentScene(i + 1), at));
      } else {
        timers.push(setTimeout(() => !cancelled && setDone(true), at));
      }
    });
    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
    };
  }, [done]);

  return (
    <AnimatePresence onExitComplete={onComplete}>
      {!done && (
        <motion.div
          className="fixed inset-0 z-[100] overflow-hidden bg-black cursor-pointer select-none"
          style={{ fontFamily: DISPLAY }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6, ease: "easeInOut" }}
          onClick={skip}
          role="button"
          tabIndex={0}
          aria-label="Skip CocoX intro"
        >
          {/* Warp stage — shakes & punches during the hyperspace run */}
          <motion.div
            className="absolute inset-0"
            animate={
              currentScene === 1
                ? { x: [0, -5, 4, -3, 3, 0], y: [0, 4, -3, 3, -4, 0], scale: [1, 1.05, 1.02, 1.05, 1] }
                : { x: 0, y: 0, scale: 1 }
            }
            transition={
              currentScene === 1
                ? { duration: 0.4, repeat: Infinity, ease: "linear" }
                : { duration: 0.4, ease: "easeOut" }
            }
          >
            {/* Hyperspace warp field */}
            <WarpField scene={currentScene} />

            {/* Vanishing-point core glow — beat-synced (~150 BPM, 0.4s per beat) */}
            <motion.div
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full blur-[100px] pointer-events-none mix-blend-screen"
              style={{
                width: "50vmax",
                height: "50vmax",
                background: "radial-gradient(circle, rgba(249,115,22,0.5), transparent 65%)",
              }}
              animate={{ scale: [1, 1.12, 1], opacity: [0.32, 0.6, 0.32] }}
              transition={{ duration: 0.4, repeat: Infinity, ease: "easeInOut" }}
            />
          </motion.div>

          {/* Film grain */}
          <div
            className="absolute inset-0 z-50 pointer-events-none mix-blend-overlay opacity-[0.12]"
            style={{
              backgroundImage:
                'url("data:image/svg+xml,%3Csvg viewBox=%220 0 200 200%22 xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cfilter id=%22noiseFilter%22%3E%3CfeTurbulence type=%22fractalNoise%22 baseFrequency=%220.65%22 numOctaves=%223%22 stitchTiles=%22stitch%22/%3E%3C/filter%3E%3Crect width=%22100%25%22 height=%22100%25%22 filter=%22url(%23noiseFilter)%22/%3E%3C/svg%3E")',
            }}
          />

          {/* Vignette for focus */}
          <div
            className="absolute inset-0 z-[51] pointer-events-none"
            style={{
              background:
                "radial-gradient(ellipse at center, transparent 40%, rgba(0,0,0,0.7) 100%)",
            }}
          />

          {/* Scene-cut flash — a big warp burst on arrival (scene 2) */}
          <motion.div
            key={`flash-${currentScene}`}
            className="absolute inset-0 z-[52] pointer-events-none bg-white"
            initial={{ opacity: 0 }}
            animate={{ opacity: currentScene === 2 ? [0, 0.95, 0] : [0, 0.2, 0] }}
            transition={{ duration: currentScene === 2 ? 0.7 : 0.25, ease: "easeOut" }}
          />

          <AnimatePresence mode="popLayout">
            {currentScene === 0 && <Scene1 key="charge" />}
            {currentScene === 1 && <Scene2 key="warp" />}
            {currentScene === 2 && <Scene3 key="arrival" />}
          </AnimatePresence>

          {/* Skip hint */}
          <motion.div
            className="absolute bottom-6 right-8 z-[60] text-[11px] uppercase tracking-[0.25em] text-white/40"
            style={{ fontFamily: MONO }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.2, duration: 0.6 }}
          >
            click or press esc to skip
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

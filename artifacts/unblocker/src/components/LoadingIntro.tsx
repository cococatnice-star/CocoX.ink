import { motion, AnimatePresence } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import introAudioUrl from "@assets/ssstik.io_1781644774446_1781644847395.mp3";

// Retimed so the "ACCESS GRANTED" reveal lands on the track's energy peak (~9s).
const SCENE_DURATIONS = [3600, 5200, 3000]; // init, loading, ready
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

/* ---------- Scene 1: Terminal boot ---------- */
function ScrambleText({
  text,
  delay = 0,
  isActive = true,
}: {
  text: string;
  delay?: number;
  isActive?: boolean;
}) {
  const [display, setDisplay] = useState(() => text.replace(/./g, "_"));

  useEffect(() => {
    if (!isActive) return;
    const chars = "!<>-_\\/[]{}—=+*^?#_";
    let iterations = 0;
    let interval: ReturnType<typeof setInterval> | undefined;

    const startTimeout = setTimeout(() => {
      interval = setInterval(() => {
        setDisplay((prev) => {
          const arr = prev.split("");
          for (let i = 0; i < text.length; i++) {
            arr[i] = i < iterations ? text[i] : chars[Math.floor(Math.random() * chars.length)];
          }
          return arr.join("");
        });
        if (iterations >= text.length) {
          if (interval) clearInterval(interval);
          setDisplay(text);
        }
        iterations += 1 / 3;
      }, 30);
    }, delay);

    return () => {
      clearTimeout(startTimeout);
      if (interval) clearInterval(interval);
    };
  }, [text, delay, isActive]);

  return <span>{display}</span>;
}

function Scene1() {
  const [phase, setPhase] = useState(0);
  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 200),
      setTimeout(() => setPhase(2), 800),
      setTimeout(() => setPhase(3), 1400),
      setTimeout(() => setPhase(4), 2000),
    ];
    return () => timers.forEach((t) => clearTimeout(t));
  }, []);

  const terminalLines = [
    "[SYSTEM] Establishing secure connection...",
    "[PROXY] Bypassing standard filters...",
    "[CORE] Initializing CocoX environment...",
    "[STATUS] Handshake complete. Booting...",
  ];

  return (
    <motion.div
      className="absolute inset-0 flex items-center justify-center flex-col z-10"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.5, filter: "blur(12px)" }}
      transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
    >
      <motion.div
        className="absolute w-[80vw] h-[80vh] border border-white/5 bg-black/40 backdrop-blur-sm rounded-lg overflow-hidden"
        initial={{ scale: 0.9, opacity: 0, rotateX: 20 }}
        animate={{ scale: 1, opacity: 1, rotateX: 0 }}
        transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
        style={{ perspective: 1000 }}
      >
        <div className="absolute top-0 left-0 w-full h-8 bg-white/5 border-b border-white/10 flex items-center px-4 gap-2">
          <div className="w-3 h-3 rounded-full bg-red-500/50" />
          <div className="w-3 h-3 rounded-full bg-yellow-500/50" />
          <div className="w-3 h-3 rounded-full bg-green-500/50" />
          <div className="ml-4 text-[12px] text-white/30" style={{ fontFamily: MONO }}>
            root@cocox:~
          </div>
        </div>

        <div
          className="mt-12 p-8 w-full text-[clamp(11px,1.2vw,18px)] text-primary/90 flex flex-col gap-5"
          style={{ fontFamily: MONO }}
        >
          {terminalLines.map((line, i) => (
            <motion.div
              key={i}
              className="flex items-center"
              initial={{ opacity: 0, x: -20 }}
              animate={phase > i ? { opacity: 1, x: 0 } : { opacity: 0, x: -20 }}
              transition={{ type: "spring", stiffness: 400, damping: 30 }}
            >
              <span className="text-white/40 mr-4 font-bold">{`>`}</span>
              <ScrambleText text={line} delay={100} isActive={phase > i} />
            </motion.div>
          ))}
          {phase >= 4 && (
            <motion.div
              className="mt-2 text-white font-bold"
              animate={{ opacity: [0, 1, 0] }}
              transition={{ duration: 0.8, repeat: Infinity }}
            >
              _
            </motion.div>
          )}
        </div>

        <motion.div
          className="absolute top-0 left-0 w-full h-[150px] bg-gradient-to-b from-transparent via-primary/10 to-transparent pointer-events-none mix-blend-screen"
          animate={{ top: ["-20%", "120%"] }}
          transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
        />
      </motion.div>
    </motion.div>
  );
}

/* ---------- Scene 2: CocoX loading ---------- */
function Scene2() {
  const [phase, setPhase] = useState(0);
  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 100),
      setTimeout(() => setPhase(2), 600),
      setTimeout(() => setPhase(3), 1200),
    ];
    return () => timers.forEach((t) => clearTimeout(t));
  }, []);

  return (
    <motion.div
      className="absolute inset-0 flex flex-col items-center justify-center z-10"
      initial={{ opacity: 0, scale: 0.5, filter: "blur(20px)" }}
      animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
      exit={{ opacity: 0, y: -100, filter: "blur(10px)" }}
      transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
    >
      <div className="relative flex flex-col items-center">
        <motion.div
          className="absolute text-[40vw] font-black text-white/5 select-none pointer-events-none z-0 tracking-tighter leading-none"
          initial={{ scale: 0, rotate: -45 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ duration: 1.5, ease: [0.16, 1, 0.3, 1] }}
        >
          X
        </motion.div>

        <div className="z-10 relative flex">
          <motion.h1
            className="text-[14vw] font-black text-white tracking-tighter leading-none"
            style={{ WebkitTextStroke: "2px rgba(255,255,255,0.1)", fontFamily: DISPLAY }}
          >
            {"Coco".split("").map((char, i) => (
              <motion.span
                key={i}
                className="inline-block"
                initial={{ opacity: 0, y: 100, rotateX: 90 }}
                animate={phase >= 1 ? { opacity: 1, y: 0, rotateX: 0 } : { opacity: 0, y: 100, rotateX: 90 }}
                transition={{ type: "spring", stiffness: 200, damping: 20, delay: i * 0.1 }}
              >
                {char}
              </motion.span>
            ))}
            <motion.span
              className="inline-block text-primary drop-shadow-[0_0_40px_rgba(249,115,22,0.8)] relative"
              initial={{ opacity: 0, scale: 0, rotateZ: -180 }}
              animate={phase >= 1 ? { opacity: 1, scale: 1, rotateZ: 0 } : { opacity: 0, scale: 0, rotateZ: -180 }}
              transition={{ type: "spring", stiffness: 250, damping: 15, delay: 0.4 }}
            >
              X
              <motion.span
                className="absolute inset-0 text-white mix-blend-overlay"
                animate={{ x: [-2, 2, -2], y: [-1, 1, -1], opacity: [0.5, 0.8, 0.5] }}
                transition={{ duration: 0.2, repeat: Infinity }}
              >
                X
              </motion.span>
            </motion.span>
          </motion.h1>
        </div>

        <motion.div
          className="mt-12 flex flex-col items-center gap-8 w-[60vw] max-w-[640px] z-10"
          initial={{ opacity: 0, y: 30 }}
          animate={phase >= 2 ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        >
          <div className="w-full relative h-[6px] bg-white/10 overflow-hidden flex">
            {Array.from({ length: 20 }).map((_, i) => (
              <div key={i} className="h-full flex-1 border-r border-black" />
            ))}
            <motion.div
              className="absolute top-0 left-0 h-full bg-gradient-to-r from-primary/50 via-primary to-white shadow-[0_0_15px_rgba(249,115,22,0.8)]"
              initial={{ width: "0%" }}
              animate={{ width: phase >= 3 ? "100%" : "20%" }}
              transition={{ duration: 2.5, ease: [0.76, 0, 0.24, 1] }}
            />
          </div>

          <div className="flex items-center justify-between w-full gap-4">
            <h2
              className="text-[clamp(16px,2.5vw,34px)] font-bold text-white tracking-[0.2em] uppercase relative whitespace-nowrap"
              style={{ fontFamily: MONO }}
            >
              <span className="relative z-10">CocoX loading ....</span>
              <motion.span
                className="absolute top-0 left-0 text-primary opacity-50 z-0 mix-blend-screen"
                animate={{ x: [-2, 2, -1, 3, 0], y: [1, -1, 0, 2, 0] }}
                transition={{ duration: 0.3, repeat: Infinity, repeatType: "mirror" }}
              >
                CocoX loading ....
              </motion.span>
              <motion.span
                className="absolute top-0 left-0 text-blue-500 opacity-50 z-0 mix-blend-screen"
                animate={{ x: [2, -2, 1, -3, 0], y: [-1, 1, 0, -2, 0] }}
                transition={{ duration: 0.2, repeat: Infinity, repeatType: "mirror" }}
              >
                CocoX loading ....
              </motion.span>
            </h2>
            <motion.div
              className="text-[clamp(14px,2vw,26px)] text-primary/80 font-bold whitespace-nowrap"
              style={{ fontFamily: MONO }}
              animate={{ opacity: phase >= 3 ? 1 : 0 }}
              transition={{ duration: 0.5 }}
            >
              [ SYS_OK ]
            </motion.div>
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}

/* ---------- Scene 3: Access granted ---------- */
function Scene3() {
  const [phase, setPhase] = useState(0);
  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 100),
      setTimeout(() => setPhase(2), 500),
      setTimeout(() => setPhase(3), 900),
    ];
    return () => timers.forEach((t) => clearTimeout(t));
  }, []);

  return (
    <motion.div
      className="absolute inset-0 flex flex-col items-center justify-center z-10 overflow-hidden"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, filter: "blur(30px)", scale: 2 }}
      transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
    >
      {/* Reveal burst */}
      <motion.div
        className="absolute inset-0 pointer-events-none z-20 mix-blend-screen"
        style={{ background: "radial-gradient(circle at center, rgba(255,255,255,0.9), transparent 45%)" }}
        initial={{ opacity: 0 }}
        animate={phase >= 1 ? { opacity: [0, 0.85, 0] } : { opacity: 0 }}
        transition={{ duration: 0.55, ease: "easeOut" }}
      />
      <motion.div
        className="absolute w-[100vw] h-[100vw] rounded-full border border-primary/30 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
        initial={{ scale: 0, opacity: 1 }}
        animate={phase >= 1 ? { scale: 2, opacity: 0 } : { scale: 0, opacity: 1 }}
        transition={{ duration: 1.5, ease: "easeOut" }}
      />
      <motion.div
        className="absolute w-[100vw] h-[100vw] rounded-full border-[10px] border-primary/10 top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
        initial={{ scale: 0, opacity: 1 }}
        animate={phase >= 1 ? { scale: 1.5, opacity: 0 } : { scale: 0, opacity: 1 }}
        transition={{ duration: 2, ease: "easeOut", delay: 0.2 }}
      />

      <motion.div
        className="w-[32vw] h-[32vw] max-w-[300px] max-h-[300px] rounded-[40px] border-2 border-primary/50 shadow-[0_0_80px_rgba(249,115,22,0.4),inset_0_0_40px_rgba(249,115,22,0.2)] flex flex-col items-center justify-center bg-black/60 backdrop-blur-xl relative z-10"
        initial={{ scale: 3, opacity: 0, rotate: 0 }}
        animate={phase >= 1 ? { scale: 1, opacity: 1, rotate: 45 } : { scale: 3, opacity: 0, rotate: 0 }}
        transition={{ type: "spring", stiffness: 150, damping: 15 }}
      >
        <div className="rotate-[-45deg] flex flex-col items-center justify-center">
          <motion.div
            className="text-primary text-[8vw] drop-shadow-[0_0_20px_rgba(249,115,22,1)]"
            initial={{ scale: 0, y: 20 }}
            animate={phase >= 2 ? { scale: 1, y: 0 } : { scale: 0, y: 20 }}
            transition={{ type: "spring", stiffness: 400, damping: 20 }}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="1em"
              height="1em"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <motion.path
                d="M20 6 9 17l-5-5"
                initial={{ pathLength: 0 }}
                animate={phase >= 2 ? { pathLength: 1 } : { pathLength: 0 }}
                transition={{ duration: 0.6, ease: "easeOut", delay: 0.2 }}
              />
            </svg>
          </motion.div>

          <motion.h2
            className="text-[clamp(14px,2.5vw,28px)] font-black text-white mt-6 uppercase tracking-[0.3em] whitespace-nowrap"
            style={{ fontFamily: DISPLAY }}
            initial={{ opacity: 0, y: 20, filter: "blur(10px)" }}
            animate={phase >= 3 ? { opacity: 1, y: 0, filter: "blur(0px)" } : { opacity: 0, y: 20, filter: "blur(10px)" }}
            transition={{ duration: 0.5, ease: "easeOut" }}
          >
            ACCESS GRANTED
          </motion.h2>
        </div>

        <div className="absolute top-4 left-4 w-4 h-4 border-t-2 border-l-2 border-white/30" />
        <div className="absolute top-4 right-4 w-4 h-4 border-t-2 border-r-2 border-white/30" />
        <div className="absolute bottom-4 left-4 w-4 h-4 border-b-2 border-l-2 border-white/30" />
        <div className="absolute bottom-4 right-4 w-4 h-4 border-b-2 border-r-2 border-white/30" />
      </motion.div>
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
    start(false); // try autoplay immediately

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
          className="fixed inset-0 z-[100] overflow-hidden bg-[#030303] cursor-pointer select-none"
          style={{ fontFamily: DISPLAY }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6, ease: "easeInOut" }}
          onClick={skip}
          role="button"
          tabIndex={0}
          aria-label="Skip CocoX intro"
        >
          {/* Noise overlay */}
          <div
            className="absolute inset-0 z-50 pointer-events-none mix-blend-overlay opacity-20"
            style={{
              backgroundImage:
                'url("data:image/svg+xml,%3Csvg viewBox=%220 0 200 200%22 xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cfilter id=%22noiseFilter%22%3E%3CfeTurbulence type=%22fractalNoise%22 baseFrequency=%220.65%22 numOctaves=%223%22 stitchTiles=%22stitch%22/%3E%3C/filter%3E%3Crect width=%22100%25%22 height=%22100%25%22 filter=%22url(%23noiseFilter)%22/%3E%3C/svg%3E")',
            }}
          />

          {/* CRT scanlines */}
          <div
            className="absolute inset-0 z-[51] pointer-events-none opacity-[0.12] mix-blend-overlay"
            style={{
              backgroundImage:
                "repeating-linear-gradient(0deg, rgba(255,255,255,0.7) 0px, rgba(255,255,255,0.7) 1px, transparent 1px, transparent 3px)",
            }}
          />

          {/* Vignette for focus */}
          <div
            className="absolute inset-0 z-[51] pointer-events-none"
            style={{
              background:
                "radial-gradient(ellipse at center, transparent 42%, rgba(0,0,0,0.6) 100%)",
            }}
          />

          {/* Glitch flash on every scene cut */}
          <motion.div
            key={`flash-${currentScene}`}
            className="absolute inset-0 z-[52] pointer-events-none bg-white"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0.16, 0, 0.08, 0] }}
            transition={{ duration: 0.22, ease: "easeOut", times: [0, 0.2, 0.45, 0.65, 1] }}
          />

          {/* Perspective grid */}
          <div className="absolute inset-0 flex items-end justify-center" style={{ perspective: "1000px" }}>
            <motion.div
              className="w-[200vw] h-[150vh] origin-bottom grid-bg opacity-30"
              animate={{
                rotateX: [60, 75, 55][currentScene] ?? 60,
                y: ["0%", "10%", "5%"][currentScene] ?? "0%",
                opacity: [0.3, 0.5, 0.2][currentScene] ?? 0.3,
              }}
              transition={{ duration: 2, ease: [0.16, 1, 0.3, 1] }}
            />
          </div>

          {/* Beat pulse — synced to the ~150 BPM soundtrack (0.4s = one beat) */}
          <motion.div
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[45vw] h-[45vw] rounded-full blur-[120px] pointer-events-none mix-blend-screen"
            style={{ background: "radial-gradient(circle, rgba(249,115,22,0.4), transparent 70%)" }}
            animate={{ scale: [1, 1.14, 1], opacity: [0.22, 0.5, 0.22] }}
            transition={{ duration: 0.4, repeat: Infinity, ease: "easeInOut" }}
          />

          {/* Dynamic glow */}
          <motion.div
            className="absolute w-[60vw] h-[60vw] rounded-full blur-[100px] pointer-events-none opacity-40 mix-blend-screen"
            animate={{
              x: ["-30%", "50%", "10%"][currentScene],
              y: ["-10%", "20%", "10%"][currentScene],
              scale: [1, 1.5, 0.8][currentScene],
              background: [
                "radial-gradient(circle, rgba(249,115,22,0.4), transparent 70%)",
                "radial-gradient(circle, rgba(234,88,12,0.5), transparent 60%)",
                "radial-gradient(circle, rgba(251,146,60,0.6), transparent 50%)",
              ][currentScene],
            }}
            transition={{ duration: 2.5, ease: "easeInOut" }}
          />

          {/* Accent line */}
          <motion.div
            className="absolute top-0 left-0 h-[2px] bg-primary/80 shadow-[0_0_15px_rgba(249,115,22,0.8)] z-40"
            animate={{
              width: ["0%", "30%", "100%"][currentScene] ?? "0%",
              top: ["10%", "80%", "50%"][currentScene] ?? "10%",
              left: ["0%", "10%", "0%"][currentScene] ?? "0%",
            }}
            transition={{ duration: 1.5, ease: [0.16, 1, 0.3, 1] }}
          />

          {/* Floating particles */}
          {Array.from({ length: 15 }).map((_, i) => (
            <motion.div
              key={`particle-${i}`}
              className="absolute w-1 h-1 bg-primary rounded-full shadow-[0_0_8px_rgba(249,115,22,0.8)]"
              initial={{
                x: `${Math.random() * 100}vw`,
                y: `${Math.random() * 100}vh`,
                opacity: Math.random() * 0.5 + 0.1,
              }}
              animate={{
                y: [`${Math.random() * 100}vh`, `${Math.random() * 100}vh`],
                opacity: [0.2, 0.8, 0.2],
              }}
              transition={{ duration: Math.random() * 5 + 5, repeat: Infinity, ease: "linear" }}
            />
          ))}

          <AnimatePresence mode="popLayout">
            {currentScene === 0 && <Scene1 key="init" />}
            {currentScene === 1 && <Scene2 key="loading" />}
            {currentScene === 2 && <Scene3 key="ready" />}
          </AnimatePresence>

          {/* Skip hint */}
          <motion.div
            className="absolute bottom-6 right-8 z-50 text-[11px] uppercase tracking-[0.25em] text-white/40"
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

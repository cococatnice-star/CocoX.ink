import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';

export function Scene1() {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 300),
      setTimeout(() => setPhase(2), 700),
      setTimeout(() => setPhase(3), 1100),
      setTimeout(() => setPhase(4), 1500),
    ];
    return () => timers.forEach(t => clearTimeout(t));
  }, []);

  const terminalLines = [
    "[SYSTEM] Establishing secure connection...",
    "[PROXY] Bypassing standard filters...",
    "[CORE] Initializing CocoX environment...",
    "[STATUS] Handshake complete. Booting..."
  ];

  return (
    <motion.div 
      className="absolute inset-0 flex items-center justify-center flex-col z-10"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.1, filter: 'blur(8px)' }}
      transition={{ duration: 0.5 }}
    >
      <div className="w-[60vw] font-mono text-[1.5vw] text-primary/80">
        <div className="flex flex-col gap-4">
          {terminalLines.map((line, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: -20 }}
              animate={phase > i ? { opacity: 1, x: 0 } : { opacity: 0, x: -20 }}
              transition={{ type: "spring", stiffness: 400, damping: 30 }}
            >
              <span className="text-white/40 mr-4">{`>_`}</span>
              {line}
            </motion.div>
          ))}
        </div>
      </div>
      
      {/* Decorative scanner line */}
      <motion.div 
        className="absolute top-0 left-0 w-full h-[2px] bg-primary/50 shadow-[0_0_15px_rgba(249,115,22,0.8)]"
        animate={{ top: ['0%', '100%', '0%'] }}
        transition={{ duration: 3, repeat: Infinity, ease: 'linear' }}
      />
    </motion.div>
  );
}

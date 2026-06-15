import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';

export function Scene2() {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 400),
      setTimeout(() => setPhase(2), 1200),
      setTimeout(() => setPhase(3), 2200),
    ];
    return () => timers.forEach(t => clearTimeout(t));
  }, []);

  return (
    <motion.div 
      className="absolute inset-0 flex flex-col items-center justify-center z-10"
      initial={{ opacity: 0, x: -100 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 100, filter: 'blur(10px)' }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
    >
      <motion.h2 
        className="text-[4vw] font-bold text-white mb-[5vh] uppercase tracking-wide"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        <span className="text-primary">01.</span> Stealth Proxy
      </motion.h2>

      <div className="w-[60vw] h-[40vh] bg-bg-muted rounded-xl border border-white/10 shadow-2xl overflow-hidden relative flex flex-col">
        {/* Browser Top Bar */}
        <div className="h-[4vh] bg-black/50 border-b border-white/10 flex items-center px-4 gap-2">
          <div className="flex gap-2">
            <div className="w-3 h-3 rounded-full bg-red-500/50" />
            <div className="w-3 h-3 rounded-full bg-yellow-500/50" />
            <div className="w-3 h-3 rounded-full bg-green-500/50" />
          </div>
          <div className="flex-1 flex justify-center">
            <motion.div 
              className="w-[40%] h-[2.5vh] bg-black rounded flex items-center px-3 overflow-hidden font-mono text-[1vw] text-white/50"
            >
              {phase >= 1 && (
                <motion.span
                  initial={{ width: 0 }}
                  animate={{ width: "100%" }}
                  transition={{ duration: 1 }}
                  className="whitespace-nowrap overflow-hidden inline-block"
                >
                  discord.com
                </motion.span>
              )}
            </motion.div>
          </div>
        </div>

        {/* Browser Content */}
        <div className="flex-1 bg-bg-light relative flex items-center justify-center overflow-hidden">
          {phase >= 2 && (
            <motion.div 
              className="absolute inset-0 bg-[#5865F2] flex items-center justify-center"
              initial={{ scaleY: 0, originY: 0 }}
              animate={{ scaleY: 1 }}
              transition={{ duration: 0.5, ease: "circOut" }}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.8 }}
                animate={phase >= 3 ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.8 }}
                transition={{ duration: 0.4 }}
                className="text-white text-[3vw] font-bold"
              >
                UNBLOCKED
              </motion.div>
            </motion.div>
          )}
        </div>
      </div>
    </motion.div>
  );
}

import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';

export function Scene2() {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 100),
      setTimeout(() => setPhase(2), 600),
      setTimeout(() => setPhase(3), 1200),
      setTimeout(() => setPhase(4), 3800), // Exiting
    ];
    return () => timers.forEach(t => clearTimeout(t));
  }, []);

  return (
    <motion.div 
      className="absolute inset-0 flex flex-col items-center justify-center z-10"
      initial={{ opacity: 0, scale: 0.5, filter: 'blur(20px)' }}
      animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
      exit={{ opacity: 0, y: -100, filter: 'blur(10px)' }}
      transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
    >
      <motion.div
        className="relative flex flex-col items-center"
      >
        {/* Massive background X */}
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
            style={{ WebkitTextStroke: '2px rgba(255,255,255,0.1)' }}
          >
            {'Coco'.split('').map((char, i) => (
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
          className="mt-12 flex flex-col items-center gap-8 w-[40vw] z-10"
          initial={{ opacity: 0, y: 30 }}
          animate={phase >= 2 ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        >
          {/* Slices of progress UI */}
          <div className="w-full relative h-[6px] bg-white/10 overflow-hidden flex">
            {/* Tech segmented bar */}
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

          <div className="flex items-center justify-between w-full">
            <h2 className="text-[2.5vw] font-bold text-white tracking-[0.2em] uppercase font-mono relative">
              <span className="relative z-10">CocoX loading ....</span>
              {/* Glitch text behind */}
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
              className="font-mono text-[2vw] text-primary/80 font-bold"
              initial={{ opacity: 0 }}
              animate={{ opacity: phase >= 3 ? 1 : 0 }}
              transition={{ duration: 0.5 }}
            >
              <motion.span>
                [ SYS_OK ]
              </motion.span>
            </motion.div>
          </div>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}

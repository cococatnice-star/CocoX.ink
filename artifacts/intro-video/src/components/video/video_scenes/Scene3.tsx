import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';

export function Scene3() {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 100),
      setTimeout(() => setPhase(2), 500),
      setTimeout(() => setPhase(3), 900),
    ];
    return () => timers.forEach(t => clearTimeout(t));
  }, []);

  return (
    <motion.div 
      className="absolute inset-0 flex flex-col items-center justify-center z-10 overflow-hidden"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, filter: 'blur(30px)', scale: 2 }}
      transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
    >
      {/* Massive shockwave rings */}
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
        className="w-[24vw] h-[24vw] rounded-[40px] border-2 border-primary/50 shadow-[0_0_80px_rgba(249,115,22,0.4),inset_0_0_40px_rgba(249,115,22,0.2)] flex flex-col items-center justify-center bg-black/60 backdrop-blur-xl relative z-10 rotate-45"
        initial={{ scale: 3, opacity: 0, rotate: 0 }}
        animate={phase >= 1 ? { scale: 1, opacity: 1, rotate: 45 } : { scale: 3, opacity: 0, rotate: 0 }}
        transition={{ type: "spring", stiffness: 150, damping: 15 }}
      >
        <motion.div className="rotate-[-45deg] flex flex-col items-center justify-center">
          <motion.div
            className="text-primary text-[8vw] drop-shadow-[0_0_20px_rgba(249,115,22,1)]"
            initial={{ scale: 0, y: 20 }}
            animate={phase >= 2 ? { scale: 1, y: 0 } : { scale: 0, y: 20 }}
            transition={{ type: "spring", stiffness: 400, damping: 20 }}
          >
            {/* Unlock icon / Checkmark morph */}
            <svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <motion.path 
                d="M20 6 9 17l-5-5"
                initial={{ pathLength: 0 }}
                animate={phase >= 2 ? { pathLength: 1 } : { pathLength: 0 }}
                transition={{ duration: 0.6, ease: "easeOut", delay: 0.2 }}
              />
            </svg>
          </motion.div>
          
          <motion.h2 
            className="text-[2.5vw] font-black text-white mt-6 uppercase tracking-[0.3em]"
            initial={{ opacity: 0, y: 20, filter: 'blur(10px)' }}
            animate={phase >= 3 ? { opacity: 1, y: 0, filter: 'blur(0px)' } : { opacity: 0, y: 20, filter: 'blur(10px)' }}
            transition={{ duration: 0.5, ease: "easeOut" }}
          >
            ACCESS GRANTED
          </motion.h2>
        </motion.div>
        
        {/* Corner tech accents */}
        <div className="absolute top-4 left-4 w-4 h-4 border-t-2 border-l-2 border-white/30" />
        <div className="absolute top-4 right-4 w-4 h-4 border-t-2 border-r-2 border-white/30" />
        <div className="absolute bottom-4 left-4 w-4 h-4 border-b-2 border-l-2 border-white/30" />
        <div className="absolute bottom-4 right-4 w-4 h-4 border-b-2 border-r-2 border-white/30" />
      </motion.div>
    </motion.div>
  );
}

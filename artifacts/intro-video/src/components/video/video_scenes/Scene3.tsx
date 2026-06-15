import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';

export function Scene3() {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 500),
      setTimeout(() => setPhase(2), 1500),
    ];
    return () => timers.forEach(t => clearTimeout(t));
  }, []);

  return (
    <motion.div 
      className="absolute inset-0 flex flex-col items-center justify-center z-10"
      initial={{ opacity: 0, scale: 0.9, rotateX: 20 }}
      animate={{ opacity: 1, scale: 1, rotateX: 0 }}
      exit={{ opacity: 0, scale: 1.1, rotateX: -20, filter: 'blur(10px)' }}
      transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
    >
      <motion.h2 
        className="text-[4vw] font-bold text-white mb-[5vh] uppercase tracking-wide"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
      >
        <span className="text-primary">02.</span> YouTube &rarr; MP4
      </motion.h2>

      <div className="flex gap-[4vw] items-center justify-center w-full px-[10vw]">
        {/* YouTube Input Box */}
        <motion.div 
          className="w-[30vw] h-[20vh] bg-bg-muted rounded-xl border border-white/10 flex flex-col items-center justify-center p-[2vw]"
          initial={{ x: -50, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          transition={{ delay: 0.4 }}
        >
          <div className="w-full h-[5vh] border border-red-500/50 rounded flex items-center px-4 font-mono text-[1.2vw] text-white/80">
            youtube.com/watch...
          </div>
          <div className="mt-[2vh] w-full h-[4vh] bg-red-600 rounded flex items-center justify-center font-bold text-[1.2vw]">
            FETCH
          </div>
        </motion.div>

        {/* Arrow */}
        <motion.div
          className="text-primary text-[4vw]"
          initial={{ scale: 0 }}
          animate={phase >= 1 ? { scale: 1, opacity: [0.5, 1, 0.5] } : { scale: 0 }}
          transition={{ duration: 1, repeat: Infinity }}
        >
          &rarr;
        </motion.div>

        {/* Video Player */}
        <motion.div 
          className="w-[35vw] h-[25vh] bg-black rounded-xl border border-white/20 overflow-hidden relative flex items-center justify-center shadow-2xl shadow-primary/20"
          initial={{ x: 50, opacity: 0 }}
          animate={phase >= 2 ? { x: 0, opacity: 1 } : { x: 50, opacity: 0 }}
          transition={{ type: "spring", stiffness: 200, damping: 20 }}
        >
          <div className="w-0 h-0 border-t-[2vw] border-t-transparent border-l-[3vw] border-l-primary border-b-[2vw] border-b-transparent" />
          <div className="absolute bottom-0 w-full h-[3vh] bg-white/10 flex items-center px-2">
            <div className="w-full h-[0.5vh] bg-white/20 rounded overflow-hidden">
              <motion.div 
                className="h-full bg-primary"
                initial={{ width: 0 }}
                animate={phase >= 2 ? { width: "100%" } : { width: 0 }}
                transition={{ duration: 2.5, ease: "linear" }}
              />
            </div>
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}

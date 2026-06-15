import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';

export function Scene1() {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 500),  // Access Denied
      setTimeout(() => setPhase(2), 1500), // Access Granted
      setTimeout(() => setPhase(3), 2500), // CocoX Intro
    ];
    return () => timers.forEach(t => clearTimeout(t));
  }, []);

  return (
    <motion.div 
      className="absolute inset-0 flex items-center justify-center flex-col z-10"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.2, filter: 'blur(10px)' }}
      transition={{ duration: 0.6 }}
    >
      <div className="relative h-[20vh] w-full flex items-center justify-center">
        {/* Phase 1: Access Denied */}
        <motion.div
          className="absolute"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={phase === 1 ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 1.2 }}
          transition={{ duration: 0.3 }}
        >
          <h1 className="text-[6vw] font-black text-red-500 tracking-widest uppercase">
            ACCESS DENIED
          </h1>
        </motion.div>

        {/* Phase 2: Access Granted */}
        <motion.div
          className="absolute"
          initial={{ opacity: 0, scale: 0.8 }}
          animate={phase === 2 ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 1.2 }}
          transition={{ duration: 0.3 }}
        >
          <h1 className="text-[6vw] font-black text-primary tracking-widest uppercase">
            FILTER BYPASSED
          </h1>
        </motion.div>

        {/* Phase 3: Brand Reveal */}
        <motion.div
          className="absolute flex flex-col items-center"
          initial={{ opacity: 0, y: 50 }}
          animate={phase >= 3 ? { opacity: 1, y: 0 } : { opacity: 0, y: 50 }}
          transition={{ type: 'spring', damping: 20 }}
        >
          <h1 className="text-[8vw] font-black text-white tracking-tighter">
            Coco<span className="text-primary">X</span>
          </h1>
          <p className="text-[2vw] text-text-secondary mt-2 font-mono uppercase tracking-widest">
            The Ultimate School Unblocker
          </p>
        </motion.div>
      </div>
    </motion.div>
  );
}

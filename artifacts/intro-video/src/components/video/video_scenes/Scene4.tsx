import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';

export function Scene4() {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 300),
      setTimeout(() => setPhase(2), 800),
      setTimeout(() => setPhase(3), 1300),
    ];
    return () => timers.forEach(t => clearTimeout(t));
  }, []);

  const cards = [
    { title: "Blooket", color: "#00d4ff" },
    { title: "Gimkit", color: "#8a2be2" },
    { title: "Kahoot", color: "#46178f" },
  ];

  return (
    <motion.div 
      className="absolute inset-0 flex flex-col items-center justify-center z-10"
      initial={{ opacity: 0, y: 50 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -50, filter: 'blur(10px)' }}
      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
    >
      <motion.h2 
        className="text-[4vw] font-bold text-white mb-[5vh] uppercase tracking-wide"
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
      >
        <span className="text-primary">03.</span> Unblocked Games
      </motion.h2>

      <div className="flex gap-[3vw] px-[10vw]">
        {cards.map((card, i) => (
          <motion.div
            key={i}
            className="w-[20vw] h-[30vh] rounded-2xl flex flex-col items-center justify-center relative overflow-hidden"
            style={{ backgroundColor: card.color }}
            initial={{ opacity: 0, y: 100, rotate: -10 }}
            animate={phase >= i + 1 ? { opacity: 1, y: 0, rotate: 0 } : { opacity: 0, y: 100, rotate: -10 }}
            transition={{ type: "spring", stiffness: 300, damping: 20 }}
          >
            <div className="absolute inset-0 bg-black/20" />
            <h3 className="text-white text-[2.5vw] font-black z-10 uppercase tracking-wider">{card.title}</h3>
            <div className="mt-4 px-4 py-1 bg-white/20 backdrop-blur-md rounded-full text-white text-[1vw] font-bold z-10">
              PLAY NOW
            </div>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}

import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';

// Scramble text effect component
const ScrambleText = ({ text, delay = 0, isActive = true }: { text: string, delay?: number, isActive?: boolean }) => {
  const [display, setDisplay] = useState(text.replace(/./g, '_'));
  
  useEffect(() => {
    if (!isActive) return;
    
    const chars = '!<>-_\\\\/[]{}—=+*^?#_';
    let iterations = 0;
    const maxIterations = 15;
    let timeout;
    
    const startTimeout = setTimeout(() => {
      const interval = setInterval(() => {
        setDisplay(prev => {
          const arr = prev.split('');
          for (let i = 0; i < text.length; i++) {
            if (i < iterations) {
              arr[i] = text[i];
            } else {
              arr[i] = chars[Math.floor(Math.random() * chars.length)];
            }
          }
          return arr.join('');
        });
        
        if (iterations >= text.length) {
          clearInterval(interval);
          setDisplay(text);
        }
        iterations += 1/3;
      }, 30);
      
      return () => clearInterval(interval);
    }, delay);
    
    return () => {
      clearTimeout(startTimeout);
      clearTimeout(timeout);
    };
  }, [text, delay, isActive]);
  
  return <span>{display}</span>;
};

export function Scene1() {
  const [phase, setPhase] = useState(0);

  useEffect(() => {
    const timers = [
      setTimeout(() => setPhase(1), 200),
      setTimeout(() => setPhase(2), 800),
      setTimeout(() => setPhase(3), 1400),
      setTimeout(() => setPhase(4), 2000),
      setTimeout(() => setPhase(5), 2800), // Exiting beat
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
      exit={{ opacity: 0, scale: 1.5, filter: 'blur(12px)' }}
      transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
    >
      {/* Decorative hex grid in background of terminal */}
      <motion.div 
        className="absolute w-[80vw] h-[80vh] border border-white/5 bg-black/40 backdrop-blur-sm rounded-lg overflow-hidden flex"
        initial={{ scale: 0.9, opacity: 0, rotateX: 20 }}
        animate={{ scale: 1, opacity: 1, rotateX: 0 }}
        transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
        style={{ perspective: 1000 }}
      >
        <div className="absolute top-0 left-0 w-full h-8 bg-white/5 border-b border-white/10 flex items-center px-4 gap-2">
          <div className="w-3 h-3 rounded-full bg-red-500/50" />
          <div className="w-3 h-3 rounded-full bg-yellow-500/50" />
          <div className="w-3 h-3 rounded-full bg-green-500/50" />
          <div className="ml-4 font-mono text-[0.8vw] text-white/30">root@cocox:~</div>
        </div>
        
        <div className="mt-12 p-8 w-full font-mono text-[1.2vw] text-primary/90 flex flex-col gap-6">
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
              className="mt-4 text-white font-bold"
              initial={{ opacity: 0 }}
              animate={{ opacity: [0, 1, 0] }}
              transition={{ duration: 0.8, repeat: Infinity }}
            >
              _
            </motion.div>
          )}
        </div>
        
        {/* Terminal Scanline */}
        <motion.div 
          className="absolute top-0 left-0 w-full h-[150px] bg-gradient-to-b from-transparent via-primary/10 to-transparent pointer-events-none mix-blend-screen"
          animate={{ top: ['-20%', '120%'] }}
          transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}
        />
      </motion.div>
    </motion.div>
  );
}

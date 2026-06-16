import { motion, AnimatePresence } from 'framer-motion';
import { useVideoPlayer } from '@/lib/video';
import { Scene1 } from './video_scenes/Scene1';
import { Scene2 } from './video_scenes/Scene2';
import { Scene3 } from './video_scenes/Scene3';

const SCENE_DURATIONS = { init: 3500, loading: 4500, ready: 3000 };

export default function VideoTemplate() {
  const { currentScene } = useVideoPlayer({ durations: SCENE_DURATIONS });

  return (
    <div className="w-full h-screen overflow-hidden relative bg-[#030303] font-display selection:bg-primary/30">
      {/* Persistent Background - Noise Overlay */}
      <div className="absolute inset-0 z-50 pointer-events-none mix-blend-overlay opacity-20" 
           style={{ backgroundImage: 'url("data:image/svg+xml,%3Csvg viewBox=%220 0 200 200%22 xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cfilter id=%22noiseFilter%22%3E%3CfeTurbulence type=%22fractalNoise%22 baseFrequency=%220.65%22 numOctaves=%223%22 stitchTiles=%22stitch%22/%3E%3C/filter%3E%3Crect width=%22100%25%22 height=%22100%25%22 filter=%22url(%23noiseFilter)%22/%3E%3C/svg%3E")' }} 
      />

      {/* Persistent Background - Perspective Grid */}
      <div className="absolute inset-0 flex items-end justify-center perspective-[1000px]">
        <motion.div 
          className="w-[200vw] h-[150vh] origin-bottom grid-bg opacity-30"
          animate={{
            rotateX: [60, 75, 55][currentScene] || 60,
            y: ['0%', '10%', '5%'][currentScene] || '0%',
            opacity: [0.3, 0.5, 0.2][currentScene] || 0.3
          }}
          transition={{ duration: 2, ease: [0.16, 1, 0.3, 1] }}
        />
      </div>
      
      {/* Dynamic Glow that shifts per scene */}
      <motion.div
        className="absolute w-[60vw] h-[60vw] rounded-full blur-[100px] pointer-events-none opacity-40 mix-blend-screen"
        animate={{
          x: ['-30%', '50%', '10%'][currentScene],
          y: ['-10%', '20%', '10%'][currentScene],
          scale: [1, 1.5, 0.8][currentScene],
          background: [
            'radial-gradient(circle, rgba(249,115,22,0.4), transparent 70%)',
            'radial-gradient(circle, rgba(234,88,12,0.5), transparent 60%)',
            'radial-gradient(circle, rgba(251,146,60,0.6), transparent 50%)'
          ][currentScene]
        }}
        transition={{ duration: 2.5, ease: "easeInOut" }}
      />
      
      {/* Accent Line connecting scenes */}
      <motion.div
        className="absolute top-0 left-0 h-[2px] bg-primary/80 shadow-[0_0_15px_rgba(249,115,22,0.8)] z-40"
        animate={{
          width: ['0%', '30%', '100%'][currentScene] || '0%',
          top: ['10%', '80%', '50%'][currentScene] || '10%',
          left: ['0%', '10%', '0%'][currentScene] || '0%',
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
            opacity: Math.random() * 0.5 + 0.1
          }}
          animate={{
            y: [`${Math.random() * 100}vh`, `${Math.random() * 100}vh`],
            opacity: [0.2, 0.8, 0.2]
          }}
          transition={{
            duration: Math.random() * 5 + 5,
            repeat: Infinity,
            ease: "linear"
          }}
        />
      ))}

      <AnimatePresence mode="popLayout">
        {currentScene === 0 && <Scene1 key="init" />}
        {currentScene === 1 && <Scene2 key="loading" />}
        {currentScene === 2 && <Scene3 key="ready" />}
      </AnimatePresence>
    </div>
  );
}

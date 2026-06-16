import { motion, AnimatePresence } from 'framer-motion';
import { useVideoPlayer } from '@/lib/video';
import { Scene1 } from './video_scenes/Scene1';
import { Scene2 } from './video_scenes/Scene2';
import { Scene3 } from './video_scenes/Scene3';

const SCENE_DURATIONS = { init: 2500, loading: 4000, ready: 2000 };

export default function VideoTemplate() {
  const { currentScene } = useVideoPlayer({ durations: SCENE_DURATIONS });

  return (
    <div className="w-full h-screen overflow-hidden relative bg-[#050505] font-display">
      {/* Persistent Background */}
      <div className="absolute inset-0 grid-bg opacity-20" />
      
      {/* Dynamic Glow that shifts per scene */}
      <motion.div
        className="absolute w-[80vw] h-[80vw] rounded-full blur-[120px] pointer-events-none opacity-30 mix-blend-screen"
        animate={{
          x: ['-20%', '50%', '10%'][currentScene],
          y: ['-20%', '20%', '10%'][currentScene],
          background: [
            'radial-gradient(circle, rgba(249,115,22,0.6), transparent 70%)',
            'radial-gradient(circle, rgba(234,88,12,0.8), transparent 60%)',
            'radial-gradient(circle, rgba(251,146,60,0.9), transparent 50%)'
          ][currentScene]
        }}
        transition={{ duration: 2, ease: "easeInOut" }}
      />

      <AnimatePresence mode="popLayout">
        {currentScene === 0 && <Scene1 key="init" />}
        {currentScene === 1 && <Scene2 key="loading" />}
        {currentScene === 2 && <Scene3 key="ready" />}
      </AnimatePresence>
    </div>
  );
}

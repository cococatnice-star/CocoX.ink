import { motion, AnimatePresence } from 'framer-motion';
import { useVideoPlayer } from '@/lib/video';
import { Scene1 } from './video_scenes/Scene1';
import { Scene2 } from './video_scenes/Scene2';
import { Scene3 } from './video_scenes/Scene3';
import { Scene4 } from './video_scenes/Scene4';
import { Scene5 } from './video_scenes/Scene5';

const SCENE_DURATIONS = { open: 4000, proxy: 4500, youtube: 4500, games: 4000, close: 4000 };

export default function VideoTemplate() {
  const { currentScene } = useVideoPlayer({ durations: SCENE_DURATIONS });

  return (
    <div className="w-full h-screen overflow-hidden relative bg-black font-display">
      {/* Persistent Background */}
      <div className="absolute inset-0 grid-bg opacity-30" />
      
      {/* Dynamic Glow that shifts per scene */}
      <motion.div
        className="absolute w-[80vw] h-[80vw] rounded-full blur-[120px] pointer-events-none opacity-20 mix-blend-screen"
        animate={{
          x: ['-20%', '40%', '-10%', '50%', '10%'][currentScene],
          y: ['-20%', '-10%', '40%', '20%', '-30%'][currentScene],
          background: [
            'radial-gradient(circle, #f97316, transparent)',
            'radial-gradient(circle, #f97316, transparent)',
            'radial-gradient(circle, #ea580c, transparent)',
            'radial-gradient(circle, #f97316, transparent)',
            'radial-gradient(circle, #f97316, transparent)'
          ][currentScene]
        }}
        transition={{ duration: 2, ease: "easeInOut" }}
      />

      <AnimatePresence mode="popLayout">
        {currentScene === 0 && <Scene1 key="open" />}
        {currentScene === 1 && <Scene2 key="proxy" />}
        {currentScene === 2 && <Scene3 key="youtube" />}
        {currentScene === 3 && <Scene4 key="games" />}
        {currentScene === 4 && <Scene5 key="close" />}
      </AnimatePresence>
    </div>
  );
}

import { motion } from 'framer-motion';

export function Scene5() {
  return (
    <motion.div 
      className="absolute inset-0 flex flex-col items-center justify-center z-10"
      initial={{ opacity: 0, scale: 1.5, filter: 'blur(20px)' }}
      animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
      exit={{ opacity: 0 }}
      transition={{ duration: 1, ease: "easeOut" }}
    >
      <motion.div
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.5, duration: 0.8 }}
        className="flex flex-col items-center"
      >
        <h1 className="text-[12vw] font-black text-white leading-none tracking-tighter">
          Coco<span className="text-primary">X</span>
        </h1>
        
        <motion.div 
          className="mt-[2vh] px-[3vw] py-[1vh] bg-primary text-white rounded-full text-[3vw] font-bold tracking-widest"
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: 1.2, type: "spring", bounce: 0.5 }}
        >
          cocox.wtf
        </motion.div>

        <motion.p
          className="mt-[5vh] text-[1.5vw] text-text-secondary font-mono tracking-widest uppercase"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 2, duration: 1 }}
        >
          Built by students, for students.
        </motion.p>
      </motion.div>
    </motion.div>
  );
}

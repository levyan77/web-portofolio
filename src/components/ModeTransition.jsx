import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

export default function ModeTransition({ isTriggered, onComplete, targetMode }) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (isTriggered) {
      setShow(true);
      setTimeout(() => {
        if (onComplete) onComplete();
      }, 800); 

      setTimeout(() => {
        setShow(false);
      }, 1600);
    }
  }, [isTriggered, onComplete, targetMode]);

  // Determine transition colors based on the mode we are transitioning TO
  let primaryColor, secondaryColor, accentColor, typography;
  
  if (targetMode === 'hobby') { // P3 Style
    primaryColor = '#00A8E8'; // Blue
    secondaryColor = '#ffffff';
    accentColor = 'black';
    typography = "ME TIME ✦ ME TIME";
  } else if (targetMode === 'metaverse') { // P5 Style
    primaryColor = '#e50000'; // Red
    secondaryColor = '#000000';
    accentColor = 'white';
    typography = "TAKE YOUR HEART";
  } else { // P4 / Pro Style
    primaryColor = '#facc15'; // Yellow
    secondaryColor = '#000000';
    accentColor = 'white';
    typography = "MAYONAKA TV";
  }

  return (
    <AnimatePresence>
      {show && (
        <div className="fixed inset-0 z-[100] pointer-events-none overflow-hidden">
          
          {/* =========================================
              PRO MODE TRANSITION (P4 TV WORLD)
              ========================================= */}
          {targetMode === 'professional' && (
             <div className="absolute inset-0 flex flex-col items-center justify-center">
                {/* Top and Bottom Yellow Bars slamming shut */}
                <motion.div 
                   initial={{ height: '0%' }}
                   animate={{ height: ['0%', '50%', '50%', '0%'] }}
                   transition={{ duration: 1.6, times: [0, 0.4, 0.6, 1], ease: "easeInOut" }}
                   className="absolute top-0 w-full bg-yellow-400 z-10 border-b-8 border-black flex items-end justify-center overflow-hidden"
                >
                   <span className="font-black italic text-black text-6xl mb-4 opacity-50">PORTFOLIO BROADCAST</span>
                </motion.div>
                
                <motion.div 
                   initial={{ height: '0%' }}
                   animate={{ height: ['0%', '50%', '50%', '0%'] }}
                   transition={{ duration: 1.6, times: [0, 0.4, 0.6, 1], ease: "easeInOut" }}
                   className="absolute bottom-0 w-full bg-yellow-400 z-10 border-t-8 border-black flex items-start justify-center overflow-hidden"
                >
                   <span className="font-black italic text-black text-6xl mt-4 opacity-50">PRO MODE ENGAGED</span>
                </motion.div>

                {/* CRT Static Flash in the middle */}
                <motion.div 
                   initial={{ opacity: 0, scaleY: 0 }}
                   animate={{ opacity: [0, 1, 1, 0], scaleY: [0, 1, 1, 0] }}
                   transition={{ duration: 0.4, delay: 0.4, times: [0, 0.2, 0.8, 1] }}
                   className="absolute inset-0 bg-white z-20 mix-blend-overlay flex items-center justify-center"
                >
                   <div className="w-full h-1 bg-white shadow-[0_0_20px_10px_white]"></div>
                </motion.div>
             </div>
          )}

          {/* =========================================
              HOBBY MODE TRANSITION (P3 DARK HOUR)
              ========================================= */}
          {targetMode === 'hobby' && (
             <div className="absolute inset-0 flex items-center justify-center bg-transparent">
                {/* Falling Water Drop */}
                <motion.div 
                   initial={{ y: '-50vh', scale: 1, opacity: 1 }}
                   animate={{ y: '0vh', opacity: [1, 1, 0] }}
                   transition={{ duration: 0.4, ease: "easeIn" }}
                   className="absolute w-4 h-12 bg-[#00A8E8] rounded-full blur-[2px] z-20"
                />

                {/* Expanding Ripple that covers screen */}
                <motion.div 
                   initial={{ scale: 0, opacity: 1 }}
                   animate={{ scale: [0, 0, 50, 50, 0], opacity: [1, 1, 1, 0, 0] }}
                   transition={{ duration: 1.6, times: [0, 0.25, 0.5, 0.8, 1], ease: "easeInOut" }}
                   className="absolute w-20 h-20 bg-[#00A8E8] rounded-full z-10 border-[20px] border-black flex items-center justify-center"
                >
                   <span className="font-black italic text-black text-[2px]">PERSONAL HOUR</span>
                </motion.div>

                {/* Second delayed ripple */}
                <motion.div 
                   initial={{ scale: 0, opacity: 0 }}
                   animate={{ scale: [0, 0, 0, 40, 0], opacity: [0, 0, 1, 1, 0] }}
                   transition={{ duration: 1.6, times: [0, 0.25, 0.35, 0.7, 1], ease: "easeOut" }}
                   className="absolute w-20 h-20 bg-black rounded-full z-15 border-[5px] border-white"
                />
             </div>
          )}

          {/* =========================================
              METAVERSE MODE TRANSITION (P5 PALACE)
              ========================================= */}
          {targetMode === 'metaverse' && (
             <div className="absolute inset-0 flex items-center justify-center bg-transparent">
                {/* Red Jagged Slash Background */}
                <motion.div 
                   initial={{ clipPath: 'polygon(0 0, 0 0, 0 100%, 0 100%)' }}
                   animate={{ clipPath: ['polygon(0 0, 0 0, 0 100%, 0 100%)', 'polygon(0 0, 100% 0, 100% 100%, 0 100%)', 'polygon(0 0, 100% 0, 100% 100%, 0 100%)', 'polygon(100% 0, 100% 0, 100% 100%, 100% 100%)'] }}
                   transition={{ duration: 1.6, times: [0, 0.4, 0.6, 1], ease: "easeInOut" }}
                   className="absolute inset-[-10%] bg-[#e50000] z-10 flex items-center justify-center"
                >
                   <span className="font-black italic text-black text-6xl md:text-9xl transform -rotate-12 mix-blend-overlay">TAKE YOUR HEART</span>
                </motion.div>

                {/* Black jagged tear covering the red */}
                <motion.div 
                   initial={{ clipPath: 'polygon(100% 0, 100% 0, 100% 100%, 100% 100%)' }}
                   animate={{ clipPath: ['polygon(100% 0, 100% 0, 100% 100%, 100% 100%)', 'polygon(0 0, 100% 0, 100% 100%, 0 100%)', 'polygon(0 0, 100% 0, 100% 100%, 0 100%)', 'polygon(0 0, 0 0, 0 100%, 0 100%)'] }}
                   transition={{ duration: 1.6, times: [0, 0.35, 0.65, 1], ease: "easeInOut" }}
                   className="absolute inset-[-10%] bg-black z-20 flex items-center justify-center"
                   style={{ 
                      clipPath: 'polygon(0% 0%, 100% 0%, 100% 10%, 90% 15%, 100% 25%, 85% 35%, 100% 50%, 80% 65%, 100% 80%, 90% 90%, 100% 100%, 0% 100%)'
                   }}
                />

                {/* Glass shatter overlay on the peak */}
                <motion.div 
                   initial={{ opacity: 0, scale: 0.5 }}
                   animate={{ opacity: [0, 0, 1, 0], scale: [0.5, 0.5, 1.5, 2] }}
                   transition={{ duration: 1.6, times: [0, 0.4, 0.5, 1] }}
                   className="absolute inset-0 z-30 flex items-center justify-center"
                >
                   {[
                     { clip: 'polygon(50% 50%, 0 0, 100% 0)', x: 0, y: -400, r: 45 },
                     { clip: 'polygon(50% 50%, 100% 0, 100% 100%)', x: 400, y: 0, r: 90 },
                     { clip: 'polygon(50% 50%, 100% 100%, 0 100%)', x: 0, y: 400, r: 135 },
                     { clip: 'polygon(50% 50%, 0 100%, 0 0)', x: -400, y: 0, r: -90 },
                   ].map((shard, i) => (
                     <motion.div 
                       key={i}
                       initial={{ x: 0, y: 0, rotate: 0 }}
                       animate={{ x: shard.x, y: shard.y, rotate: shard.r }}
                       transition={{ duration: 0.8, delay: 0.5, ease: "easeOut" }}
                       className="absolute w-[150%] h-[150%] bg-white mix-blend-overlay"
                       style={{ clipPath: shard.clip }}
                     />
                   ))}
                </motion.div>
             </div>
          )}

        </div>
      )}
    </AnimatePresence>
  );
}

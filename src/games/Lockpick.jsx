import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const LEVELS = [
  { name: 'Palace Novice', tolerance: 15, picks: 5 },
  { name: 'Palace Adept', tolerance: 8, picks: 3 },
  { name: 'Palace Master', tolerance: 3, picks: 1 },
];

export default function Lockpick({ onBack }) {
  const [gameState, setGameState] = useState('menu'); // menu, playing, won, lost
  const [levelIndex, setLevelIndex] = useState(0);
  const [picksLeft, setPicksLeft] = useState(3);
  const [message, setMessage] = useState('');

  // Refs for physics engine
  const reqRef = useRef(null);
  const lockRef = useRef(null); // the DOM element to get center coords
  
  const physics = useRef({
      pickAngle: 0,
      lockAngle: 0,
      isTurning: false,
      pickHealth: 100,
      sweetSpot: 0,
      maxTurn: 0,
      shake: 0,
      broken: false,
      unlocked: false
  });

  // State just for rendering UI
  const [renderState, setRenderState] = useState({
     pickAngle: 0,
     lockAngle: 0,
     shake: 0,
     pickHealth: 100
  });

  const generateSweetSpot = () => {
      // Between -75 and 75 degrees
      return (Math.random() * 150) - 75;
  };

  const startGame = (idx) => {
      setLevelIndex(idx);
      setPicksLeft(LEVELS[idx].picks);
      resetLock();
      setGameState('playing');
      setMessage('Find the sweet spot and turn the lock!');
  };

  const resetLock = () => {
      physics.current = {
          pickAngle: 0,
          lockAngle: 0,
          isTurning: false,
          pickHealth: 100,
          sweetSpot: generateSweetSpot(),
          maxTurn: 0,
          shake: 0,
          broken: false,
          unlocked: false
      };
  };

  useEffect(() => {
     if (gameState === 'playing') {
        reqRef.current = requestAnimationFrame(gameLoop);
     }
     return () => cancelAnimationFrame(reqRef.current);
  }, [gameState]);

  const gameLoop = () => {
     const p = physics.current;
     if (p.broken || p.unlocked) {
        reqRef.current = requestAnimationFrame(gameLoop);
        return;
     }

     const level = LEVELS[levelIndex];

     if (p.isTurning) {
         // Calculate max turn if we haven't already
         const dist = Math.abs(p.pickAngle - p.sweetSpot);
         if (dist <= level.tolerance) {
             p.maxTurn = 90; // Success!
         } else {
             // The further away, the less it turns
             // E.g. dist=90 -> maxTurn=0. dist=tolerance -> maxTurn=85
             p.maxTurn = Math.max(0, 90 - ((dist - level.tolerance) * 1.5));
         }

         if (p.lockAngle < p.maxTurn) {
             p.lockAngle += 2.5; // Turn speed
             if (p.lockAngle >= 90) {
                 p.lockAngle = 90;
                 p.unlocked = true;
                 setTimeout(() => handleWin(), 500);
             }
         } else if (p.lockAngle >= p.maxTurn && !p.unlocked) {
             // Jammed!
             p.lockAngle = p.maxTurn;
             p.shake = (Math.random() - 0.5) * 5; // Shake effect
             p.pickHealth -= 1.5; // Take damage

             if (p.pickHealth <= 0) {
                 p.broken = true;
                 p.shake = 0;
                 handleBreak();
             }
         }
     } else {
         // Spring back
         if (p.lockAngle > 0) {
             p.lockAngle -= 5;
             if (p.lockAngle < 0) p.lockAngle = 0;
         }
         p.shake = 0;
     }

     // Trigger re-render for smooth 60fps
     setRenderState({
         pickAngle: p.pickAngle,
         lockAngle: p.lockAngle,
         shake: p.shake,
         pickHealth: p.pickHealth
     });

     reqRef.current = requestAnimationFrame(gameLoop);
  };

  const handleBreak = () => {
      setMessage("SNAP! The lockpick broke.");
      setPicksLeft(prev => {
          const next = prev - 1;
          if (next <= 0) {
             setTimeout(() => setGameState('lost'), 1000);
          } else {
             setTimeout(() => {
                const p = physics.current;
                p.pickAngle = 0;
                p.lockAngle = 0;
                p.pickHealth = 100;
                p.broken = false;
                p.isTurning = false;
             }, 1000);
          }
          return next;
      });
  };

  const handleWin = () => {
      setMessage("CLICK! The chest opens.");
      setTimeout(() => setGameState('won'), 1500);
  };

  // Inputs
  const handleMouseMove = (e) => {
      if (gameState !== 'playing' || physics.current.isTurning || physics.current.broken || physics.current.unlocked) return;
      if (!lockRef.current) return;

      const rect = lockRef.current.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      
      const dx = e.clientX - centerX;
      const dy = e.clientY - centerY;
      
      // Calculate angle from 12 o'clock
      let angle = Math.atan2(dx, -dy) * (180 / Math.PI);
      
      // Clamp between -90 and 90
      if (angle < -90) angle = -90;
      if (angle > 90) angle = 90;

      physics.current.pickAngle = angle;
  };

  const handleMouseDown = (e) => {
      // Allow only left click or touch
      if (e.type === 'mousedown' && e.button !== 0) return;
      if (gameState === 'playing' && !physics.current.broken && !physics.current.unlocked) {
          physics.current.isTurning = true;
      }
  };

  const handleMouseUp = () => {
      if (gameState === 'playing') {
          physics.current.isTurning = false;
      }
  };

  const handleTouchMove = (e) => {
      if (e.touches.length > 0) {
          handleMouseMove(e.touches[0]);
      }
  };

  useEffect(() => {
      window.addEventListener('mouseup', handleMouseUp);
      window.addEventListener('touchend', handleMouseUp);
      return () => {
         window.removeEventListener('mouseup', handleMouseUp);
         window.removeEventListener('touchend', handleMouseUp);
      };
  }, [gameState]);

  return (
    <div 
      className="w-full flex flex-col items-center select-none overflow-hidden touch-none relative min-h-[600px] bg-[#0a0a0a]"
      onMouseMove={handleMouseMove}
      onTouchMove={handleTouchMove}
      onMouseDown={handleMouseDown}
      onTouchStart={handleMouseDown}
      onContextMenu={e => e.preventDefault()}
    >
      <div className="w-full flex justify-between items-start max-w-4xl mx-auto mb-4 px-4 pt-4 relative z-20">
        <button 
          onClick={onBack}
          className="bg-white text-black px-4 py-1 font-black italic border-2 border-black transform -skew-x-12 shadow-[4px_4px_0_black] hover:bg-[#e50000] hover:text-white transition-colors"
        >
          ◀ RETREAT
        </button>
        {gameState === 'playing' && (
           <div className="bg-black text-white px-4 py-1 font-black border-2 border-white transform -skew-x-12 shadow-[4px_4px_0_#e50000]">
             PICKS: {picksLeft}
           </div>
        )}
      </div>

      <div className="w-[95%] max-w-4xl relative z-10 flex flex-col items-center flex-1">
        
        {/* MENU */}
        {gameState === 'menu' && (
           <div className="bg-[#111] border-4 border-[#e50000] p-8 text-center shadow-[10px_10px_0_black] mt-10 w-full max-w-md transform skew-x-2">
              <h1 className="text-4xl font-black italic text-white mb-2 drop-shadow-[2px_2px_0_#e50000] transform -skew-x-2">COGNITIVE LOCKPICK</h1>
              <p className="text-gray-400 mb-8 transform -skew-x-2 text-sm">Crack the Metaverse Chest. Find the sweet spot and turn the lock without breaking your pick!</p>
              
              <div className="flex flex-col gap-4 transform -skew-x-2">
                 {LEVELS.map((lvl, idx) => (
                    <button 
                      key={lvl.name}
                      onClick={() => startGame(idx)}
                      className="bg-white text-black text-xl font-black italic py-3 border-4 border-black hover:bg-[#e50000] hover:text-white transition-all shadow-[4px_4px_0_black] hover:-translate-y-1"
                    >
                      {lvl.name} <span className="text-sm">({lvl.picks} Picks)</span>
                    </button>
                 ))}
              </div>
           </div>
        )}

        {/* GAME SCREEN */}
        {gameState === 'playing' && (
           <div className="w-full flex flex-col items-center justify-center flex-1 relative">
              <div className="mb-8 bg-black text-white px-6 py-2 border-2 border-white font-black italic shadow-[4px_4px_0_#e50000] text-center">
                 {message}
              </div>

                {/* LOCK CONTAINER */}
              <div 
                className="relative w-64 h-64 md:w-96 md:h-96 rounded-full border-[16px] border-[#222] bg-[#111] shadow-[0_0_50px_#e50000_inset,0_0_30px_black] overflow-hidden"
                ref={lockRef}
              >
                 {/* SUCCESS FLASH */}
                 <AnimatePresence>
                    {physics.current.unlocked && (
                       <motion.div 
                          initial={{ opacity: 0 }}
                          animate={{ opacity: [1, 0] }}
                          transition={{ duration: 1 }}
                          className="absolute inset-0 bg-yellow-400 z-50 mix-blend-overlay"
                       />
                    )}
                 </AnimatePresence>

                 {/* CYLINDER (Rotates) */}
                 <div 
                   className="absolute inset-4 rounded-full border-4 border-gray-600 bg-[#1a1a1a] shadow-[inset_0_0_20px_black] flex items-center justify-center"
                   style={{ transform: `rotate(${renderState.lockAngle}deg)` }}
                 >
                    {/* Keyhole visual */}
                    <div className="w-4 h-16 bg-black rounded-full shadow-[0_0_5px_black_inset]"></div>
                    <div className="absolute w-8 h-8 bg-black rounded-full bottom-24 shadow-[0_0_5px_black_inset]"></div>

                    {/* LOCKPICK */}
                    <div 
                      className="absolute bottom-1/2 w-2 origin-bottom transition-none z-30"
                      style={{ 
                         height: '140%', 
                         transform: `rotate(${renderState.pickAngle + renderState.shake}deg)`,
                         opacity: physics.current.broken ? 0 : 1
                      }}
                    >
                       <div className="w-full h-full bg-[#00ffff] rounded-t-full shadow-[0_0_15px_#00ffff]"></div>
                    </div>
                 </div>
                 
                 {/* SNAP SPARKS */}
                 <AnimatePresence>
                    {physics.current.broken && (
                       <motion.div 
                          initial={{ scale: 0, opacity: 1 }}
                          animate={{ scale: 3, opacity: 0 }}
                          transition={{ duration: 0.5, ease: "easeOut" }}
                          className="absolute top-1/2 left-1/2 w-4 h-4 bg-white rounded-full transform -translate-x-1/2 -translate-y-1/2 shadow-[0_0_20px_#e50000]"
                          style={{ filter: 'blur(2px)' }}
                       >
                          <div className="absolute top-0 w-[200px] h-[2px] bg-white transform rotate-45 -translate-x-1/2"></div>
                          <div className="absolute top-0 w-[200px] h-[2px] bg-white transform -rotate-45 -translate-x-1/2"></div>
                       </motion.div>
                    )}
                 </AnimatePresence>

                 {/* Center Pin */}
                 <div className="absolute top-1/2 left-1/2 w-6 h-6 bg-gray-500 rounded-full transform -translate-x-1/2 -translate-y-1/2 border-2 border-black z-40"></div>
              </div>
              
              <div className="mt-12 text-gray-500 font-mono text-sm uppercase tracking-widest text-center">
                 <p className="hidden md:block">Move MOUSE to rotate pick</p>
                 <p className="block md:hidden">Tap and slide to rotate pick</p>
                 <p>Hold CLICK to turn lock</p>
              </div>
           </div>
        )}

        {/* RESULTS */}
        <AnimatePresence>
           {(gameState === 'won' || gameState === 'lost') && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm px-4"
              >
                <div className="absolute inset-0 bg-[repeating-linear-gradient(45deg,transparent,transparent_20px,rgba(229,0,0,0.1)_20px,rgba(229,0,0,0.1)_40px)] z-0"></div>
                
                <motion.div 
                  initial={{ scale: 0.5, y: 100, rotate: -5 }}
                  animate={{ scale: 1, y: 0, rotate: -2 }}
                  className="bg-white text-black p-8 md:p-12 border-8 border-black shadow-[20px_20px_0_#e50000] flex flex-col items-center max-w-lg text-center z-10"
                >
                   <h2 className="text-5xl md:text-7xl font-black italic mb-2 mt-4 tracking-tighter text-[#e50000]">
                      {gameState === 'won' ? 'UNLOCKED!' : 'FAILED!'}
                   </h2>
                   
                   <div className="w-full h-2 bg-black mb-6"></div>

                   <p className="text-black font-bold text-xl mb-8 italic">
                      {gameState === 'won' ? 'You secured the Treasure!' : 'You ran out of picks!'}
                   </p>

                   <div className="flex gap-4">
                      <button 
                        onClick={() => setGameState('menu')}
                        className="bg-[#e50000] text-white text-2xl font-black italic px-8 py-3 hover:bg-black transition-colors border-4 border-black shadow-[6px_6px_0_black] transform skew-x-[-10deg] hover:-translate-y-1 hover:shadow-[8px_8px_0_black]"
                      >
                        TRY AGAIN
                      </button>
                   </div>
                </motion.div>
              </motion.div>
           )}
        </AnimatePresence>

      </div>
    </div>
  );
}

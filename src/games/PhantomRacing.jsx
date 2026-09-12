import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const LANES = [0, 1, 2]; // 0: Left, 1: Center, 2: Right

export default function PhantomRacing({ onBack }) {
  const [gameState, setGameState] = useState('start'); // start, playing, gameover
  const [score, setScore] = useState(0);
  const [playerLane, setPlayerLane] = useState(1);
  const [obstacles, setObstacles] = useState([]);
  
  const requestRef = useRef(null);
  const lastObstacleTime = useRef(0);
  
  // Game Loop
  const gameLoop = useCallback((time) => {
    if (gameState !== 'playing') return;

    setScore(s => s + 1);

    // Spawn obstacles
    if (time - lastObstacleTime.current > 1200 - Math.min(score, 800)) { // Spawns get faster
      const newLane = Math.floor(Math.random() * 3);
      setObstacles(prev => [...prev, { id: time, lane: newLane, y: -20 }]);
      lastObstacleTime.current = time;
    }

    // Move obstacles and check collision
    setObstacles(prev => {
      let collided = false;
      const moved = prev.map(obs => {
        const newY = obs.y + 2.5 + (score / 1000); // Speed increases with score
        
        // Collision Detection
        // Player is at Y ~80 to 95 (assuming 100 is bottom)
        if (newY > 75 && newY < 95 && obs.lane === playerLane) {
          collided = true;
        }
        return { ...obs, y: newY };
      }).filter(obs => obs.y < 110); // Remove off-screen

      if (collided) {
        setGameState('gameover');
      }
      return moved;
    });

    if (gameState === 'playing') {
      requestRef.current = requestAnimationFrame(gameLoop);
    }
  }, [gameState, playerLane, score]);

  useEffect(() => {
    if (gameState === 'playing') {
      requestRef.current = requestAnimationFrame(gameLoop);
    }
    return () => cancelAnimationFrame(requestRef.current);
  }, [gameState, gameLoop]);

  const moveLeft = () => setPlayerLane(l => Math.max(0, l - 1));
  const moveRight = () => setPlayerLane(l => Math.min(2, l + 1));

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (gameState !== 'playing') return;
      if (e.code === 'ArrowLeft') moveLeft();
      if (e.code === 'ArrowRight') moveRight();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameState]);

  const startGame = () => {
    setScore(0);
    setPlayerLane(1);
    setObstacles([]);
    lastObstacleTime.current = document.timeline ? document.timeline.currentTime : performance.now();
    setGameState('playing');
  };

  return (
    <div className="w-full flex flex-col items-center">
      <div className="w-full flex justify-between items-start max-w-2xl mx-auto mb-4 px-4">
        <button 
          onClick={onBack}
          className="bg-white text-black px-4 py-1 font-black italic border-2 border-black transform -skew-x-12 shadow-[4px_4px_0_black] hover:bg-black hover:text-white transition-colors"
        >
          ◀ RETREAT
        </button>
      </div>

      <div className="w-[95%] md:w-full max-w-2xl bg-black border-4 border-white p-2 md:p-6 shadow-[10px_10px_0_#e50000] relative z-10">
        <div className="absolute -top-4 -left-2 md:-top-4 md:-left-4 bg-white text-black font-black text-xs md:text-xl px-2 md:px-4 py-1 border-2 md:border-4 border-black transform -rotate-6 z-20 whitespace-nowrap">
          MEMENTOS HIGHWAY
        </div>

        <div className="absolute top-2 right-2 md:top-4 md:right-4 text-white font-black text-sm md:text-xl z-20">
          SCORE: {Math.floor(score / 10).toString().padStart(5, '0')}
        </div>

        {/* Game Area */}
        <div className="w-full h-[50vh] min-h-[400px] border-4 border-white relative mt-8 bg-[#1a0000] overflow-hidden">
          
          {/* Road Lines (Animated) */}
          <div className="absolute inset-0 flex justify-evenly pointer-events-none">
            <div className={`w-2 h-[200%] -top-1/2 border-l-4 border-dashed border-white/30 ${gameState === 'playing' ? 'animate-scroll-down' : ''}`}></div>
            <div className={`w-2 h-[200%] -top-1/2 border-l-4 border-dashed border-white/30 ${gameState === 'playing' ? 'animate-scroll-down' : ''}`}></div>
          </div>

          {/* Player (Mona Bus abstraction) */}
          <motion.div 
            className="absolute bottom-6 w-1/3 h-16 md:h-20 flex justify-center items-end pb-2 z-10"
            animate={{ left: `${playerLane * 33.33}%` }}
            transition={{ type: 'spring', stiffness: 300, damping: 25 }}
          >
             <div className="w-12 h-16 md:w-16 md:h-20 bg-[#e50000] border-4 border-white shadow-[0_10px_20px_rgba(0,0,0,0.8)] relative">
                <div className="absolute top-2 left-1 w-3 h-3 bg-[#facc15] rounded-full"></div>
                <div className="absolute top-2 right-1 w-3 h-3 bg-[#facc15] rounded-full"></div>
                <div className="absolute bottom-2 left-2 right-2 h-4 bg-black"></div>
             </div>
          </motion.div>

          {/* Obstacles (Shadows) */}
          {obstacles.map((obs) => (
            <div 
              key={obs.id}
              className="absolute w-1/3 flex justify-center z-10"
              style={{ left: `${obs.lane * 33.33}%`, top: `${obs.y}%` }}
            >
              <div className="w-10 h-10 md:w-14 md:h-14 bg-black border-2 border-[#e50000] transform rotate-45 flex items-center justify-center">
                 <div className="w-4 h-4 bg-[#e50000] rounded-full animate-pulse"></div>
              </div>
            </div>
          ))}

          {/* Mobile Touch Controls */}
          {gameState === 'playing' && (
            <div className="absolute inset-0 flex z-30">
              <div className="flex-1" onTouchStart={moveLeft} onClick={moveLeft}></div>
              <div className="flex-1" onTouchStart={moveRight} onClick={moveRight}></div>
            </div>
          )}

          {/* States Overlays */}
          {gameState === 'start' && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/80 z-40">
              <div className="text-center">
                <p className="text-white font-black text-xl md:text-3xl italic mb-4 animate-pulse">TAP SIDES TO STEER</p>
                <button onClick={startGame} className="bg-[#e50000] text-white px-8 py-3 font-black italic border-4 border-black hover:bg-white hover:text-black transition-colors transform rotate-2">
                  START ENGINE
                </button>
              </div>
            </div>
          )}
          {gameState === 'gameover' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 z-40">
              <p className="text-[#e50000] font-black text-3xl md:text-5xl italic mb-2">CRASHED!</p>
              <p className="text-white font-bold mb-6 text-lg">Distance: {Math.floor(score / 10)}m</p>
              <button onClick={startGame} className="bg-white text-black px-8 py-3 font-black italic border-4 border-black hover:bg-[#e50000] hover:text-white transition-colors transform -rotate-2">
                RETRY
              </button>
            </div>
          )}
        </div>
        
        <div className="text-center text-gray-500 text-xs mt-4 hidden md:block">
           Use Left and Right Arrow Keys to steer
        </div>
      </div>

      <style dangerouslySetInnerHTML={{__html: `
        @keyframes scroll-down {
          0% { transform: translateY(-50%); }
          100% { transform: translateY(0); }
        }
        .animate-scroll-down {
          animation: scroll-down 0.5s linear infinite;
        }
      `}} />
    </div>
  );
}

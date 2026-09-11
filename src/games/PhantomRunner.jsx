import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';

export default function PhantomRunner({ onBack }) {
  const [gameState, setGameState] = useState('start'); // start, playing, gameover
  const [score, setScore] = useState(0);
  
  const playerRef = useRef(null);
  const obstacleRef = useRef(null);
  const requestRef = useRef(null);
  
  const [isJumping, setIsJumping] = useState(false);
  
  // Basic game loop for collision detection and scoring
  const gameLoop = () => {
    if (gameState === 'playing' && playerRef.current && obstacleRef.current) {
      const playerRect = playerRef.current.getBoundingClientRect();
      const obstacleRect = obstacleRef.current.getBoundingClientRect();

      // Check collision
      if (
        playerRect.right > obstacleRect.left &&
        playerRect.left < obstacleRect.right &&
        playerRect.bottom > obstacleRect.top
      ) {
        setGameState('gameover');
        return; // stop loop
      }
      
      setScore(s => s + 1);
      requestRef.current = requestAnimationFrame(gameLoop);
    }
  };

  useEffect(() => {
    if (gameState === 'playing') {
      requestRef.current = requestAnimationFrame(gameLoop);
    }
    return () => cancelAnimationFrame(requestRef.current);
  }, [gameState]);

  // Jump logic
  const jump = () => {
    if (gameState === 'playing' && !isJumping) {
      setIsJumping(true);
      setTimeout(() => setIsJumping(false), 500); // Jump duration matches CSS animation
    } else if (gameState === 'start' || gameState === 'gameover') {
      setScore(0);
      setGameState('playing');
    }
  };

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.code === 'Space') {
        e.preventDefault();
        jump();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameState, isJumping]);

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

      <div className="w-[95%] md:w-full max-w-3xl bg-black border-4 border-white p-4 md:p-8 shadow-[10px_10px_0_#e50000] relative z-10 overflow-hidden" onClick={jump}>
        <div className="absolute -top-4 -left-4 bg-white text-black font-black text-sm md:text-xl px-4 py-1 border-4 border-black transform -rotate-6 z-20">
          PHANTOM RUNNER
        </div>

        <div className="absolute top-4 right-4 text-white font-black text-2xl z-20">
          SCORE: {Math.floor(score / 10).toString().padStart(5, '0')}
        </div>

        {/* Game Area */}
        <div className="w-full h-64 border-b-8 border-white relative mt-12 bg-[#1a0000]">
          
          {/* Player */}
          <div 
            ref={playerRef}
            className={`absolute bottom-0 left-12 w-12 h-12 bg-white border-4 border-black z-10 ${isJumping ? 'animate-jump' : ''}`}
            style={{
              transition: 'bottom 0.2s cubic-bezier(0.4, 0, 0.2, 1)',
            }}
          >
             {/* Simple face */}
             <div className="w-full h-full relative">
                <div className="absolute top-2 left-2 w-2 h-2 bg-black"></div>
                <div className="absolute top-2 right-2 w-2 h-2 bg-black"></div>
                <div className="absolute bottom-2 left-2 w-8 h-2 bg-[#e50000]"></div>
             </div>
          </div>

          {/* Obstacle */}
          {gameState === 'playing' && (
            <div 
              ref={obstacleRef}
              className="absolute bottom-0 w-8 h-16 bg-[#e50000] border-4 border-black animate-slide-left z-10"
              style={{ right: '-2rem' }}
            >
              {/* Spike details */}
               <div className="w-full h-full bg-[repeating-linear-gradient(45deg,transparent,transparent_5px,black_5px,black_10px)] opacity-30"></div>
            </div>
          )}

          {/* Background Scenery (Mementos Rails) */}
          <div className="absolute bottom-4 w-[200%] h-1 bg-white/20 animate-slide-left" style={{ animationDuration: '3s' }}></div>
          <div className="absolute bottom-12 w-[200%] h-1 bg-white/10 animate-slide-left" style={{ animationDuration: '4s' }}></div>

          {/* States Overlays */}
          {gameState === 'start' && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/80 z-20">
              <p className="text-white font-black text-2xl md:text-4xl italic animate-pulse">PRESS SPACE TO JUMP</p>
            </div>
          )}
          {gameState === 'gameover' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 z-20">
              <p className="text-[#e50000] font-black text-3xl md:text-5xl italic mb-2">AMBUSHED!</p>
              <p className="text-white font-bold mb-4">Final Score: {Math.floor(score / 10)}</p>
              <button className="bg-white text-black px-6 py-2 font-black italic border-2 border-black hover:bg-[#e50000] hover:text-white transition-colors">
                RETRY
              </button>
            </div>
          )}
        </div>
      </div>

      <style dangerouslySetInnerHTML={{__html: `
        @keyframes jump {
          0% { bottom: 0; }
          40% { bottom: 120px; }
          50% { bottom: 130px; }
          60% { bottom: 120px; }
          100% { bottom: 0; }
        }
        .animate-jump {
          animation: jump 0.5s ease-in-out forwards;
        }
        @keyframes slide-left {
          0% { right: -2rem; }
          100% { right: 100%; }
        }
        .animate-slide-left {
          animation: slide-left 1.5s linear infinite;
        }
      `}} />
    </div>
  );
}

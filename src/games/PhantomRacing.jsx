import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';

export default function PhantomRacing({ onBack }) {
  const [gameState, setGameState] = useState('start'); // start, playing, gameover
  const [score, setScore] = useState(0);
  const [speed, setSpeed] = useState(0); // Current speed
  
  // Continuous player position 0 to 100 (percentage)
  const playerX = useRef(50);
  const [playerXState, setPlayerXState] = useState(50); 
  
  const [obstacles, setObstacles] = useState([]);
  
  const requestRef = useRef(null);
  const lastTime = useRef(0);
  const keys = useRef({ ArrowLeft: false, ArrowRight: false, ArrowUp: false, ArrowDown: false });

  // Game Loop
  const gameLoop = useCallback((time) => {
    if (gameState !== 'playing') return;

    const deltaTime = time - lastTime.current || 16;
    lastTime.current = time;

    // Handle Steering
    if (keys.current.ArrowLeft && playerX.current > 10) {
      playerX.current -= 0.05 * deltaTime;
    }
    if (keys.current.ArrowRight && playerX.current < 90) {
      playerX.current += 0.05 * deltaTime;
    }
    
    // Auto-accelerate, but allow brake
    let targetSpeed = 100 + Math.min(score / 50, 150); // Max speed 250
    if (keys.current.ArrowDown) targetSpeed = 50; // Brake
    if (keys.current.ArrowUp) targetSpeed += 50; // Boost
    
    setSpeed(prev => {
      const newSpeed = prev + (targetSpeed - prev) * 0.05;
      return newSpeed;
    });

    setPlayerXState(playerX.current);
    
    // Score increases based on speed
    setScore(s => s + (speed / 100) * (deltaTime / 16));

    // Spawn obstacles
    if (Math.random() < 0.02 + (speed / 10000)) {
      const newX = 10 + Math.random() * 80;
      setObstacles(prev => [...prev, { id: time, x: newX, y: 0, type: Math.random() > 0.8 ? 'enemy' : 'traffic' }]);
    }

    // Move obstacles and check collision
    setObstacles(prev => {
      let collided = false;
      const moved = prev.map(obs => {
        // Y moves faster based on speed
        const newY = obs.y + (speed * 0.01) * (deltaTime / 16);
        
        // Collision Detection
        // Player is at Y ~85 to 95. X is center.
        if (newY > 80 && newY < 95) {
          const xDist = Math.abs(obs.x - playerX.current);
          if (xDist < 8) { // hitbox width
            collided = true;
          }
        }
        return { ...obs, y: newY };
      }).filter(obs => obs.y < 120); // Remove off-screen

      if (collided) {
        setGameState('gameover');
      }
      return moved;
    });

    if (gameState === 'playing') {
      requestRef.current = requestAnimationFrame(gameLoop);
    }
  }, [gameState, score, speed]);

  useEffect(() => {
    if (gameState === 'playing') {
      requestRef.current = requestAnimationFrame(gameLoop);
    }
    return () => cancelAnimationFrame(requestRef.current);
  }, [gameState, gameLoop]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (keys.current.hasOwnProperty(e.code)) {
        keys.current[e.code] = true;
      }
    };
    const handleKeyUp = (e) => {
      if (keys.current.hasOwnProperty(e.code)) {
        keys.current[e.code] = false;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  // Mobile Touch Steering
  const handleTouchMove = (e) => {
    if (gameState !== 'playing') return;
    const touch = e.touches[0];
    const rect = e.currentTarget.getBoundingClientRect();
    const x = touch.clientX - rect.left;
    const percentage = (x / rect.width) * 100;
    playerX.current = Math.max(10, Math.min(90, percentage));
  };

  const startGame = () => {
    setScore(0);
    setSpeed(50);
    playerX.current = 50;
    setPlayerXState(50);
    setObstacles([]);
    lastTime.current = performance.now();
    setGameState('playing');
  };

  return (
    <div className="w-full flex flex-col items-center">
      <div className="w-full flex justify-between items-start max-w-4xl mx-auto mb-4 px-4">
        <button 
          onClick={onBack}
          className="bg-white text-black px-4 py-1 font-black italic border-2 border-black transform -skew-x-12 shadow-[4px_4px_0_black] hover:bg-black hover:text-white transition-colors"
        >
          ◀ RETREAT
        </button>
      </div>

      <div className="w-[95%] md:w-full max-w-4xl bg-black border-4 border-white p-2 md:p-6 shadow-[10px_10px_0_#e50000] relative z-10 overflow-hidden">
        <div className="absolute -top-4 -left-2 md:-top-4 md:-left-4 bg-white text-black font-black text-xs md:text-xl px-2 md:px-4 py-1 border-2 md:border-4 border-black transform -rotate-6 z-20 whitespace-nowrap">
          MEMENTOS HIGHWAY
        </div>

        <div className="absolute top-2 right-2 md:top-4 md:right-4 flex flex-col items-end z-20">
          <div className="text-white font-black text-sm md:text-2xl">
            SCORE: {Math.floor(score).toString().padStart(6, '0')}
          </div>
          <div className="text-[#e50000] font-black text-xs md:text-xl">
            {Math.floor(speed)} KM/H
          </div>
        </div>

        {/* Pseudo-3D Game Area */}
        <div 
          className="w-full h-[60vh] min-h-[400px] mt-8 bg-[#0a0000] relative"
          style={{ perspective: '800px' }}
          onTouchMove={handleTouchMove}
          onTouchStart={handleTouchMove}
        >
          
          {/* Horizon Line / Background */}
          <div className="absolute top-0 left-0 w-full h-1/3 bg-gradient-to-b from-[#3a0000] to-black z-0 border-b-2 border-[#e50000]"></div>
          
          {/* Sun / Moon */}
          <div className="absolute top-10 left-1/2 transform -translate-x-1/2 w-20 h-20 bg-[#e50000] rounded-full z-0 opacity-80 blur-[2px]"></div>

          {/* Road */}
          <div 
            className="absolute bottom-0 left-1/2 w-[150%] h-[120%] bg-[#111] border-x-[20px] border-white z-10"
            style={{ 
              transform: 'translateX(-50%) rotateX(60deg)',
              transformOrigin: 'bottom center',
            }}
          >
            {/* Moving Road Lines */}
            <div className="absolute inset-0 flex justify-center pointer-events-none">
              <div 
                className="w-4 h-full border-l-[10px] border-dashed border-white/50"
                style={{ 
                   backgroundPosition: `0 ${score * 2}px`,
                   backgroundImage: 'linear-gradient(to bottom, transparent 50%, rgba(255,255,255,0.5) 50%)',
                   backgroundSize: '100% 100px'
                }}
              ></div>
            </div>
            
            {/* Speed lines on sides */}
            <div className="absolute top-0 left-[5%] w-1 h-full bg-[#e50000]/50" style={{ backgroundPosition: `0 ${score * 3}px`, backgroundImage: 'linear-gradient(to bottom, transparent 50%, #e50000 50%)', backgroundSize: '100% 150px' }}></div>
            <div className="absolute top-0 right-[5%] w-1 h-full bg-[#e50000]/50" style={{ backgroundPosition: `0 ${score * 3}px`, backgroundImage: 'linear-gradient(to bottom, transparent 50%, #e50000 50%)', backgroundSize: '100% 150px' }}></div>
          </div>

          {/* Render Obstacles in 3D space */}
          <div className="absolute inset-0 z-20 pointer-events-none" style={{ perspective: '800px' }}>
            <div className="absolute inset-0" style={{ transform: 'rotateX(60deg)', transformOrigin: 'bottom center' }}>
              {obstacles.map((obs) => (
                <div 
                  key={obs.id}
                  className="absolute"
                  style={{ 
                    left: `${obs.x}%`, 
                    top: `${obs.y}%`,
                    transform: 'translate(-50%, -100%) rotateX(-60deg)', // Stand up facing camera
                    width: '6vw',
                    height: '6vw',
                    minWidth: '40px',
                    minHeight: '40px'
                  }}
                >
                  <div className={`w-full h-full border-4 border-black shadow-[0_10px_0_rgba(0,0,0,0.5)] flex items-center justify-center ${obs.type === 'enemy' ? 'bg-[#a30000]' : 'bg-gray-400'}`}>
                     <div className={`w-1/2 h-1/2 ${obs.type === 'enemy' ? 'bg-black rounded-full animate-pulse' : 'bg-white'}`}></div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Player Car (Mona) */}
          <div className="absolute inset-0 z-30 pointer-events-none" style={{ perspective: '800px' }}>
             <div className="absolute inset-0" style={{ transform: 'rotateX(60deg)', transformOrigin: 'bottom center' }}>
                <div 
                  className="absolute bottom-[10%]"
                  style={{ 
                    left: `${playerXState}%`,
                    transform: 'translate(-50%, 0) rotateX(-60deg)',
                    width: '8vw',
                    height: '6vw',
                    minWidth: '60px',
                    minHeight: '40px'
                  }}
                >
                   {/* Car Sprite Abstraction */}
                   <div className="w-full h-full bg-black border-4 border-white shadow-[0_20px_20px_rgba(0,0,0,0.8)] relative flex flex-col justify-end overflow-hidden">
                      {/* Tail lights */}
                      <div className="absolute top-2 left-1 w-2 h-2 md:w-3 md:h-3 bg-[#e50000] shadow-[0_0_10px_#e50000] rounded-full"></div>
                      <div className="absolute top-2 right-1 w-2 h-2 md:w-3 md:h-3 bg-[#e50000] shadow-[0_0_10px_#e50000] rounded-full"></div>
                      
                      {/* Exhaust */}
                      <div className="w-full h-1/3 bg-gray-800 flex justify-center items-center">
                        <div className="w-4 h-2 bg-yellow-400 opacity-80 blur-[2px] animate-pulse"></div>
                      </div>
                   </div>
                </div>
             </div>
          </div>

          {/* States Overlays */}
          {gameState === 'start' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 z-40">
              <p className="text-white font-black text-2xl md:text-4xl italic mb-6 animate-pulse text-center px-4">DRAG OR ARROWS TO STEER</p>
              <button onClick={startGame} className="bg-[#e50000] text-white px-8 py-4 text-xl md:text-3xl font-black italic border-4 border-black hover:bg-white hover:text-black transition-colors transform rotate-2">
                START ENGINE
              </button>
            </div>
          )}
          {gameState === 'gameover' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 z-40">
              <p className="text-[#e50000] font-black text-4xl md:text-6xl italic mb-2">CRASHED!</p>
              <p className="text-white font-bold mb-8 text-xl md:text-2xl">Distance: {Math.floor(score)}m</p>
              <button onClick={startGame} className="bg-white text-black px-8 py-3 text-xl md:text-2xl font-black italic border-4 border-black hover:bg-[#e50000] hover:text-white transition-colors transform -rotate-2">
                RETRY
              </button>
            </div>
          )}
        </div>
        
        <div className="text-center text-gray-400 text-xs mt-4 font-bold flex justify-center gap-4">
           <span>⬅️ Left/Right to Steer</span>
           <span>⬇️ Brake</span>
           <span>⬆️ Boost</span>
        </div>
      </div>
    </div>
  );
}

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';

export default function PhantomRacing({ onBack }) {
  const [gameState, setGameState] = useState('start'); 
  const [score, setScore] = useState(0);
  const [speed, setSpeed] = useState(0); 
  
  const playerX = useRef(50);
  const [playerXState, setPlayerXState] = useState(50); 
  
  const [obstacles, setObstacles] = useState([]);
  
  const requestRef = useRef(null);
  const lastTime = useRef(0);
  // Changed controls to WASD
  const keys = useRef({ KeyA: false, KeyD: false, KeyW: false, KeyS: false });

  // Game Loop
  const gameLoop = useCallback((time) => {
    if (gameState !== 'playing') return;

    const deltaTime = time - lastTime.current || 16;
    lastTime.current = time;

    const currentCurve = Math.sin(score / 300) * 0.6 + Math.cos(score / 700) * 0.4;

    // Handle Steering (A / D)
    if (keys.current.KeyA) {
      playerX.current -= 0.05 * deltaTime;
    }
    if (keys.current.KeyD) {
      playerX.current += 0.05 * deltaTime;
    }

    // Centrifugal Force
    playerX.current -= (currentCurve * (speed / 100) * 0.015) * deltaTime;

    let isOffroad = false;
    if (playerX.current < 5) {
      playerX.current = 5;
      isOffroad = true;
    }
    if (playerX.current > 95) {
      playerX.current = 95;
      isOffroad = true;
    }
    
    // Auto-accelerate, but allow brake (S) and boost (W)
    let targetSpeed = 100 + Math.min(score / 50, 200); 
    if (keys.current.KeyS) targetSpeed = 40; 
    if (keys.current.KeyW) targetSpeed += 60; 
    if (isOffroad) targetSpeed = 30; 
    
    setSpeed(prev => {
      const newSpeed = prev + (targetSpeed - prev) * 0.05;
      return newSpeed;
    });

    setPlayerXState(playerX.current);
    
    setScore(s => s + (speed / 100) * (deltaTime / 16));

    // Spawn obstacles
    if (Math.random() < 0.015 + (speed / 15000)) {
      const newX = 15 + Math.random() * 70;
      setObstacles(prev => [...prev, { id: time, x: newX, y: -20, type: Math.random() > 0.8 ? 'enemy' : 'traffic' }]);
    }

    // Move obstacles and check collision
    setObstacles(prev => {
      let collided = false;
      const moved = prev.map(obs => {
        const newY = obs.y + (speed * 0.012) * (deltaTime / 16);
        
        // Collision Detection
        if (newY > 80 && newY < 95) {
          const xDist = Math.abs(obs.x - playerX.current);
          if (xDist < 6) { 
            collided = true;
          }
        }
        return { ...obs, y: newY };
      }).filter(obs => obs.y < 120); 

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
      if (keys.current.hasOwnProperty(e.code)) keys.current[e.code] = true;
    };
    const handleKeyUp = (e) => {
      if (keys.current.hasOwnProperty(e.code)) keys.current[e.code] = false;
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  const handleTouchMove = (e) => {
    if (gameState !== 'playing') return;
    const touch = e.touches[0];
    const rect = e.currentTarget.getBoundingClientRect();
    const x = touch.clientX - rect.left;
    const percentage = (x / rect.width) * 100;
    playerX.current = percentage; 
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

  // Derive visuals
  const curve = Math.sin(score / 300) * 0.6 + Math.cos(score / 700) * 0.4;
  const skewAngle = curve * -40; 
  const xOffset = curve * -30; 
  const bgPan = curve * 20; 

  return (
    <div className="w-full flex flex-col items-center select-none">
      <div className="w-full flex justify-between items-start max-w-4xl mx-auto mb-4 px-4">
        <button 
          onClick={onBack}
          className="bg-white text-black px-4 py-1 font-black italic border-2 border-black transform -skew-x-12 shadow-[4px_4px_0_black] hover:bg-black hover:text-white transition-colors"
        >
          ◀ RETREAT
        </button>
      </div>

      <div className="w-[95%] md:w-full max-w-4xl bg-black border-4 border-white p-2 md:p-6 shadow-[10px_10px_0_#e50000] relative z-10 mt-6">
        <div className="absolute -top-6 -left-2 md:-top-6 md:-left-6 bg-white text-black font-black text-xs md:text-xl px-2 md:px-4 py-1 border-2 md:border-4 border-black transform -rotate-6 z-30 whitespace-nowrap">
          MEMENTOS HIGHWAY
        </div>

        <div className="absolute top-2 right-2 md:top-4 md:right-4 flex flex-col items-end z-30">
          <div className="text-white font-black text-sm md:text-2xl drop-shadow-md">
            SCORE: {Math.floor(score).toString().padStart(6, '0')}
          </div>
          <div className={`${speed > 200 ? 'text-[#e50000] animate-pulse' : 'text-yellow-400'} font-black text-xs md:text-xl drop-shadow-md`}>
            {Math.floor(speed)} KM/H
          </div>
        </div>

        {/* Pseudo-3D Game Area */}
        <div 
          className="w-full h-[60vh] min-h-[400px] mt-8 bg-[#87CEEB] relative overflow-hidden"
          style={{ perspective: '400px', perspectiveOrigin: '50% 40%' }} // Adjusted perspective for better depth
          onTouchMove={handleTouchMove}
          onTouchStart={handleTouchMove}
        >
          
          {/* Horizon Line / Parallax Background */}
          <div className="absolute top-0 left-[-50%] w-[200%] h-[45%] bg-gradient-to-b from-[#1a0000] to-[#4a0000] z-0 border-b-2 border-black"
               style={{ transform: `translateX(${bgPan}%)` }}>
            {/* Mountains Silhouette */}
            <div className="absolute bottom-0 left-0 w-full h-[60%] flex items-end opacity-80">
               {[...Array(30)].map((_, i) => (
                 <div key={i} className="bg-[#2a0000]" style={{ 
                    width: `${Math.random() * 8 + 4}%`, 
                    height: `${Math.random() * 100 + 20}%`,
                    clipPath: 'polygon(50% 0%, 0% 100%, 100% 100%)',
                    marginLeft: '-2%'
                 }}></div>
               ))}
            </div>
            {/* Sun / Moon */}
            <div className="absolute top-[10%] left-[60%] w-20 h-20 bg-[#facc15] rounded-full z-0 opacity-90 blur-[1px]"></div>
          </div>

          {/* Ground Plane Container */}
          <div 
            className="absolute bottom-0 left-1/2 w-[300%] h-[150%] z-10"
            style={{ 
              transform: `translateX(calc(-50% + ${xOffset}%)) rotateX(78deg) skewX(${skewAngle}deg)`,
              transformOrigin: 'bottom center',
              transition: 'transform 0.1s linear',
              transformStyle: 'preserve-3d'
            }}
          >
             {/* Grass Layer */}
             <div className="absolute inset-0 bg-[#005500]" style={{
                 backgroundPosition: `0 ${score * 4}px`,
                 backgroundImage: 'repeating-linear-gradient(0deg, #004400, #004400 40px, #005500 40px, #005500 80px)'
             }}></div>

             {/* Road Surface */}
             <div className="absolute top-0 bottom-0 left-1/2 transform -translate-x-1/2 w-[40%] bg-gray-800" style={{
                 transformStyle: 'preserve-3d',
                 backgroundPosition: `0 ${score * 4}px`,
                 backgroundImage: 'repeating-linear-gradient(0deg, #333, #333 40px, #444 40px, #444 80px)'
             }}>
                 
                 {/* Center Line */}
                 <div className="absolute top-0 bottom-0 left-1/2 transform -translate-x-1/2 w-4" style={{
                    backgroundPosition: `0 ${score * 4}px`,
                    backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 40px, rgba(255,255,255,0.7) 40px, rgba(255,255,255,0.7) 80px)'
                 }}></div>

                 {/* Left Rumble Strip */}
                 <div className="absolute top-0 bottom-0 left-[-20px] w-[20px]" style={{
                    backgroundPosition: `0 ${score * 4}px`,
                    backgroundImage: 'repeating-linear-gradient(0deg, #e50000, #e50000 40px, white 40px, white 80px)'
                 }}></div>
                 
                 {/* Right Rumble Strip */}
                 <div className="absolute top-0 bottom-0 right-[-20px] w-[20px]" style={{
                    backgroundPosition: `0 ${score * 4}px`,
                    backgroundImage: 'repeating-linear-gradient(0deg, #e50000, #e50000 40px, white 40px, white 80px)'
                 }}></div>

                {/* Obstacles */}
                {obstacles.map((obs) => (
                  <div 
                    key={obs.id}
                    className="absolute"
                    style={{ left: `${obs.x}%`, top: `${obs.y}%`, width: '10%', height: '10%', transformStyle: 'preserve-3d' }}
                  >
                    <div className="w-full h-full relative" style={{ transform: `translate(-50%, -100%) skewX(${-skewAngle}deg) rotateX(-78deg)`, transformOrigin: 'bottom center' }}>
                       {/* Enemy Car Sprite */}
                       <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-[100px] h-[60px] md:w-[150px] md:h-[90px] flex flex-col justify-end items-center">
                          <div className="absolute bottom-0 left-0 w-4 h-8 bg-black rounded-sm"></div>
                          <div className="absolute bottom-0 right-0 w-4 h-8 bg-black rounded-sm"></div>
                          <div className={`w-full h-[80%] rounded-t-lg relative border-2 border-black ${obs.type === 'enemy' ? 'bg-[#ff0055]' : 'bg-blue-600'}`}>
                             <div className="absolute top-1 left-1/2 transform -translate-x-1/2 w-[70%] h-[40%] bg-black rounded-t-sm border border-gray-700"></div>
                             <div className="absolute bottom-2 left-2 w-4 h-3 bg-red-500 rounded-sm"></div>
                             <div className="absolute bottom-2 right-2 w-4 h-3 bg-red-500 rounded-sm"></div>
                             <div className="absolute bottom-1 left-1/2 transform -translate-x-1/2 w-6 h-3 bg-white border border-gray-400"></div>
                          </div>
                       </div>
                    </div>
                  </div>
                ))}

                {/* Player Car (Top Racer style Ferrari rear view) */}
                <div 
                  className="absolute bottom-[10%]"
                  style={{ left: `${playerXState}%`, width: '10%', height: '10%', transformStyle: 'preserve-3d' }}
                >
                   <div className="w-full h-full relative" style={{ transform: `translate(-50%, -100%) skewX(${-skewAngle}deg) rotateX(-78deg)`, transformOrigin: 'bottom center' }}>
                      <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-[120px] h-[70px] md:w-[180px] md:h-[100px] flex flex-col justify-end items-center">
                         <div className="absolute bottom-0 left-1 w-5 h-8 md:w-7 md:h-12 bg-black rounded-md border border-gray-800"></div>
                         <div className="absolute bottom-0 right-1 w-5 h-8 md:w-7 md:h-12 bg-black rounded-md border border-gray-800"></div>
                         
                         <div className="w-[95%] h-[85%] bg-[#e50000] rounded-t-[1.5rem] relative shadow-[0_10px_30px_rgba(0,0,0,0.8)] border-x-4 border-t-4 border-[#990000]">
                            <div className="absolute top-2 left-1/2 transform -translate-x-1/2 w-[75%] h-[45%] bg-gradient-to-b from-[#111] to-black rounded-t-[1rem] border-2 border-[#550000] flex justify-around p-1">
                                <div className="w-[45%] h-full bg-white/10 rounded-tl-md"></div>
                                <div className="w-[45%] h-full bg-white/10 rounded-tr-md"></div>
                            </div>
                            
                            <div className="absolute bottom-3 left-2 w-5 h-5 md:w-6 md:h-6 bg-[#ff3333] rounded-full border-2 border-[#660000] shadow-[0_0_15px_red]"></div>
                            <div className="absolute bottom-3 right-2 w-5 h-5 md:w-6 md:h-6 bg-[#ff3333] rounded-full border-2 border-[#660000] shadow-[0_0_15px_red]"></div>
                            
                            <div className="absolute bottom-2 left-1/2 transform -translate-x-1/2 w-10 h-4 bg-yellow-400 border border-black flex items-center justify-center font-black text-[8px]">
                              TOP
                            </div>
                            
                            <div className={`absolute -bottom-3 left-4 w-3 h-6 bg-orange-400 rounded-b-full blur-[2px] ${keys.current.KeyW ? 'opacity-100 animate-pulse' : 'opacity-0'}`}></div>
                            <div className={`absolute -bottom-3 right-4 w-3 h-6 bg-orange-400 rounded-b-full blur-[2px] ${keys.current.KeyW ? 'opacity-100 animate-pulse' : 'opacity-0'}`}></div>
                         </div>
                      </div>
                   </div>
                </div>

             </div>
          </div>

          {/* Hit Flash Overlay */}
          {gameState === 'gameover' && <div className="absolute inset-0 bg-white opacity-50 z-40 animate-ping pointer-events-none"></div>}

          {/* States Overlays */}
          {gameState === 'start' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 z-50">
              <p className="text-white font-black text-2xl md:text-4xl italic mb-6 animate-pulse text-center px-4">DRAG OR USE W-A-S-D</p>
              <button onClick={startGame} className="bg-[#e50000] text-white px-8 py-4 text-xl md:text-3xl font-black italic border-4 border-black hover:bg-white hover:text-black transition-colors transform rotate-2">
                START ENGINE
              </button>
            </div>
          )}
          {gameState === 'gameover' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 z-50">
              <p className="text-[#e50000] font-black text-4xl md:text-6xl italic mb-2">CRASHED!</p>
              <p className="text-white font-bold mb-8 text-xl md:text-2xl">Distance: {Math.floor(score)}m</p>
              <button onClick={startGame} className="bg-white text-black px-8 py-3 text-xl md:text-2xl font-black italic border-4 border-black hover:bg-[#e50000] hover:text-white transition-colors transform -rotate-2">
                RETRY
              </button>
            </div>
          )}
        </div>
        
        <div className="text-center text-gray-400 text-xs mt-4 font-bold flex justify-center gap-4">
           <span>A/D: Steer</span>
           <span>S: Brake</span>
           <span>W: Boost</span>
        </div>
      </div>
    </div>
  );
}

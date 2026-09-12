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
  const keys = useRef({ ArrowLeft: false, ArrowRight: false, ArrowUp: false, ArrowDown: false });

  // Game Loop
  const gameLoop = useCallback((time) => {
    if (gameState !== 'playing') return;

    const deltaTime = time - lastTime.current || 16;
    lastTime.current = time;

    // Calculate current curve based on score (distance)
    // Blend two sine waves for unpredictable corners
    const currentCurve = Math.sin(score / 300) * 0.6 + Math.cos(score / 700) * 0.4;

    // Handle Steering
    if (keys.current.ArrowLeft) {
      playerX.current -= 0.05 * deltaTime;
    }
    if (keys.current.ArrowRight) {
      playerX.current += 0.05 * deltaTime;
    }

    // Centrifugal Force (pushes car outside the curve based on speed)
    playerX.current -= (currentCurve * (speed / 100) * 0.015) * deltaTime;

    // Clamp player to track (if they go off-road, drastically reduce speed)
    let isOffroad = false;
    if (playerX.current < 5) {
      playerX.current = 5;
      isOffroad = true;
    }
    if (playerX.current > 95) {
      playerX.current = 95;
      isOffroad = true;
    }
    
    // Auto-accelerate, but allow brake
    let targetSpeed = 100 + Math.min(score / 50, 200); // Max speed 300
    if (keys.current.ArrowDown) targetSpeed = 40; // Brake
    if (keys.current.ArrowUp) targetSpeed += 60; // Boost
    if (isOffroad) targetSpeed = 30; // Grass penalty
    
    setSpeed(prev => {
      const newSpeed = prev + (targetSpeed - prev) * 0.05;
      return newSpeed;
    });

    setPlayerXState(playerX.current);
    
    // Score increases based on speed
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
    playerX.current = percentage; // Direct 1:1 control on mobile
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

  // Derive visuals from game state
  const curve = Math.sin(score / 300) * 0.6 + Math.cos(score / 700) * 0.4;
  const skewAngle = curve * -40; // Max 40deg skew
  const xOffset = curve * -30; // Max 30% pan
  const bgPan = curve * 20; // Background pans opposite to curve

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
          className="w-full h-[60vh] min-h-[400px] mt-8 bg-[#0a0000] relative overflow-hidden"
          style={{ perspective: '600px' }}
          onTouchMove={handleTouchMove}
          onTouchStart={handleTouchMove}
        >
          
          {/* Horizon Line / Parallax Background */}
          <div className="absolute top-0 left-[-50%] w-[200%] h-1/3 bg-gradient-to-b from-[#3a0000] to-black z-0 border-b-4 border-[#e50000]"
               style={{ transform: `translateX(${bgPan}%)` }}>
            {/* City Silhouette */}
            <div className="absolute bottom-0 left-0 w-full h-1/2 flex items-end opacity-50">
               {[...Array(20)].map((_, i) => (
                 <div key={i} className="bg-[#e50000]" style={{ 
                    width: `${Math.random() * 5 + 2}%`, 
                    height: `${Math.random() * 80 + 20}%`,
                    marginRight: '1%'
                 }}></div>
               ))}
            </div>
            {/* Sun / Moon */}
            <div className="absolute top-4 left-[60%] w-16 h-16 bg-[#facc15] rounded-full z-0 opacity-80 blur-[2px]"></div>
          </div>

          {/* Road Container (Where the magic happens) */}
          <div 
            className="absolute bottom-0 left-1/2 w-[200%] h-[150%] z-10"
            style={{ 
              transform: `translateX(calc(-50% + ${xOffset}%)) rotateX(75deg) skewX(${skewAngle}deg)`,
              transformOrigin: 'bottom center',
              transition: 'transform 0.1s linear',
              transformStyle: 'preserve-3d'
            }}
          >
            {/* The Road Surface */}
            <div className="absolute inset-0 bg-[#111] border-x-[40px] border-green-800/30" style={{ transformStyle: 'preserve-3d' }}>
              
              {/* Scrolling Road Texture */}
              <div className="absolute inset-0 opacity-20" style={{ 
                  backgroundPosition: `0 ${score * 4}px`,
                  backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 100px, #fff 100px, #fff 200px)'
              }}></div>

              {/* Center Dashed Line */}
              <div className="absolute inset-0 flex justify-center pointer-events-none">
                <div 
                  className="w-8 h-full border-l-[20px] border-dashed border-white"
                  style={{ backgroundPosition: `0 ${score * 4}px`, backgroundImage: 'linear-gradient(to bottom, transparent 50%, rgba(255,255,255,0.8) 50%)', backgroundSize: '100% 200px' }}
                ></div>
              </div>
              
              {/* Edge Lines */}
              <div className="absolute top-0 left-[2%] w-4 h-full bg-[#e50000]" style={{ backgroundPosition: `0 ${score * 4}px`, backgroundImage: 'repeating-linear-gradient(0deg, #e50000, #e50000 100px, white 100px, white 200px)' }}></div>
              <div className="absolute top-0 right-[2%] w-4 h-full bg-[#e50000]" style={{ backgroundPosition: `0 ${score * 4}px`, backgroundImage: 'repeating-linear-gradient(0deg, #e50000, #e50000 100px, white 100px, white 200px)' }}></div>

              {/* Obstacles (Nested so they follow the curve) */}
              {obstacles.map((obs) => (
                <div 
                  key={obs.id}
                  className="absolute"
                  style={{ left: `${obs.x}%`, top: `${obs.y}%`, width: '10%', height: '10%', transformStyle: 'preserve-3d' }}
                >
                  {/* Un-skew and un-rotate the sprite so it stands up and faces the camera correctly */}
                  <div className="w-full h-full relative" style={{ transform: `translate(-50%, -100%) skewX(${-skewAngle}deg) rotateX(-75deg)`, transformOrigin: 'bottom center' }}>
                     {/* Enemy Car Sprite */}
                     <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-[80px] h-[50px] md:w-[120px] md:h-[70px] flex flex-col justify-end items-center">
                        {/* Tires */}
                        <div className="absolute bottom-0 left-0 w-3 h-5 bg-black rounded-sm"></div>
                        <div className="absolute bottom-0 right-0 w-3 h-5 bg-black rounded-sm"></div>
                        
                        {/* Car Body */}
                        <div className={`w-full h-[80%] rounded-t-lg relative ${obs.type === 'enemy' ? 'bg-[#ff0055]' : 'bg-gray-400'}`}>
                           {/* Rear window */}
                           <div className="absolute top-1 left-1/2 transform -translate-x-1/2 w-[70%] h-[40%] bg-[#111] rounded-t-sm"></div>
                           {/* Tail lights */}
                           <div className="absolute bottom-2 left-2 w-3 h-2 bg-red-800 rounded-sm"></div>
                           <div className="absolute bottom-2 right-2 w-3 h-2 bg-red-800 rounded-sm"></div>
                           {/* License plate */}
                           <div className="absolute bottom-1 left-1/2 transform -translate-x-1/2 w-4 h-2 bg-white"></div>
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
                 {/* Un-skew and un-rotate */}
                 <div className="w-full h-full relative" style={{ transform: `translate(-50%, -100%) skewX(${-skewAngle}deg) rotateX(-75deg)`, transformOrigin: 'bottom center' }}>
                    <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-[100px] h-[60px] md:w-[140px] md:h-[80px] flex flex-col justify-end items-center">
                       {/* Left Tire */}
                       <div className="absolute bottom-0 left-1 w-4 h-6 md:w-5 md:h-8 bg-black rounded-md"></div>
                       {/* Right Tire */}
                       <div className="absolute bottom-0 right-1 w-4 h-6 md:w-5 md:h-8 bg-black rounded-md"></div>
                       
                       {/* Main Body (Red Ferrari-like) */}
                       <div className="w-[90%] h-[85%] bg-[#e50000] rounded-t-2xl relative shadow-[0_10px_20px_rgba(0,0,0,0.5)]">
                          {/* Rear Window */}
                          <div className="absolute top-2 left-1/2 transform -translate-x-1/2 w-[70%] h-[40%] bg-gradient-to-b from-blue-900 to-black rounded-t-xl border-2 border-[#b30000]"></div>
                          
                          {/* Tail Lights */}
                          <div className="absolute bottom-3 left-2 w-4 h-4 md:w-5 md:h-5 bg-red-500 rounded-full border-2 border-red-900 shadow-[0_0_10px_red]"></div>
                          <div className="absolute bottom-3 right-2 w-4 h-4 md:w-5 md:h-5 bg-red-500 rounded-full border-2 border-red-900 shadow-[0_0_10px_red]"></div>
                          
                          {/* License Plate */}
                          <div className="absolute bottom-2 left-1/2 transform -translate-x-1/2 w-8 h-3 bg-yellow-400 border border-black flex items-center justify-center">
                            <div className="w-6 h-1 bg-black"></div>
                          </div>
                          
                          {/* Exhaust Flames (if boosting) */}
                          <div className={`absolute -bottom-2 left-3 w-2 h-4 bg-orange-400 rounded-b-full blur-[1px] ${keys.current.ArrowUp ? 'opacity-100 animate-pulse' : 'opacity-0'}`}></div>
                          <div className={`absolute -bottom-2 right-3 w-2 h-4 bg-orange-400 rounded-b-full blur-[1px] ${keys.current.ArrowUp ? 'opacity-100 animate-pulse' : 'opacity-0'}`}></div>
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
              <p className="text-white font-black text-2xl md:text-4xl italic mb-6 animate-pulse text-center px-4">DRAG OR ARROWS TO STEER</p>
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
           <span>⬅️ Left/Right to Steer</span>
           <span>⬇️ Brake</span>
           <span>⬆️ Boost</span>
        </div>
      </div>
    </div>
  );
}

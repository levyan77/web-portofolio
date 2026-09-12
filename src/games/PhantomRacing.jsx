import React, { useState, useEffect, useRef, useCallback } from 'react';

const MAX_OBSTACLES = 10;

export default function PhantomRacing({ onBack }) {
  const [gameState, setGameState] = useState('start'); 
  
  // High-frequency game data (No React State)
  const score = useRef(0);
  const speed = useRef(0);
  const playerX = useRef(50);
  const obstacles = useRef(Array(MAX_OBSTACLES).fill().map(() => ({ active: false, x: 0, y: 0, speed: 0, type: 'traffic', lane: 0 })));
  
  // DOM Refs
  const scoreTextRef = useRef(null);
  const speedTextRef = useRef(null);
  const rpmBarRef = useRef(null);
  const roadRef = useRef(null);
  const playerRef = useRef(null);
  const bgRef = useRef(null);
  const speedLinesRef = useRef(null);
  const obstacleRefs = useRef([]);
  const flameLRef = useRef(null);
  const flameRRef = useRef(null);
  
  // Core Systems
  const requestRef = useRef(null);
  const lastTime = useRef(0);
  const keys = useRef({ KeyA: false, KeyD: false, KeyW: false, KeyS: false });

  // Game Loop
  const gameLoop = useCallback((time) => {
    if (gameState !== 'playing') return;

    const deltaTime = time - lastTime.current || 16;
    lastTime.current = time;

    // 1. Math & Physics
    const currentScore = score.current;
    const currentSpeed = speed.current;
    
    // Curving & Hills
    const currentCurve = Math.sin(currentScore / 300) * 0.6 + Math.cos(currentScore / 700) * 0.4;
    const hillCurve = Math.sin(currentScore / 450) * 0.5 + Math.cos(currentScore / 800) * 0.3;
    const pitch = 75 + (hillCurve * 8);

    // Steering
    let steerTilt = 0;
    if (keys.current.KeyA) { playerX.current -= 0.08 * deltaTime; steerTilt = -10; }
    if (keys.current.KeyD) { playerX.current += 0.08 * deltaTime; steerTilt = 10; }

    // Centrifugal Force
    playerX.current -= (currentCurve * (currentSpeed / 100) * 0.02) * deltaTime;

    // Offroad Logic (Clamping within the road surface 5% to 95%)
    let isOffroad = false;
    if (playerX.current < 5) { playerX.current = 5; isOffroad = true; }
    if (playerX.current > 95) { playerX.current = 95; isOffroad = true; }
    
    // Acceleration
    let targetSpeed = 100 + Math.min(currentScore / 50, 200); 
    if (keys.current.KeyS) targetSpeed = 50; 
    if (keys.current.KeyW) targetSpeed += 120; // Nitro!
    if (isOffroad) targetSpeed = 40; // Grass slows you down heavily
    
    speed.current = currentSpeed + (targetSpeed - currentSpeed) * 0.05;
    score.current = currentScore + (speed.current / 100) * (deltaTime / 16);

    // Camera Shake (Offroad)
    let shakeX = 0;
    let shakeY = 0;
    if (isOffroad && speed.current > 30) {
      shakeX = (Math.random() - 0.5) * 8;
      shakeY = (Math.random() - 0.5) * 8;
    }

    // 2. Obstacle Management
    if (Math.random() < 0.025 + (speed.current / 15000)) {
      const inactiveIdx = obstacles.current.findIndex(o => !o.active);
      if (inactiveIdx !== -1) {
        const lanes = [20, 40, 60, 80];
        const chosenLane = lanes[Math.floor(Math.random() * lanes.length)];
        
        const isLaneOccupied = obstacles.current.some(o => o.active && Math.abs(o.x - chosenLane) < 10 && o.y < 30);
        
        if (!isLaneOccupied) {
           obstacles.current[inactiveIdx] = {
             active: true,
             x: chosenLane,
             y: -30, 
             speed: 90 + Math.random() * 50, // 90 - 140 KM/H traffic
             type: Math.random() > 0.8 ? 'enemy' : 'traffic',
             lane: chosenLane
           };
        }
      }
    }

    let collided = false;
    
    // Move & Collide
    obstacles.current.forEach((obs) => {
      if (!obs.active) return;
      
      const relativeSpeed = speed.current - obs.speed;
      obs.y += (relativeSpeed * 0.012) * (deltaTime / 16);
      
      // Collision bounding box
      if (obs.y > 82 && obs.y < 93) {
        if (Math.abs(obs.x - playerX.current) < 8) collided = true;
      }
      
      if (obs.y > 130 || obs.y < -100) obs.active = false;
    });

    if (collided) {
      setGameState('gameover');
      return;
    }

    // 3. Render
    if (scoreTextRef.current) scoreTextRef.current.innerText = Math.floor(score.current).toString().padStart(6, '0');
    if (speedTextRef.current) speedTextRef.current.innerText = `${Math.floor(speed.current)} KM/H`;
    
    // RPM Bar Width based on speed (max 350)
    if (rpmBarRef.current) {
       const rpmPct = Math.min(100, (speed.current / 350) * 100);
       rpmBarRef.current.style.width = `${rpmPct}%`;
       rpmBarRef.current.style.backgroundColor = rpmPct > 85 ? '#ff0000' : '#ffff00';
    }

    const skewAngle = currentCurve * -45; 
    
    // Background parallax
    const bgPanX = currentCurve * 25; 
    const bgPanY = hillCurve * 15; 

    if (roadRef.current) {
      // FIX: Removed xOffset from road translation so the bottom center ALWAYS stays locked on screen!
      roadRef.current.style.transform = `translateX(calc(-50% + ${shakeX}px)) translateY(${shakeY}px) rotateX(${pitch}deg) skewX(${skewAngle}deg)`;
      
      const texturePan = score.current * 5;
      const roadSurface = roadRef.current.children[1];
      if (roadSurface) {
         roadSurface.style.backgroundPosition = `0 ${texturePan}px`;
         roadSurface.children[0].style.backgroundPosition = `0 ${texturePan}px`;
         roadSurface.children[1].style.backgroundPosition = `0 ${texturePan}px`;
         roadSurface.children[2].style.backgroundPosition = `0 ${texturePan}px`;
      }
      roadRef.current.children[0].style.backgroundPosition = `0 ${texturePan}px`;
    }

    if (bgRef.current) bgRef.current.style.transform = `translate(${bgPanX}%, ${bgPanY}%)`;
    
    if (playerRef.current) {
       playerRef.current.style.left = `${playerX.current}%`;
       // Add shake to car itself if offroad
       const carShakeY = isOffroad ? (Math.random() - 0.5) * 5 : 0;
       playerRef.current.children[0].style.transform = `translate(-50%, calc(-100% + ${carShakeY}px)) skewX(${-skewAngle}deg) rotateX(-${pitch}deg) rotateZ(${steerTilt}deg)`;
    }

    if (flameLRef.current) flameLRef.current.style.opacity = keys.current.KeyW ? '1' : '0';
    if (flameRRef.current) flameRRef.current.style.opacity = keys.current.KeyW ? '1' : '0';

    // Speed Lines Effect
    if (speedLinesRef.current) {
      speedLinesRef.current.style.opacity = keys.current.KeyW && speed.current > 180 ? '0.7' : '0';
    }

    // Update Obstacles DOM
    obstacles.current.forEach((obs, idx) => {
      const el = obstacleRefs.current[idx];
      if (!el) return;
      if (obs.active) {
        el.style.display = 'block';
        el.style.left = `${obs.x}%`;
        el.style.top = `${obs.y}%`;
        
        const depthScale = Math.max(0.2, (obs.y + 30) / 100); 
        el.children[0].style.transform = `translate(-50%, -100%) skewX(${-skewAngle}deg) rotateX(-${pitch}deg) scale(${1 + (depthScale * 0.2)})`;
        
        const body = el.children[0].children[0].children[2];
        if (body) {
           body.style.backgroundColor = obs.type === 'enemy' ? '#ff0055' : '#1e3a8a';
        }
      } else {
        el.style.display = 'none';
      }
    });

    requestRef.current = requestAnimationFrame(gameLoop);
  }, [gameState]);

  useEffect(() => {
    if (gameState === 'playing') {
      requestRef.current = requestAnimationFrame(gameLoop);
    }
    return () => cancelAnimationFrame(requestRef.current);
  }, [gameState, gameLoop]);

  useEffect(() => {
    const handleKeyDown = (e) => { if (keys.current.hasOwnProperty(e.code)) keys.current[e.code] = true; };
    const handleKeyUp = (e) => { if (keys.current.hasOwnProperty(e.code)) keys.current[e.code] = false; };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => { window.removeEventListener('keydown', handleKeyDown); window.removeEventListener('keyup', handleKeyUp); };
  }, []);

  const handleTouchMove = (e) => {
    if (gameState !== 'playing') return;
    const touch = e.touches[0];
    const rect = e.currentTarget.getBoundingClientRect();
    const x = touch.clientX - rect.left;
    // Map touch X to the center of the road
    playerX.current = Math.max(5, Math.min(95, (x / rect.width) * 100)); 
  };

  const startGame = () => {
    score.current = 0;
    speed.current = 50;
    playerX.current = 50;
    obstacles.current.forEach(o => o.active = false);
    
    if (scoreTextRef.current) scoreTextRef.current.innerText = "000000";
    if (speedTextRef.current) speedTextRef.current.innerText = "50 KM/H";
    if (playerRef.current) playerRef.current.style.left = "50%";
    
    lastTime.current = performance.now();
    setGameState('playing');
  };

  return (
    <div className="w-full flex flex-col items-center select-none">
      <div className="w-full flex justify-between items-start max-w-4xl mx-auto mb-4 px-4">
        <button onClick={onBack} className="bg-white text-black px-4 py-1 font-black italic border-2 border-black transform -skew-x-12 shadow-[4px_4px_0_black] hover:bg-black hover:text-white transition-colors">
          ◀ RETREAT
        </button>
      </div>

      <div className="w-[95%] md:w-full max-w-4xl bg-black border-4 border-white p-2 md:p-6 shadow-[10px_10px_0_#e50000] relative z-10 mt-6">
        <div className="absolute -top-6 -left-2 md:-top-6 md:-left-6 bg-white text-black font-black text-xs md:text-xl px-2 md:px-4 py-1 border-2 md:border-4 border-black transform -rotate-6 z-30 whitespace-nowrap">
          MEMENTOS HIGHWAY
        </div>

        {/* Pseudo-3D Game Area */}
        <div 
          className="w-full h-[50vh] md:h-[60vh] min-h-[300px] md:min-h-[400px] mt-4 bg-[#87CEEB] relative overflow-hidden border-b-[8px] border-black"
          style={{ perspective: '500px', perspectiveOrigin: '50% 40%' }}
          onTouchMove={handleTouchMove}
          onTouchStart={handleTouchMove}
        >
          {/* Background / Sky */}
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <div ref={bgRef} className="absolute top-[-10%] left-[-50%] w-[200%] h-[60%] bg-gradient-to-b from-[#1a0000] to-[#4a0000] z-0 border-b-2 border-black" style={{ willChange: 'transform' }}>
              <div className="absolute bottom-0 left-0 w-full h-[60%] flex items-end opacity-80">
                 {[...Array(30)].map((_, i) => (
                   <div key={i} className="bg-[#2a0000]" style={{ width: `${(i%5)+4}%`, height: `${(i*13)%80 + 20}%`, clipPath: 'polygon(50% 0%, 0% 100%, 100% 100%)', marginLeft: '-2%' }}></div>
                 ))}
              </div>
              <div className="absolute top-[10%] left-[60%] w-20 h-20 bg-[#facc15] rounded-full z-0 opacity-90 blur-[1px]"></div>
            </div>
          </div>

          {/* Speed Lines (Nitro Effect) */}
          <div ref={speedLinesRef} className="absolute inset-0 pointer-events-none z-20 opacity-0 transition-opacity duration-300">
             <div className="absolute inset-0 flex justify-between px-10">
                {[...Array(10)].map((_, i) => (
                   <div key={i} className="w-1 h-full bg-white opacity-40 transform italic" style={{ animation: `dash ${0.2 + Math.random()*0.3}s linear infinite` }}></div>
                ))}
             </div>
             <style>{`@keyframes dash { 0% { transform: translateY(-100%); } 100% { transform: translateY(100%); } }`}</style>
          </div>

          {/* Ground Plane */}
          <div ref={roadRef} className="absolute bottom-0 left-1/2 w-[300%] h-[150%] z-10" style={{ transformOrigin: 'bottom center', transformStyle: 'preserve-3d', willChange: 'transform' }}>
             
             {/* Grass */}
             <div className="absolute inset-0 bg-[#005500]" style={{ backgroundImage: 'repeating-linear-gradient(0deg, #004400, #004400 40px, #005500 40px, #005500 80px)' }}></div>

             {/* Road Surface */}
             <div className="absolute top-0 bottom-0 left-1/2 transform -translate-x-1/2 w-[40%] bg-gray-800" style={{ transformStyle: 'preserve-3d', backgroundImage: 'repeating-linear-gradient(0deg, #333, #333 40px, #444 40px, #444 80px)', willChange: 'background-position' }}>
                 <div className="absolute top-0 bottom-0 left-1/2 transform -translate-x-1/2 w-4" style={{ backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 40px, rgba(255,255,255,0.7) 40px, rgba(255,255,255,0.7) 80px)' }}></div>
                 <div className="absolute top-0 bottom-0 left-[-20px] w-[20px]" style={{ backgroundImage: 'repeating-linear-gradient(0deg, #e50000, #e50000 40px, white 40px, white 80px)' }}></div>
                 <div className="absolute top-0 bottom-0 right-[-20px] w-[20px]" style={{ backgroundImage: 'repeating-linear-gradient(0deg, #e50000, #e50000 40px, white 40px, white 80px)' }}></div>

                {/* Obstacle Pool */}
                {obstacles.current.map((_, i) => (
                  <div key={`obs-${i}`} ref={el => obstacleRefs.current[i] = el} className="absolute hidden" style={{ width: '10%', height: '10%', transformStyle: 'preserve-3d', willChange: 'transform' }}>
                    <div className="w-full h-full relative" style={{ transformOrigin: 'bottom center' }}>
                       <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-[80px] h-[50px] md:w-[150px] md:h-[90px] flex flex-col justify-end items-center">
                          <div className="absolute bottom-0 left-0 w-4 h-8 bg-black rounded-sm"></div>
                          <div className="absolute bottom-0 right-0 w-4 h-8 bg-black rounded-sm"></div>
                          <div className="w-full h-[80%] rounded-t-lg relative border-2 border-black bg-blue-600">
                             <div className="absolute top-1 left-1/2 transform -translate-x-1/2 w-[70%] h-[40%] bg-black rounded-t-sm border border-gray-700"></div>
                             <div className="absolute bottom-2 left-2 w-4 h-3 bg-red-500 rounded-sm"></div>
                             <div className="absolute bottom-2 right-2 w-4 h-3 bg-red-500 rounded-sm"></div>
                             <div className="absolute bottom-1 left-1/2 transform -translate-x-1/2 w-6 h-3 bg-white border border-gray-400"></div>
                          </div>
                       </div>
                    </div>
                  </div>
                ))}

                {/* Player Car */}
                <div ref={playerRef} className="absolute bottom-[20%]" style={{ width: '10%', height: '10%', transformStyle: 'preserve-3d', zIndex: 50, willChange: 'transform, left' }}>
                   <div className="w-full h-full relative transition-transform duration-75" style={{ transformOrigin: 'bottom center' }}>
                      <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 w-[100px] h-[60px] md:w-[180px] md:h-[100px] flex flex-col justify-end items-center">
                         <div className="absolute bottom-0 left-1 w-5 h-8 md:w-7 md:h-12 bg-black rounded-md border border-gray-800"></div>
                         <div className="absolute bottom-0 right-1 w-5 h-8 md:w-7 md:h-12 bg-black rounded-md border border-gray-800"></div>
                         <div className="w-[95%] h-[85%] bg-[#e50000] rounded-t-[1.5rem] relative shadow-[0_10px_30px_rgba(0,0,0,0.8)] border-x-4 border-t-4 border-[#990000]">
                            <div className="absolute top-2 left-1/2 transform -translate-x-1/2 w-[75%] h-[45%] bg-gradient-to-b from-[#111] to-black rounded-t-[1rem] border-2 border-[#550000] flex justify-around p-1">
                                <div className="w-[45%] h-full bg-white/10 rounded-tl-md"></div>
                                <div className="w-[45%] h-full bg-white/10 rounded-tr-md"></div>
                            </div>
                            <div className="absolute bottom-3 left-2 w-4 h-4 md:w-6 md:h-6 bg-[#ff3333] rounded-full border-2 border-[#660000] shadow-[0_0_15px_red]"></div>
                            <div className="absolute bottom-3 right-2 w-4 h-4 md:w-6 md:h-6 bg-[#ff3333] rounded-full border-2 border-[#660000] shadow-[0_0_15px_red]"></div>
                            <div className="absolute bottom-2 left-1/2 transform -translate-x-1/2 w-8 h-3 md:w-10 md:h-4 bg-yellow-400 border border-black flex items-center justify-center font-black text-[6px] md:text-[8px]">TOP</div>
                            
                            <div ref={flameLRef} className="absolute -bottom-3 left-4 w-3 h-6 bg-orange-400 rounded-b-full blur-[2px] opacity-0 animate-pulse transition-opacity"></div>
                            <div ref={flameRRef} className="absolute -bottom-3 right-4 w-3 h-6 bg-orange-400 rounded-b-full blur-[2px] opacity-0 animate-pulse transition-opacity"></div>
                         </div>
                      </div>
                   </div>
                </div>

             </div>
          </div>

          {/* Hit Flash / Game Over States */}
          {gameState === 'gameover' && <div className="absolute inset-0 bg-[#e50000] opacity-50 z-40 animate-ping pointer-events-none"></div>}
          
          {gameState === 'start' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 z-50">
              <p className="text-white font-black text-2xl md:text-4xl italic mb-6 animate-pulse text-center px-4">DRAG OR USE W-A-S-D</p>
              <button onClick={startGame} className="bg-[#e50000] text-white px-8 py-4 text-xl md:text-3xl font-black italic border-4 border-black hover:bg-white hover:text-black transition-colors transform rotate-2">START ENGINE</button>
            </div>
          )}
          {gameState === 'gameover' && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 z-50">
              <p className="text-[#e50000] font-black text-4xl md:text-6xl italic mb-2">CRASHED!</p>
              <p className="text-white font-bold mb-8 text-xl md:text-2xl">Distance: {Math.floor(score.current)}m</p>
              <button onClick={startGame} className="bg-white text-black px-8 py-3 text-xl md:text-2xl font-black italic border-4 border-black hover:bg-[#e50000] hover:text-white transition-colors transform -rotate-2">RETRY</button>
            </div>
          )}
          
          {/* Mobile Overlay Controls */}
          <div className="absolute bottom-4 right-4 flex gap-4 md:hidden z-50">
             <button 
                onTouchStart={() => { keys.current.KeyS = true; }}
                onTouchEnd={() => { keys.current.KeyS = false; }}
                className="w-14 h-14 bg-gray-500 rounded-full border-4 border-black text-white font-black opacity-70 active:opacity-100 flex items-center justify-center shadow-lg"
             >
                BRK
             </button>
             <button 
                onTouchStart={() => { keys.current.KeyW = true; }}
                onTouchEnd={() => { keys.current.KeyW = false; }}
                className="w-14 h-14 bg-orange-500 rounded-full border-4 border-black text-white font-black opacity-70 active:opacity-100 flex items-center justify-center shadow-lg"
             >
                NITRO
             </button>
          </div>
        </div>

        {/* Retro Dashboard UI */}
        <div className="w-full h-16 md:h-24 bg-[#111] border-b-[8px] border-x-[8px] border-black flex justify-between items-center px-4 md:px-8 relative z-30 shadow-[inset_0_5px_15px_rgba(0,0,0,1)]">
           <div className="flex flex-col">
              <span className="text-gray-500 font-black text-[10px] md:text-sm tracking-widest">SCORE</span>
              <span ref={scoreTextRef} className="text-white font-black text-xl md:text-3xl font-mono tracking-wider text-shadow-glow">000000</span>
           </div>
           
           <div className="flex flex-col items-end">
              <span className="text-gray-500 font-black text-[10px] md:text-sm tracking-widest">SPEED</span>
              <div className="flex flex-col items-end">
                 <span ref={speedTextRef} className="text-yellow-400 font-black text-xl md:text-3xl italic tracking-tighter">0 KM/H</span>
                 <div className="w-24 md:w-32 h-2 md:h-3 bg-gray-800 mt-1 border border-black shadow-[inset_0_1px_3px_black]">
                    <div ref={rpmBarRef} className="h-full bg-yellow-400 w-[0%] transition-all duration-75"></div>
                 </div>
              </div>
           </div>
        </div>
        
        <div className="text-center text-gray-500 text-[10px] md:text-xs mt-4 font-black flex justify-center gap-6 uppercase tracking-widest">
           <span>A/D or Drag = Steer</span>
           <span>S = Brake</span>
           <span className="text-orange-500">W = Nitro</span>
        </div>
      </div>
    </div>
  );
}

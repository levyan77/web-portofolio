import React, { useState, useEffect, useRef, useCallback } from 'react';

// --- 3D ENGINE CONSTANTS ---
const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 450;
const FOV = 300;
const CAM_Y = 100;
const HORIZON_Y = 180;
const PLAYER_Z = 150;

const LANE_WIDTH = 120;
const GRAVITY = 1.2;
const JUMP_FORCE = -17;

function project(x, y, z) {
  if (z <= 0) return null;
  const scale = FOV / z;
  const sx = (CANVAS_WIDTH / 2) + (x * scale);
  const sy = HORIZON_Y - ((y - CAM_Y) * scale);
  return { sx, sy, scale };
}

export default function PhantomRunner({ onBack }) {
  const canvasRef = useRef(null);
  const [gameState, setGameState] = useState('start'); // start, playing, gameover
  const [finalScore, setFinalScore] = useState(0);

  // Input states
  const touchStartRef = useRef({ x: 0, y: 0 });
  const requestRef = useRef(null);

  const engine = useRef({
    frames: 0,
    score: 0,
    rings: 0,
    speed: 8,
    isInvulnerable: 0,
    player: {
      lane: 0, // -1, 0, 1
      x: 0,
      y: 0,
      z: PLAYER_Z,
      w: 40,
      h: 50,
      vy: 0,
      grounded: true,
      rollFrames: 0
    },
    objects: [],
    particles: []
  });

  const resetGame = useCallback(() => {
    engine.current = {
      frames: 0,
      score: 0,
      rings: 0,
      speed: 8,
      isInvulnerable: 0,
      player: {
        lane: 0, x: 0, y: 0, z: PLAYER_Z, w: 40, h: 50, vy: 0, grounded: true, rollFrames: 0
      },
      objects: [],
      particles: []
    };
  }, []);

  const moveLeft = useCallback(() => {
    const p = engine.current.player;
    if (p.lane > -1) p.lane -= 1;
  }, []);

  const moveRight = useCallback(() => {
    const p = engine.current.player;
    if (p.lane < 1) p.lane += 1;
  }, []);

  const jump = useCallback(() => {
    const p = engine.current.player;
    if (p.grounded) {
      p.vy = JUMP_FORCE;
      p.grounded = false;
      p.rollFrames = 0;
    }
  }, []);

  const roll = useCallback(() => {
    const p = engine.current.player;
    if (p.grounded) {
       p.rollFrames = 40;
    } else {
       p.vy = 20; 
       p.rollFrames = 40;
    }
  }, []);

  const spawnParticles = (x, y, z, color, count) => {
    for(let i=0; i<count; i++) {
       engine.current.particles.push({
          x, y, z,
          vx: (Math.random() - 0.5) * 20,
          vy: (Math.random() - 0.5) * 20,
          vz: (Math.random() - 0.5) * 20,
          life: 30,
          color
       });
    }
  };

  const spawnPattern = () => {
    const state = engine.current;
    const r = Math.random();
    const zSpawn = 2500;
    
    if (r < 0.25) {
       const tLane = Math.floor(Math.random() * 3) - 1;
       state.objects.push({ type: 'train', lane: tLane, x: tLane * LANE_WIDTH, y: 0, z: zSpawn, w: 90, h: 60, length: 400, dead: false });
       
       const rLane = tLane === 0 ? (Math.random()>0.5?1:-1) : 0;
       state.objects.push({ type: 'ring', lane: rLane, x: rLane * LANE_WIDTH, y: 30, z: zSpawn - 100, w: 30, h: 30, dead: false });
       state.objects.push({ type: 'ring', lane: rLane, x: rLane * LANE_WIDTH, y: 30, z: zSpawn, w: 30, h: 30, dead: false });
    } 
    else if (r < 0.5) {
       const oLane = Math.floor(Math.random() * 3) - 1;
       state.objects.push({ type: 'barrier_high', lane: oLane, x: oLane * LANE_WIDTH, y: 40, z: zSpawn, w: 80, h: 20, dead: false });
       state.objects.push({ type: 'ring', lane: oLane, x: oLane * LANE_WIDTH, y: 15, z: zSpawn, w: 30, h: 30, dead: false });
    } 
    else if (r < 0.75) {
       const oLane = Math.floor(Math.random() * 3) - 1;
       state.objects.push({ type: 'barrier_low', lane: oLane, x: oLane * LANE_WIDTH, y: 0, z: zSpawn, w: 80, h: 30, dead: false });
       state.objects.push({ type: 'ring', lane: oLane, x: oLane * LANE_WIDTH, y: 70, z: zSpawn, w: 30, h: 30, dead: false });
    } 
    else {
       const openLane = Math.floor(Math.random() * 3) - 1;
       [-1, 0, 1].forEach(l => {
          if (l !== openLane) {
             state.objects.push({ type: 'barrier_low', lane: l, x: l * LANE_WIDTH, y: 0, z: zSpawn, w: 80, h: 40, dead: false });
          } else {
             state.objects.push({ type: 'ring', lane: l, x: l * LANE_WIDTH, y: 30, z: zSpawn, w: 30, h: 30, dead: false });
          }
       });
    }
  };

  const gameLoop = useCallback(() => {
    if (gameState !== 'playing') return;
    
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    
    const state = engine.current;
    state.frames++;
    
    // Akselerasi pelan berbasis SCORE, bukan waktu
    state.speed = Math.min(40, 8 + (state.score * 0.002));

    const spawnInterval = Math.max(30, Math.floor(1500 / state.speed));
    if (state.frames % spawnInterval === 0) {
       spawnPattern();
    }

    // --- PHYSICS & UPDATES ---
    const p = state.player;
    
    const targetX = p.lane * LANE_WIDTH;
    p.x += (targetX - p.x) * 0.3;

    if (p.rollFrames > 0) {
       p.h = 25;
       p.rollFrames--;
    } else {
       p.h = 50;
    }

    p.vy += GRAVITY;
    p.y -= p.vy;
    if (p.y <= 0) {
       p.y = 0;
       p.vy = 0;
       p.grounded = true;
    }

    if (state.isInvulnerable > 0) state.isInvulnerable--;

    state.objects.forEach(obj => {
       const oldZ = obj.z;
       
       const objSpeed = obj.type === 'train' ? state.speed * 2 : state.speed;
       obj.z -= objSpeed;
       
       const limitZ = obj.length ? -obj.length : 0;
       if (obj.z < limitZ) obj.dead = true;
       
       const zStart = obj.z;
       const zEnd = obj.length ? obj.z + obj.length : obj.z;
       const isZOverlap = (oldZ >= p.z - 20) && (zStart <= p.z + 20) || (p.z >= zStart && p.z <= zEnd);

       if (!obj.dead && isZOverlap) {
          if (Math.abs(obj.x - p.x) < 40) {
             if (p.y < obj.y + obj.h && p.y + p.h > obj.y) {
                if (obj.type === 'ring') {
                   state.rings++;
                   state.score += 10;
                   obj.dead = true;
                } else {
                   if (state.isInvulnerable === 0) {
                      if (state.rings > 0) {
                         spawnParticles(p.x, p.y + 20, p.z, '#fbbf24', Math.min(state.rings, 15));
                         state.rings = 0;
                         state.isInvulnerable = 60;
                         obj.dead = true;
                      } else {
                         setFinalScore(state.score);
                         setGameState('gameover');
                      }
                   }
                }
             }
          }
       }
    });

    state.particles.forEach(pt => {
       pt.x += pt.vx;
       pt.y += pt.vy;
       pt.z += pt.vz;
       pt.y -= GRAVITY; 
       if (pt.y < 0) pt.y = 0;
       pt.life--;
    });

    state.objects = state.objects.filter(o => !o.dead);
    state.particles = state.particles.filter(pt => pt.life > 0);

    // --- DRAWING ---
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(0, 0, CANVAS_WIDTH, HORIZON_Y);

    const gradient = ctx.createLinearGradient(0, HORIZON_Y - 50, 0, HORIZON_Y);
    gradient.addColorStop(0, 'transparent');
    gradient.addColorStop(1, 'rgba(229, 0, 0, 0.4)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, HORIZON_Y - 50, CANVAS_WIDTH, 50);

    ctx.fillStyle = '#050005';
    ctx.fillRect(0, HORIZON_Y, CANVAS_WIDTH, CANVAS_HEIGHT - HORIZON_Y);

    ctx.strokeStyle = '#e50000';
    ctx.lineWidth = 1;
    [-1.5, -0.5, 0.5, 1.5].forEach(lx => {
       const top = project(lx * LANE_WIDTH, 0, 3000);
       const bot = project(lx * LANE_WIDTH, 0, 10);
       if (top && bot) {
          ctx.beginPath();
          ctx.moveTo(top.sx, top.sy);
          ctx.lineTo(bot.sx, bot.sy);
          ctx.stroke();
       }
    });

    for(let z = (state.frames * state.speed) % 200; z < 3000; z += 200) {
       const left = project(-2 * LANE_WIDTH, 0, z);
       const right = project(2 * LANE_WIDTH, 0, z);
       if (left && right) {
          ctx.beginPath();
          ctx.moveTo(left.sx, left.sy);
          ctx.lineTo(right.sx, right.sy);
          ctx.stroke();
       }
    }

    const renderables = [
       ...state.objects,
       ...state.particles.map(pt => ({ ...pt, type: 'particle' })),
       { type: 'player', ...p }
    ];
    renderables.sort((a,b) => b.z - a.z);

    renderables.forEach(obj => {
       const pProj = project(obj.x, obj.y, obj.z);
       if (!pProj) return;
       
       const sw = obj.w * pProj.scale;
       const sh = obj.h * pProj.scale;
       const drawX = pProj.sx - (sw / 2);
       const drawY = pProj.sy - sh;

       if (obj.type === 'ring') {
          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = Math.max(1, 3 * pProj.scale);
          ctx.beginPath();
          const spinW = sw * Math.abs(Math.sin(state.frames * 0.1));
          ctx.ellipse(pProj.sx, pProj.sy - sh/2, Math.max(1, spinW/2), sh/2, 0, 0, Math.PI * 2);
          ctx.stroke();
       } 
       else if (obj.type === 'train') {
          const backProj = project(obj.x, obj.y, obj.z + obj.length);
          if (backProj) {
             ctx.fillStyle = '#4a0000';
             ctx.beginPath();
             ctx.moveTo(pProj.sx - sw/2, pProj.sy - sh);
             ctx.lineTo(pProj.sx + sw/2, pProj.sy - sh);
             ctx.lineTo(backProj.sx + (obj.w * backProj.scale)/2, backProj.sy - (obj.h * backProj.scale));
             ctx.lineTo(backProj.sx - (obj.w * backProj.scale)/2, backProj.sy - (obj.h * backProj.scale));
             ctx.fill();
             
             ctx.fillStyle = '#220000';
             ctx.beginPath();
             ctx.moveTo(pProj.sx + sw/2, pProj.sy - sh);
             ctx.lineTo(backProj.sx + (obj.w * backProj.scale)/2, backProj.sy - (obj.h * backProj.scale));
             ctx.lineTo(backProj.sx + (obj.w * backProj.scale)/2, backProj.sy);
             ctx.lineTo(pProj.sx + sw/2, pProj.sy);
             ctx.fill();
          }

          ctx.fillStyle = '#880000';
          ctx.fillRect(drawX, drawY, sw, sh);
          ctx.strokeStyle = '#ff0000';
          ctx.lineWidth = Math.max(1, 2 * pProj.scale);
          ctx.strokeRect(drawX, drawY, sw, sh);

          ctx.fillStyle = '#ffff00';
          const lampS = 10 * pProj.scale;
          ctx.fillRect(drawX + sw*0.1, drawY + sh*0.7, lampS, lampS);
          ctx.fillRect(drawX + sw*0.9 - lampS, drawY + sh*0.7, lampS, lampS);
          
          ctx.fillStyle = '#000000';
          ctx.fillRect(drawX + sw*0.1, drawY + sh*0.1, sw*0.8, sh*0.4);
       }
       else if (obj.type === 'barrier_low' || obj.type === 'barrier_high') {
          ctx.fillStyle = '#111';
          ctx.fillRect(drawX, drawY, sw, sh);
          ctx.strokeStyle = '#e50000';
          ctx.lineWidth = Math.max(1, 2 * pProj.scale);
          ctx.strokeRect(drawX, drawY, sw, sh);
          
          ctx.beginPath();
          ctx.moveTo(drawX, drawY);
          ctx.lineTo(drawX + sw, drawY + sh);
          ctx.moveTo(drawX + sw, drawY);
          ctx.lineTo(drawX, drawY + sh);
          ctx.stroke();

          if (obj.type === 'barrier_high') {
             ctx.fillStyle = '#444';
             ctx.fillRect(drawX, pProj.sy, sw*0.1, obj.y * pProj.scale);
             ctx.fillRect(drawX + sw*0.9, pProj.sy, sw*0.1, obj.y * pProj.scale);
          }
       }
       else if (obj.type === 'particle') {
          ctx.fillStyle = obj.color;
          const pw = Math.max(1, 10 * pProj.scale);
          ctx.fillRect(pProj.sx - pw/2, pProj.sy - pw/2, pw, pw);
       }
       else if (obj.type === 'player') {
          if (state.isInvulnerable % 10 < 5) {
             ctx.fillStyle = 'rgba(0,0,0,0.5)';
             const shadowW = sw * 1.5;
             const shadowH = shadowW * 0.3;
             ctx.beginPath();
             const groundProj = project(obj.x, 0, obj.z);
             if (groundProj) {
                ctx.ellipse(groundProj.sx, groundProj.sy, shadowW/2, shadowH/2, 0, 0, Math.PI*2);
                ctx.fill();
             }

             ctx.fillStyle = '#ffffff';
             ctx.fillRect(drawX, drawY, sw, sh);
             
             ctx.fillStyle = '#e50000';
             if (p.rollFrames > 0) {
                ctx.fillRect(drawX + sw*0.1, drawY + sh*0.5, sw*0.8, sh*0.2);
             } else {
                ctx.fillRect(drawX + sw*0.1, drawY + sh*0.2, sw*0.8, sh*0.2);
             }
          }
       }
    });
    
    state.score += (state.speed * 0.05);

    ctx.fillStyle = '#ffffff';
    ctx.font = "900 20px 'Courier New'";
    ctx.textAlign = 'left';
    ctx.fillText(`SCORE: ${Math.floor(state.score)}`, 20, 30);
    
    ctx.fillStyle = '#fbbf24';
    ctx.fillText(`RINGS: ${state.rings}`, 20, 60);

    if (gameState === 'playing') {
       requestRef.current = requestAnimationFrame(gameLoop);
    }
  }, [gameState]);

  useEffect(() => {
    if (gameState === 'playing') {
      requestRef.current = requestAnimationFrame(gameLoop);
    }
    return () => cancelAnimationFrame(requestRef.current);
  }, [gameState, gameLoop]);

  // Keyboard Controls
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (gameState === 'start' || gameState === 'gameover') {
         if (e.code === 'Space' || e.code === 'Enter') {
            e.preventDefault();
            resetGame();
            setGameState('playing');
         }
         return;
      }
      
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        jump();
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        roll();
      } else if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        moveLeft();
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        moveRight();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameState, jump, roll, moveLeft, moveRight, resetGame]);

  // Swipe Controls
  const handleTouchStart = (e) => {
     touchStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
  };

  const handleTouchEnd = (e) => {
     if (gameState === 'start' || gameState === 'gameover') {
        resetGame();
        setGameState('playing');
        return;
     }

     const dx = e.changedTouches[0].clientX - touchStartRef.current.x;
     const dy = e.changedTouches[0].clientY - touchStartRef.current.y;
     
     if (Math.abs(dx) > Math.abs(dy)) {
        if (dx > 30) moveRight();
        else if (dx < -30) moveLeft();
     } else {
        if (dy < -30) jump();
        else if (dy > 30) roll();
     }
  };

  // Initial draw
  useEffect(() => {
     if (gameState === 'start' && canvasRef.current) {
        const ctx = canvasRef.current.getContext('2d');
        ctx.fillStyle = '#0a0a1a';
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        ctx.fillStyle = '#050005';
        ctx.fillRect(0, HORIZON_Y, CANVAS_WIDTH, CANVAS_HEIGHT - HORIZON_Y);
     }
  }, [gameState]);

  return (
    <div className="w-full flex flex-col items-center select-none overflow-hidden touch-none relative">
      <div className="w-full flex justify-between items-start max-w-4xl mx-auto mb-4 px-4 pt-4">
        <button 
          onClick={onBack}
          className="bg-white text-black px-4 py-1 font-black italic border-2 border-black transform -skew-x-12 shadow-[4px_4px_0_black] hover:bg-[#e50000] hover:text-white transition-colors relative z-20"
        >
          ◀ RETREAT
        </button>
      </div>

      <div 
         className="w-[95%] max-w-4xl border-4 border-white shadow-[10px_10px_0_#e50000] relative z-10 mt-2 cursor-pointer overflow-hidden touch-none" 
         onTouchStart={handleTouchStart}
         onTouchEnd={handleTouchEnd}
         onMouseDown={(e) => {
            if (gameState === 'start' || gameState === 'gameover') {
               resetGame();
               setGameState('playing');
            }
         }}
      >
        <div className="absolute top-2 left-2 bg-white text-black font-black text-xs md:text-sm px-2 py-1 border-2 border-black z-20 shadow-md">
          PHANTOM RUNNER (3D)
        </div>

        {/* Canvas Game Area */}
        <div className="w-full relative aspect-[16/9] bg-black overflow-hidden">
           <canvas 
             ref={canvasRef}
             width={CANVAS_WIDTH}
             height={CANVAS_HEIGHT}
             className="w-full h-full block"
           />

           {/* UI Overlays */}
           {gameState === 'start' && (
             <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 z-20 backdrop-blur-sm">
               <p className="text-[#e50000] font-black text-2xl md:text-4xl mb-4 transform -skew-x-6 text-center shadow-black drop-shadow-xl">
                  COLLECT RINGS.<br/>DODGE THE TRAINS.
               </p>
               <p className="text-white font-black text-lg md:text-2xl animate-pulse text-center">TAP OR PRESS SPACE<br/>TO START</p>
             </div>
           )}

           {gameState === 'gameover' && (
             <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 z-20">
               <p className="text-[#e50000] font-black text-4xl md:text-6xl italic mb-2 transform -skew-x-12 drop-shadow-2xl">AMBUSHED!</p>
               <p className="text-white font-bold mb-6 text-xl md:text-3xl">Final Score: {Math.floor(finalScore)}</p>
               <button 
                 className="bg-white text-black px-8 py-3 font-black text-xl italic border-4 border-black shadow-[4px_4px_0_#e50000] hover:bg-[#e50000] hover:text-white transition-colors hover:translate-y-1 hover:shadow-none pointer-events-none"
               >
                 TAP TO RETRY
               </button>
             </div>
           )}
        </div>
      </div>
      
      <div className="max-w-2xl text-center mt-6 text-blue-200 text-sm md:text-base font-serif px-4 mb-8">
         <p className="font-bold text-yellow-400 mb-2">HOW TO PLAY</p>
         <p className="mb-2"><strong>Keyboard:</strong> A/D to Dodge, W to Jump, S to Roll.</p>
         <p className="mb-2"><strong>Mobile:</strong> Swipe Left/Right to dodge, Swipe Up to Jump, Swipe Down to Roll.</p>
         <p>Collect <span className="text-yellow-400 font-bold">Rings</span> to protect yourself. Avoid barriers and Moving Trains!</p>
      </div>
    </div>
  );
}

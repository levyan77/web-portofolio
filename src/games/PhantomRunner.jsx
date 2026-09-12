import React, { useState, useEffect, useRef, useCallback } from 'react';

// --- 3D ENGINE CONSTANTS ---
const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 450;
const FOV = 300;
const CAM_Y = 130;
const HORIZON_Y = 180;
const PLAYER_Z = 150;

const LANE_WIDTH = 120;
const GRAVITY = 0.8;
const JUMP_FORCE = -14;

function project(x, y, z, curveAmt = 0) {
  if (z <= 0) return null;
  const scale = FOV / z;
  
  // Apply quadratic curve based on Z distance
  const zNorm = z / 1000;
  const curveOffsetX = curveAmt * zNorm * zNorm;

  const sx = (CANVAS_WIDTH / 2) + ((x + curveOffsetX) * scale);
  const sy = HORIZON_Y - ((y - CAM_Y) * scale);
  return { sx, sy, scale };
}

export default function PhantomRunner({ onBack }) {
  const canvasRef = useRef(null);
  const [gameState, setGameState] = useState('start'); // start, playing, gameover
  const [finalScore, setFinalScore] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  // Input states
  const touchStartRef = useRef({ x: 0, y: 0 });
  const requestRef = useRef(null);

  const engine = useRef({
    frames: 0,
    score: 0,
    rings: 0,
    speed: 6,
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
      speed: 6,
      isInvulnerable: 0,
      player: {
        lane: 0, x: 0, y: 0, z: PLAYER_Z, w: 40, h: 50, vy: 0, grounded: true, rollFrames: 0
      },
      objects: [],
      particles: []
    };
    setIsPaused(false);
  }, []);

  const moveLeft = useCallback(() => {
    if (isPaused) return;
    const p = engine.current.player;
    if (p.lane > -1) p.lane -= 1;
  }, [isPaused]);

  const moveRight = useCallback(() => {
    if (isPaused) return;
    const p = engine.current.player;
    if (p.lane < 1) p.lane += 1;
  }, [isPaused]);

  const jump = useCallback(() => {
    if (isPaused) return;
    const p = engine.current.player;
    if (p.grounded) {
      p.vy = JUMP_FORCE;
      p.grounded = false;
      p.rollFrames = 0;
    }
  }, [isPaused]);

  const roll = useCallback(() => {
    if (isPaused) return;
    const p = engine.current.player;
    if (p.grounded) {
       p.rollFrames = 40;
    } else {
       p.vy = 20; 
       p.rollFrames = 40;
    }
  }, [isPaused]);

  const togglePause = useCallback(() => {
    if (gameState === 'playing') {
       setIsPaused(p => !p);
    }
  }, [gameState]);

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
    const zSpawn = 2500; // Adjusted spawn closer since speed is lower
    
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

  const drawStylizedPlayer = (ctx, pProj, state) => {
     const scale = pProj.scale;
     const h = 50 * scale;
     const roll = state.player.rollFrames > 0;
     
     // Animation speed scales with movement speed (using score which increases based on speed)
     const t = state.score * 0.4;
     const bob = roll ? 0 : Math.abs(Math.sin(t)) * 10 * scale;

     ctx.save();
     ctx.translate(pProj.sx, pProj.sy);
     
     if (state.isInvulnerable % 10 > 5) {
        ctx.globalAlpha = 0.5;
     }

     // Shadow
     ctx.fillStyle = 'rgba(0,0,0,0.5)';
     ctx.beginPath();
     ctx.ellipse(0, 0, 20*scale, 5*scale, 0, 0, Math.PI*2);
     ctx.fill();

     if (roll) {
        // Dash/roll shape (a glowing red and black swirl)
        ctx.fillStyle = '#e50000';
        ctx.beginPath();
        ctx.arc(0, -h/2, h/2, 0, Math.PI*2);
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 2 * scale;
        ctx.beginPath();
        ctx.arc(0, -h/2, h/3, t*2, t*2 + Math.PI);
        ctx.stroke();
     } else {
        // Coat / Torso
        ctx.fillStyle = '#111';
        ctx.beginPath();
        ctx.moveTo(-10*scale, -h + bob); // shoulder left
        ctx.lineTo(10*scale, -h + bob); // shoulder right
        ctx.lineTo(15*scale, -bob); // bottom right
        ctx.lineTo(-15*scale, -bob); // bottom left
        ctx.fill();
        
        // Flapping coat tails
        ctx.fillStyle = '#e50000'; // red inner coat
        ctx.beginPath();
        ctx.moveTo(-15*scale, -bob);
        ctx.lineTo(15*scale, -bob);
        const flapX = Math.sin(t*0.5)*20*scale;
        ctx.lineTo(flapX, 10*scale - bob);
        ctx.fill();

        // Arms (swinging)
        ctx.strokeStyle = '#222';
        ctx.lineWidth = 6 * scale;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-12*scale, -h*0.8 + bob);
        ctx.lineTo(-15*scale - Math.cos(t)*15*scale, -h*0.4 + bob);
        ctx.stroke();
        
        ctx.beginPath();
        ctx.moveTo(12*scale, -h*0.8 + bob);
        ctx.lineTo(15*scale + Math.cos(t)*15*scale, -h*0.4 + bob);
        ctx.stroke();

        // Head
        ctx.fillStyle = '#000';
        ctx.beginPath();
        ctx.arc(0, -h - 10*scale + bob, 12*scale, 0, Math.PI*2);
        ctx.fill();
        
        // White Mask
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(-4*scale, -h - 12*scale + bob, 4*scale, 0, Math.PI*2);
        ctx.arc(4*scale, -h - 12*scale + bob, 4*scale, 0, Math.PI*2);
        ctx.fill();
     }
     
     ctx.restore();
  };

  const gameLoop = useCallback(() => {
    if (gameState !== 'playing') return;
    
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    
    const state = engine.current;
    
    if (!isPaused) {
       state.frames++;
       
       // Slower acceleration, maxes out at a lower speed for Subway Surfer pacing
       state.speed = Math.min(22, 6 + (state.score * 0.005));

       const spawnInterval = Math.max(40, Math.floor(1200 / state.speed));
       if (state.frames % spawnInterval === 0) {
          spawnPattern();
       }

       // --- PHYSICS & UPDATES ---
       const p = state.player;
       
       const targetX = p.lane * LANE_WIDTH;
       p.x += (targetX - p.x) * 0.15; // Smoother lane transition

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

       // Footstep particles
       if (p.grounded && state.speed > 5 && state.frames % 5 === 0 && p.rollFrames <= 0) {
          spawnParticles(p.x, 0, p.z, 'rgba(150, 150, 150, 0.6)', 1);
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
       
       state.score += (state.speed * 0.05);
    }

    // --- DYNAMIC CURVE CALCULATION ---
    const currentCurve = Math.sin(state.frames * 0.005) * 400 + Math.sin(state.frames * 0.002) * 600;

    // --- CAMERA TILT (BANKING) ---
    // Smoothly calculate player X offset for tilt
    const tiltAngle = (currentCurve * 0.0001) + (state.player.x * 0.0002);
    
    // --- DRAWING ---
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    ctx.save();
    // Move to center horizon for rotation
    ctx.translate(CANVAS_WIDTH / 2, HORIZON_Y);
    ctx.rotate(tiltAngle);
    ctx.translate(-CANVAS_WIDTH / 2, -HORIZON_Y);

    // Sky parallax background
    const skyOffset = (currentCurve * 0.1) % CANVAS_WIDTH;
    ctx.fillStyle = '#0a0a1a';
    ctx.fillRect(-200, -200, CANVAS_WIDTH + 400, HORIZON_Y + 200);
    
    // City Skyline (Procedural)
    ctx.fillStyle = '#e50000';
    ctx.beginPath();
    ctx.moveTo(-200, HORIZON_Y);
    for (let x = -200; x < CANVAS_WIDTH + 400; x += 40) {
       const buildingH = 20 + Math.abs(Math.sin(x * 0.01 + skyOffset)) * 40 + Math.abs(Math.cos(x * 0.05)) * 30;
       ctx.lineTo(x, HORIZON_Y - buildingH);
       ctx.lineTo(x + 30, HORIZON_Y - buildingH);
    }
    ctx.lineTo(CANVAS_WIDTH + 400, HORIZON_Y);
    ctx.fill();

    // Speed Lines (Pop Art Racing effect)
    if (state.speed > 15 && !isPaused) {
       ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
       ctx.beginPath();
       for(let i=0; i<8; i++) {
          const angle = (Math.PI * 2) * Math.random();
          const dist = 50 + Math.random() * 200;
          const len = 100 + Math.random() * 300;
          ctx.moveTo((CANVAS_WIDTH/2) + Math.cos(angle)*dist, HORIZON_Y + Math.sin(angle)*dist);
          ctx.lineTo((CANVAS_WIDTH/2) + Math.cos(angle)*(dist+len), HORIZON_Y + Math.sin(angle)*(dist+len));
       }
       ctx.stroke();
    }

    // Glow at horizon
    const gradient = ctx.createLinearGradient(0, HORIZON_Y - 50, 0, HORIZON_Y);
    gradient.addColorStop(0, 'transparent');
    gradient.addColorStop(1, 'rgba(229, 0, 0, 0.6)');
    ctx.fillStyle = gradient;
    ctx.fillRect(-200, HORIZON_Y - 50, CANVAS_WIDTH + 400, 50);

    // Ground
    ctx.fillStyle = '#050005';
    ctx.fillRect(-200, HORIZON_Y, CANVAS_WIDTH + 400, CANVAS_HEIGHT + 200);

    // Draw Curved Lanes
    ctx.strokeStyle = '#e50000';
    ctx.lineWidth = 2;
    ctx.shadowBlur = 10;
    ctx.shadowColor = '#e50000';
    [-1.5, -0.5, 0.5, 1.5].forEach(lx => {
       ctx.beginPath();
       let first = true;
       for (let z = 10; z <= 3500; z += 100) {
          const pt = project(lx * LANE_WIDTH, 0, z, currentCurve);
          if (pt) {
             if (first) { ctx.moveTo(pt.sx, pt.sy); first = false; }
             else { ctx.lineTo(pt.sx, pt.sy); }
          }
       }
       ctx.stroke();
    });
    ctx.shadowBlur = 0; // reset

    // Horizontal Track Lines
    ctx.strokeStyle = 'rgba(229, 0, 0, 0.5)';
    ctx.lineWidth = 1;
    for(let z = (state.frames * state.speed) % 200; z < 3500; z += 200) {
       const left = project(-2 * LANE_WIDTH, 0, z, currentCurve);
       const right = project(2 * LANE_WIDTH, 0, z, currentCurve);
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
       { type: 'player', ...state.player }
    ];
    renderables.sort((a,b) => b.z - a.z);

    renderables.forEach(obj => {
       const pProj = project(obj.x, obj.y, obj.z, currentCurve);
       if (!pProj) return;
       
       const sw = obj.w * pProj.scale;
       const sh = obj.h * pProj.scale;
       const drawX = pProj.sx - (sw / 2);
       const drawY = pProj.sy - sh;

       if (obj.type === 'ring') {
          ctx.shadowBlur = 15;
          ctx.shadowColor = '#fbbf24';
          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = Math.max(1, 4 * pProj.scale);
          ctx.beginPath();
          const spinW = sw * Math.abs(Math.sin(state.frames * 0.1));
          ctx.ellipse(pProj.sx, pProj.sy - sh/2, Math.max(1, spinW/2), sh/2, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.shadowBlur = 0;
       } 
       else if (obj.type === 'train') {
          const backProj = project(obj.x, obj.y, obj.z + obj.length, currentCurve);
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

          // Headlights with Glow
          ctx.shadowBlur = 20;
          ctx.shadowColor = '#ffff00';
          ctx.fillStyle = '#ffff00';
          const lampS = 10 * pProj.scale;
          ctx.fillRect(drawX + sw*0.1, drawY + sh*0.7, lampS, lampS);
          ctx.fillRect(drawX + sw*0.9 - lampS, drawY + sh*0.7, lampS, lampS);
          ctx.shadowBlur = 0;
          
          ctx.fillStyle = '#000000';
          ctx.fillRect(drawX + sw*0.1, drawY + sh*0.1, sw*0.8, sh*0.4);
       }
       else if (obj.type === 'barrier_low' || obj.type === 'barrier_high') {
          ctx.fillStyle = '#111';
          ctx.fillRect(drawX, drawY, sw, sh);
          
          // Neon outline
          ctx.shadowBlur = 5;
          ctx.shadowColor = '#e50000';
          ctx.strokeStyle = '#e50000';
          ctx.lineWidth = Math.max(1, 2 * pProj.scale);
          ctx.strokeRect(drawX, drawY, sw, sh);
          
          ctx.beginPath();
          ctx.moveTo(drawX, drawY);
          ctx.lineTo(drawX + sw, drawY + sh);
          ctx.moveTo(drawX + sw, drawY);
          ctx.lineTo(drawX, drawY + sh);
          ctx.stroke();
          ctx.shadowBlur = 0;

          if (obj.type === 'barrier_high') {
             ctx.fillStyle = '#444';
             ctx.fillRect(drawX, pProj.sy, sw*0.1, obj.y * pProj.scale);
             ctx.fillRect(drawX + sw*0.9, pProj.sy, sw*0.1, obj.y * pProj.scale);
          }
       }
       else if (obj.type === 'particle') {
          ctx.shadowBlur = 10;
          ctx.shadowColor = obj.color;
          ctx.fillStyle = obj.color;
          const pw = Math.max(1, 10 * pProj.scale);
          ctx.fillRect(pProj.sx - pw/2, pProj.sy - pw/2, pw, pw);
          ctx.shadowBlur = 0;
       }
       else if (obj.type === 'player') {
          drawStylizedPlayer(ctx, pProj, state);
       }
    });
    
    ctx.restore(); // Restore camera tilt

    // Draw HUD (Fixed to screen, outside of tilt restore)
    ctx.fillStyle = '#ffffff';
    ctx.font = "900 20px 'Courier New'";
    ctx.textAlign = 'left';
    ctx.fillText(`SCORE: ${Math.floor(state.score)}`, 20, 30);
    
    ctx.fillStyle = '#fbbf24';
    ctx.fillText(`RINGS: ${state.rings}`, 20, 60);

    if (isPaused) {
       ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
       ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
       ctx.fillStyle = '#ffffff';
       ctx.font = "900 50px 'Courier New'";
       ctx.textAlign = 'center';
       ctx.fillText("PAUSED", CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2);
    }

    if (gameState === 'playing') {
       requestRef.current = requestAnimationFrame(gameLoop);
    }
  }, [gameState, isPaused, togglePause]);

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
      
      if (e.code === 'KeyP' || e.code === 'Escape') {
         e.preventDefault();
         togglePause();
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
  }, [gameState, jump, roll, moveLeft, moveRight, resetGame, togglePause]);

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
     
     // Tap to pause if movement is minimal
     if (Math.abs(dx) < 10 && Math.abs(dy) < 10) {
        togglePause();
        return;
     }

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

        {gameState === 'playing' && (
          <button 
            onClick={togglePause}
            className="bg-white text-black px-4 py-1 font-black italic border-2 border-black transform -skew-x-12 shadow-[4px_4px_0_black] hover:bg-[#e50000] hover:text-white transition-colors relative z-20"
          >
            {isPaused ? '▶ RESUME' : '⏸ PAUSE'}
          </button>
        )}
      </div>

      <div 
         className="w-[95%] max-w-4xl border-4 border-white shadow-[10px_10px_0_#e50000] relative z-10 mt-2 cursor-pointer overflow-hidden touch-none" 
         onTouchStart={handleTouchStart}
         onTouchEnd={handleTouchEnd}
         onMouseDown={(e) => {
            // Only trigger mouse click actions if it's start or gameover.
            // In-game pause via click could conflict with desktop, but we handle it via "P" key or button.
            if (gameState === 'start' || gameState === 'gameover') {
               resetGame();
               setGameState('playing');
            }
         }}
      >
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
         <p className="mb-2"><strong>Keyboard:</strong> A/D to Dodge, W to Jump, S to Roll, P/ESC to Pause.</p>
         <p className="mb-2"><strong>Mobile:</strong> Swipe Left/Right to dodge, Swipe Up to Jump, Swipe Down to Roll, Tap to Pause.</p>
         <p>Collect <span className="text-yellow-400 font-bold">Rings</span> to protect yourself. Avoid barriers and Moving Trains!</p>
      </div>
    </div>
  );
}

import React, { useState, useEffect, useRef, useCallback } from 'react';

// --- GAME CONSTANTS ---
const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 300;
const GROUND_Y = CANVAS_HEIGHT - 40;

const GRAVITY = 0.6;
const JUMP_FORCE = -11;
const BOUNCE_FORCE = -8;

export default function PhantomRunner({ onBack }) {
  const canvasRef = useRef(null);
  const [gameState, setGameState] = useState('start'); // start, playing, gameover
  
  // React state for game over screen only. Realtime score is on canvas.
  const [finalScore, setFinalScore] = useState(0);

  // Game Engine State (Refs for performance)
  const engine = useRef({
    frames: 0,
    score: 0,
    rings: 0,
    speed: 5,
    isInvulnerable: 0, // frames left
    player: {
      x: 100,
      y: GROUND_Y - 40,
      w: 40,
      h: 40,
      vy: 0,
      grounded: true
    },
    enemies: [],
    ringObjects: [],
    particles: []
  });

  const requestRef = useRef(null);

  // --- ENGINE FUNCTIONS ---
  const resetGame = useCallback(() => {
    engine.current = {
      frames: 0,
      score: 0,
      rings: 0,
      speed: 6,
      isInvulnerable: 0,
      player: {
        x: 100,
        y: GROUND_Y - 40,
        w: 40,
        h: 40,
        vy: 0,
        grounded: true
      },
      enemies: [],
      ringObjects: [],
      particles: []
    };
  }, []);

  const jump = useCallback((e) => {
    if (e && typeof e.preventDefault === 'function') e.preventDefault();
    
    if (gameState === 'start' || gameState === 'gameover') {
      resetGame();
      setGameState('playing');
      return;
    }

    const state = engine.current;
    if (gameState === 'playing' && state.player.grounded) {
      state.player.vy = JUMP_FORCE;
      state.player.grounded = false;
    }
  }, [gameState, resetGame]);

  const spawnParticles = (x, y, color, count) => {
    for(let i=0; i<count; i++) {
       engine.current.particles.push({
          x: x, y: y,
          vx: (Math.random() - 0.5) * 10,
          vy: (Math.random() - 0.5) * 10,
          life: 30,
          color: color
       });
    }
  };

  const gameLoop = useCallback(() => {
    if (gameState !== 'playing') return;
    
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    
    const state = engine.current;
    state.frames++;
    
    // Increase speed gradually
    if (state.frames % 500 === 0 && state.speed < 15) {
       state.speed += 0.5;
    }

    // --- SPAWNING ---
    // Spawn Enemies
    if (Math.random() < 0.015 + (state.speed * 0.001)) { // Spawn rate scales with speed
       // Don't spawn if too close to another enemy
       const lastE = state.enemies[state.enemies.length - 1];
       if (!lastE || CANVAS_WIDTH - lastE.x > 200) {
          state.enemies.push({
             x: CANVAS_WIDTH,
             y: GROUND_Y - 40,
             w: 40,
             h: 40,
             markedForDeletion: false
          });
       }
    }

    // Spawn Rings
    if (Math.random() < 0.03) {
       // Maybe high up or low down
       const h = Math.random() > 0.5 ? 40 : 120;
       state.ringObjects.push({
          x: CANVAS_WIDTH,
          y: GROUND_Y - h,
          w: 20,
          h: 20,
          markedForDeletion: false
       });
    }

    // --- PHYSICS & UPDATES ---
    const p = state.player;
    
    // Player Physics
    p.vy += GRAVITY;
    p.y += p.vy;
    
    if (p.y + p.h >= GROUND_Y) {
       p.y = GROUND_Y - p.h;
       p.vy = 0;
       p.grounded = true;
    } else {
       p.grounded = false;
    }

    if (state.isInvulnerable > 0) {
       state.isInvulnerable--;
    }

    // Move Rings
    state.ringObjects.forEach(r => {
       r.x -= state.speed;
       if (r.x + r.w < 0) r.markedForDeletion = true;
       
       // Ring Collision
       if (
          p.x < r.x + r.w && p.x + p.w > r.x &&
          p.y < r.y + r.h && p.y + p.h > r.y
       ) {
          state.rings++;
          state.score += 10;
          r.markedForDeletion = true;
       }
    });

    // Move Enemies & Collisions
    state.enemies.forEach(e => {
       e.x -= state.speed;
       if (e.x + e.w < 0) {
          e.markedForDeletion = true;
          state.score += 5; // survived an obstacle
       }

       // Collision
       if (
          !e.markedForDeletion &&
          p.x < e.x + e.w && p.x + p.w > e.x &&
          p.y < e.y + e.h && p.y + p.h > e.y
       ) {
          // Check if Mario Stomp (falling downwards & hit top of enemy)
          // We define a stomp if player bottom is in the upper 20% of the enemy AND player is falling
          const overlapY = (e.y + e.h) - p.y;
          const isStomp = p.vy > 0 && (p.y + p.h - e.y) < 20;

          if (isStomp) {
             // STOMP!
             e.markedForDeletion = true;
             p.vy = BOUNCE_FORCE; // bounce
             p.grounded = false;
             state.score += 50;
             spawnParticles(e.x + e.w/2, e.y, '#e50000', 10);
          } else {
             // HIT!
             if (state.isInvulnerable === 0) {
                if (state.rings > 0) {
                   // Sonic Ring Loss
                   spawnParticles(p.x, p.y, '#fbbf24', Math.min(state.rings, 15));
                   state.rings = 0;
                   state.isInvulnerable = 60; // 1 second invincibility
                   p.vy = BOUNCE_FORCE / 2; // slight knockback
                } else {
                   // GAME OVER
                   setFinalScore(state.score);
                   setGameState('gameover');
                }
             }
          }
       }
    });

    // Move Particles
    state.particles.forEach(pt => {
       pt.x += pt.vx;
       pt.y += pt.vy;
       pt.life--;
    });

    // Clean up arrays
    state.ringObjects = state.ringObjects.filter(r => !r.markedForDeletion);
    state.enemies = state.enemies.filter(e => !e.markedForDeletion);
    state.particles = state.particles.filter(pt => pt.life > 0);

    // --- DRAWING ---
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Draw Background/Ground
    ctx.fillStyle = '#1a0000';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, GROUND_Y, CANVAS_WIDTH, CANVAS_HEIGHT - GROUND_Y);
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, GROUND_Y + 5, CANVAS_WIDTH, 5);

    // Draw Speed Lines (Mementos effect)
    ctx.fillStyle = 'rgba(255,255,255,0.1)';
    for(let i=0; i<3; i++) {
       const lineX = ((state.frames * (state.speed/2)) + (i * 300)) % CANVAS_WIDTH;
       ctx.fillRect(CANVAS_WIDTH - lineX, GROUND_Y + 15, 100, 2);
    }

    // Draw Player
    if (state.isInvulnerable % 10 < 5) { // Flicker effect
       ctx.fillStyle = '#ffffff';
       ctx.fillRect(p.x, p.y, p.w, p.h);
       ctx.lineWidth = 4;
       ctx.strokeStyle = '#000000';
       ctx.strokeRect(p.x, p.y, p.w, p.h);
       // Bandana/Eye
       ctx.fillStyle = '#e50000';
       ctx.fillRect(p.x + p.w - 15, p.y + 10, 15, 10);
    }

    // Draw Enemies (Red Boxes with Spikes)
    state.enemies.forEach(e => {
       ctx.fillStyle = '#e50000';
       ctx.fillRect(e.x, e.y, e.w, e.h);
       ctx.strokeStyle = '#000000';
       ctx.lineWidth = 2;
       ctx.strokeRect(e.x, e.y, e.w, e.h);
       // Spikes
       ctx.fillStyle = '#000000';
       ctx.beginPath();
       ctx.moveTo(e.x + 5, e.y); ctx.lineTo(e.x + 15, e.y - 10); ctx.lineTo(e.x + 25, e.y);
       ctx.fill();
    });

    // Draw Rings
    ctx.strokeStyle = '#fbbf24'; // yellow-400
    ctx.lineWidth = 4;
    state.ringObjects.forEach(r => {
       ctx.beginPath();
       ctx.arc(r.x + r.w/2, r.y + r.h/2, r.w/2, 0, Math.PI * 2);
       ctx.stroke();
    });

    // Draw Particles
    state.particles.forEach(pt => {
       ctx.fillStyle = pt.color;
       ctx.fillRect(pt.x, pt.y, 4, 4);
    });

    // Draw UI HUD on Canvas
    ctx.fillStyle = '#ffffff';
    ctx.font = "900 24px 'Courier New'";
    ctx.fillText(`SCORE: ${state.score}`, 20, 30);
    
    ctx.fillStyle = '#fbbf24';
    ctx.fillText(`RINGS: ${state.rings}`, 20, 60);
    if (state.rings === 0 && gameState === 'playing') {
       ctx.fillStyle = '#e50000';
       ctx.font = "900 16px 'Courier New'";
       ctx.fillText(`DANGER!`, 20, 80);
    }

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

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.code === 'Space') {
        jump(e);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [jump]);

  // Initial draw
  useEffect(() => {
     if (gameState === 'start' && canvasRef.current) {
        const ctx = canvasRef.current.getContext('2d');
        ctx.fillStyle = '#1a0000';
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, GROUND_Y, CANVAS_WIDTH, CANVAS_HEIGHT - GROUND_Y);
     }
  }, [gameState]);

  return (
    <div className="w-full flex flex-col items-center select-none">
      <div className="w-full flex justify-between items-start max-w-4xl mx-auto mb-4 px-4 pt-4">
        <button 
          onClick={onBack}
          className="bg-white text-black px-4 py-1 font-black italic border-2 border-black transform -skew-x-12 shadow-[4px_4px_0_black] hover:bg-[#e50000] hover:text-white transition-colors"
        >
          ◀ RETREAT
        </button>
      </div>

      <div 
         className="w-[95%] max-w-4xl border-4 border-white shadow-[10px_10px_0_#e50000] relative z-10 mt-4 cursor-pointer" 
         onPointerDown={jump}
         style={{ touchAction: 'none' }}
      >
        <div className="absolute -top-6 left-2 md:-top-4 md:-left-4 bg-white text-black font-black text-xs md:text-xl px-2 md:px-4 py-1 border-2 md:border-4 border-black transform -rotate-6 z-20 whitespace-nowrap shadow-lg">
          PHANTOM RUNNER
        </div>

        {/* Canvas Game Area */}
        <div className="w-full relative aspect-[8/3] bg-black overflow-hidden">
           <canvas 
             ref={canvasRef}
             width={CANVAS_WIDTH}
             height={CANVAS_HEIGHT}
             className="w-full h-full block"
           />

           {/* UI Overlays */}
           {gameState === 'start' && (
             <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 z-20 backdrop-blur-sm">
               <p className="text-[#e50000] font-black text-xl md:text-3xl mb-4 transform -skew-x-6 text-center shadow-black drop-shadow-xl">
                  COLLECT RINGS.<br/>STOMP ENEMIES.
               </p>
               <p className="text-white font-black text-lg md:text-2xl animate-pulse">TAP OR SPACE TO JUMP</p>
             </div>
           )}

           {gameState === 'gameover' && (
             <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 z-20">
               <p className="text-[#e50000] font-black text-4xl md:text-6xl italic mb-2 transform -skew-x-12 drop-shadow-2xl">AMBUSHED!</p>
               <p className="text-white font-bold mb-6 text-xl md:text-3xl">Final Score: {finalScore}</p>
               <button 
                 onClick={jump}
                 className="bg-white text-black px-8 py-3 font-black text-xl italic border-4 border-black shadow-[4px_4px_0_#e50000] hover:bg-[#e50000] hover:text-white transition-colors hover:translate-y-1 hover:shadow-none"
               >
                 RETRY
               </button>
             </div>
           )}
        </div>
      </div>
      
      <div className="max-w-2xl text-center mt-8 text-blue-200 text-sm md:text-base font-serif px-4">
         <p className="font-bold text-yellow-400 mb-2">HOW TO PLAY</p>
         <p>Tap the screen or press SPACE to jump.</p>
         <p>Collect <span className="text-yellow-400 font-bold">Rings</span> to protect yourself. If you hit an obstacle with Rings, you lose them but survive.</p>
         <p>Jump <span className="text-white font-bold italic">ON TOP</span> of enemies to destroy them for extra points!</p>
      </div>
    </div>
  );
}

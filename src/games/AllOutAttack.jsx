import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const TOTAL_DAYS = 10;
const TRACK_LENGTH = 3000; // Longer track for better simulation

export default function AllOutAttack({ onBack }) { 
  const [gameState, setGameState] = useState('intro'); // intro, training, racing, result
  const [day, setDay] = useState(1);
  const [hp, setHp] = useState(100);
  const [stats, setStats] = useState({ speed: 15, stamina: 15, power: 15 });
  const [log, setLog] = useState(["Welcome to Cognitive Derby! Train your thief."]);
  
  // Race state
  const [runners, setRunners] = useState([]);
  const [raceFinished, setRaceFinished] = useState(false);
  const [playerPlacement, setPlayerPlacement] = useState(0);
  const [commentary, setCommentary] = useState("AND THEY'RE OFF! The Palace Sprint begins!");
  const [showCutIn, setShowCutIn] = useState(false);

  const raceRef = useRef(null);

  const addLog = (msg) => {
     setLog(prev => [msg, ...prev].slice(0, 5));
  };

  const doTraining = (type) => {
    if (gameState !== 'training') return;
    if (type === 'rest') {
       const heal = 50;
       setHp(prev => Math.min(100, prev + heal));
       addLog(`Rested! Recovered ${heal} HP.`);
       advanceDay();
       return;
    }
    const failureRate = Math.max(0, 100 - hp);
    const roll = Math.random() * 100;

    if (roll < failureRate) {
       setHp(prev => Math.max(0, prev - 10));
       addLog(`Training FAILED! (Fatigue). Lost 10 HP.`);
    } else {
       const gain = 15;
       setStats(prev => ({ ...prev, [type]: prev[type] + gain }));
       setHp(prev => Math.max(0, prev - 25));
       addLog(`Success! +${gain} ${type.toUpperCase()}. Lost 25 HP.`);
    }
    advanceDay();
  };

  const advanceDay = () => {
     if (day < TOTAL_DAYS) {
        setDay(d => d + 1);
     } else {
        startRace();
     }
  };

  const startRace = () => {
     setGameState('racing');
     setShowCutIn(false);
     setCommentary("AND THEY'RE OFF! The Palace Sprint begins!");
     setRunners([
        { id: 'player', name: 'Joker (You)', stats: { ...stats }, staminaLeft: stats.stamina * 25, distance: 0, finished: false, isSpurting: false, color: '#e50000', symbol: 'J' },
        { id: 'shadow_a', name: 'Speed Runner', stats: { speed: 45, stamina: 25, power: 25 }, staminaLeft: 25 * 25, distance: 0, finished: false, isSpurting: false, color: '#444', symbol: 'A' },
        { id: 'shadow_b', name: 'Bruiser', stats: { speed: 30, stamina: 70, power: 25 }, staminaLeft: 70 * 25, distance: 0, finished: false, isSpurting: false, color: '#666', symbol: 'B' },
        { id: 'shadow_c', name: 'Elite', stats: { speed: 40, stamina: 40, power: 40 }, staminaLeft: 40 * 25, distance: 0, finished: false, isSpurting: false, color: '#222', symbol: 'C' }
     ]);
     setRaceFinished(false);
  };

  useEffect(() => {
     if (gameState === 'racing' && !raceFinished) {
        raceRef.current = requestAnimationFrame(raceLoop);
     }
     return () => cancelAnimationFrame(raceRef.current);
  }, [gameState, raceFinished]);

  const raceLoop = () => {
     setRunners(prevRunners => {
        let allFinished = true;
        let pCutInTriggered = false;

        const newRunners = prevRunners.map(r => {
           if (r.distance >= TRACK_LENGTH) return { ...r, finished: true };
           allFinished = false;

           let currentSpeed = r.stats.speed + (r.stats.power * 0.2);
           let spurt = r.isSpurting;
           
           // LAST SPURT mechanic (Last 30% of track)
           if (r.distance > TRACK_LENGTH * 0.7 && !spurt && r.staminaLeft > 100) {
              spurt = true;
              if (r.id === 'player') pCutInTriggered = true;
           }

           if (spurt) {
              // Power heavily boosts speed during spurt, drains stamina faster
              currentSpeed += r.stats.power * 0.5;
              r.staminaLeft -= (currentSpeed * 0.08);
           } else {
              if (r.staminaLeft > 0) {
                 r.staminaLeft -= (currentSpeed * 0.03);
              } else {
                 currentSpeed *= 0.3; // Exhausted
              }
           }

           const newDist = Math.min(TRACK_LENGTH, r.distance + currentSpeed * 0.1);
           return { ...r, distance: newDist, isSpurting: spurt };
        });

        // Handle Cut-in
        if (pCutInTriggered && !showCutIn) {
           setShowCutIn(true);
           setTimeout(() => setShowCutIn(false), 2000);
           setCommentary("LAST SPURT! Joker unleashes his remaining power!");
        } else {
           // Dynamic Commentary
           const sorted = [...newRunners].sort((a, b) => b.distance - a.distance);
           const leader = sorted[0];
           const percent = leader.distance / TRACK_LENGTH;
           
           if (!showCutIn) { // Don't override cut-in text
              if (percent > 0.9) {
                 setCommentary(`They are at the finish line! Can ${leader.name} hold on?!`);
              } else if (percent > 0.7) {
                 setCommentary(`Final stretch! ${leader.name} is leading the pack!`);
              } else if (percent > 0.4) {
                 const ex = newRunners.find(r => r.staminaLeft <= 0 && !r.finished);
                 if (ex) setCommentary(`${ex.name} is out of breath!`);
                 else setCommentary(`${leader.name} is holding the lead!`);
              }
           }
        }

        return newRunners;
     });
     
     raceRef.current = requestAnimationFrame(raceLoop);
  };

  // Track placements
  useEffect(() => {
     if (gameState === 'racing') {
        const finishedRunners = runners.filter(r => r.distance >= TRACK_LENGTH);
        if (finishedRunners.length === runners.length) {
           setTimeout(() => {
             setRaceFinished(true);
             setGameState('result');
           }, 1000); // Wait 1 sec before showing result
        } else if (finishedRunners.length > 0) {
           const pIndex = finishedRunners.findIndex(r => r.id === 'player');
           if (pIndex !== -1 && playerPlacement === 0) {
              setPlayerPlacement(finishedRunners.length);
           }
        }
     }
  }, [runners, gameState, playerPlacement]);

  const resetGame = () => {
     setDay(1);
     setHp(100);
     setStats({ speed: 15, stamina: 15, power: 15 });
     setLog(["Welcome to Cognitive Derby! Train your thief."]);
     setPlayerPlacement(0);
     setGameState('training');
  };

  const leaderDist = runners.length > 0 ? Math.max(...runners.map(r => r.distance)) : 0;
  const cameraDistance = leaderDist;

  // Placement helper
  const getPlacement = (runner) => {
     const sorted = [...runners].sort((a,b) => b.distance - a.distance);
     const idx = sorted.findIndex(r => r.id === runner.id);
     return idx + 1;
  };

  return (
    <div className="w-full flex flex-col items-center select-none overflow-hidden touch-none relative pb-10">
      <div className="w-full flex justify-between items-start max-w-4xl mx-auto mb-4 px-4 pt-4">
        <button 
          onClick={onBack}
          className="bg-white text-black px-4 py-1 font-black italic border-2 border-black transform -skew-x-12 shadow-[4px_4px_0_black] hover:bg-[#e50000] hover:text-white transition-colors relative z-20"
        >
          ◀ RETREAT
        </button>
      </div>

      <div className="w-[95%] max-w-4xl bg-black border-4 border-white p-2 md:p-4 shadow-[10px_10px_0_#e50000] relative z-10 overflow-hidden">
        <div className="absolute top-2 left-2 bg-white text-black font-black text-[10px] md:text-sm px-2 py-1 border-2 border-black z-20 shadow-md">
          COGNITIVE DERBY
        </div>

        {gameState === 'intro' && (
           <div className="flex flex-col items-center text-center mt-12 mb-8 px-4 text-white">
              <h1 className="text-4xl md:text-6xl font-black italic text-[#e50000] transform -skew-x-6 drop-shadow-[2px_2px_0_white]">THIEF TRAINING SIM</h1>
              <p className="mt-4 text-sm md:text-lg">Train your Phantom Thief for 10 days.</p>
              <p className="mb-8 text-xs md:text-base text-gray-400">Balance your Speed, Stamina, and Power to win the Palace Sprint!</p>
              <button 
                onClick={resetGame}
                className="bg-white text-black text-2xl md:text-3xl font-black italic px-10 py-4 transform -skew-x-12 hover:bg-[#e50000] hover:text-white transition-colors border-4 border-black shadow-[5px_5px_0_#e50000]"
              >
                START TRAINING
              </button>
           </div>
        )}

        {gameState === 'training' && (
           <div className="flex flex-col md:flex-row w-full mt-10 text-white gap-4">
              <div className="flex-1 border-2 border-white p-4">
                 <div className="flex justify-between items-end border-b-2 border-[#e50000] mb-4 pb-2">
                    <span className="font-black text-2xl italic text-[#e50000]">DAY {day} / {TOTAL_DAYS}</span>
                 </div>
                 
                 <div className="mb-4">
                    <p className="font-bold text-gray-400">ENERGY (HP): {hp}/100</p>
                    <div className="w-full h-4 bg-gray-800 border border-white mt-1">
                       <motion.div className="h-full bg-green-500" animate={{ width: `${hp}%` }} />
                    </div>
                    <p className="text-xs text-yellow-500 mt-1">Failure Risk: {Math.max(0, 100 - hp)}%</p>
                 </div>

                 <div className="space-y-2 font-black italic text-xl">
                    <div className="flex justify-between"><span>SPEED:</span> <span className="text-blue-400">{stats.speed}</span></div>
                    <div className="flex justify-between"><span>STAMINA:</span> <span className="text-green-400">{stats.stamina}</span></div>
                    <div className="flex justify-between"><span>POWER:</span> <span className="text-red-400">{stats.power}</span></div>
                 </div>

                 <div className="mt-6 border-t border-gray-600 pt-2 text-xs md:text-sm font-mono text-gray-400 h-24 overflow-hidden">
                    {log.map((l, i) => (
                       <p key={i} className={i === 0 ? "text-white font-bold" : ""}>{l}</p>
                    ))}
                 </div>
              </div>

              <div className="flex-1 grid grid-cols-1 gap-2">
                 <button onClick={() => doTraining('speed')} className="bg-blue-900 border-2 border-blue-400 p-4 text-left hover:bg-blue-700 group transition-colors">
                    <p className="font-black italic text-xl group-hover:text-white text-blue-200">TREADMILL (Speed)</p>
                    <p className="text-xs text-blue-400">-25 HP, +15 Speed</p>
                 </button>
                 <button onClick={() => doTraining('stamina')} className="bg-green-900 border-2 border-green-400 p-4 text-left hover:bg-green-700 group transition-colors">
                    <p className="font-black italic text-xl group-hover:text-white text-green-200">MEDITATION (Stamina)</p>
                    <p className="text-xs text-green-400">-25 HP, +15 Stamina</p>
                 </button>
                 <button onClick={() => doTraining('power')} className="bg-red-900 border-2 border-red-400 p-4 text-left hover:bg-red-700 group transition-colors">
                    <p className="font-black italic text-xl group-hover:text-white text-red-200">WEIGHTLIFT (Power)</p>
                    <p className="text-xs text-red-400">-25 HP, +15 Power</p>
                 </button>
                 <button onClick={() => doTraining('rest')} className="bg-gray-800 border-2 border-white p-4 text-left hover:bg-gray-600 group transition-colors mt-2">
                    <p className="font-black italic text-xl group-hover:text-white text-gray-200">REST</p>
                    <p className="text-xs text-gray-400">+50 HP</p>
                 </button>
              </div>
           </div>
        )}

        {(gameState === 'racing' || gameState === 'result') && (
           <div className="mt-12 mb-4 w-full text-white relative">
              <h2 className="text-3xl font-black italic text-center mb-4 text-[#e50000]">THE PALACE SPRINT</h2>
              
              {/* SIDE SCROLLING RACE TRACK */}
              <div className="w-full h-64 md:h-80 bg-gray-900 border-4 border-[#333] relative overflow-hidden shadow-inner flex flex-col justify-end">
                 
                 {/* Moving Grid Background */}
                 <div 
                   className="absolute inset-0 opacity-20 bg-[repeating-linear-gradient(90deg,transparent,transparent_40px,white_40px,white_42px)]"
                   style={{ backgroundPositionX: `${-cameraDistance % 42}px` }}
                 ></div>

                 {/* Lane lines */}
                 {[0,1,2,3].map(i => (
                    <div key={i} className="absolute w-full h-[1px] bg-white/10" style={{ bottom: `${20 + i*40}px` }}></div>
                 ))}

                 {/* Finish Line (moves into view) */}
                 <div 
                   className="absolute top-0 h-full w-12 bg-[repeating-linear-gradient(45deg,white,white_10px,black_10px,black_20px)] border-l-4 border-red-500 z-0"
                   style={{ left: `${70 + ((TRACK_LENGTH - cameraDistance) / 10)}%` }} // 10 units = 1% screen
                 >
                    <div className="absolute -left-16 top-2 text-[#e50000] font-black italic transform -rotate-90 origin-top-right text-3xl">FINISH</div>
                 </div>
                 
                 {/* Runners */}
                 {runners.map((r, i) => {
                    // Leader stays at 70% of the screen width.
                    // 1% of screen = 10 distance units
                    const leftPercent = 70 - ((cameraDistance - r.distance) / 10);
                    const placement = getPlacement(r);

                    return (
                       <div 
                         key={r.id} 
                         className="absolute flex items-end transition-none"
                         style={{ 
                            left: `${leftPercent}%`, 
                            bottom: `${20 + i * 40}px`,
                            zIndex: 10 + (4-placement) 
                         }}
                       >
                          {/* Sprite / Avatar */}
                          <motion.div 
                             animate={{ y: [0, -8, 0] }}
                             transition={{ repeat: Infinity, duration: r.staminaLeft > 0 ? 0.3 : 0.6, ease: 'linear' }} // Slower bounce if exhausted
                             className={`relative w-12 h-12 md:w-16 md:h-16 border-2 border-white shadow-[2px_2px_0_black] flex flex-col items-center justify-center font-black ${r.staminaLeft <= 0 ? 'opacity-50 grayscale' : ''}`}
                             style={{ backgroundColor: r.color }}
                          >
                             <span className="text-white text-xl md:text-3xl font-serif italic drop-shadow-md">{r.symbol}</span>
                             <span className="absolute -bottom-5 text-[8px] md:text-[10px] text-white whitespace-nowrap bg-black px-1 border border-gray-700 font-mono">STA:{Math.max(0, Math.floor(r.staminaLeft))}</span>
                          </motion.div>

                          {/* Skill Cut-In / Fire effect */}
                          {r.isSpurting && !r.finished && (
                             <motion.div 
                               initial={{ opacity: 0, scale: 0 }}
                               animate={{ opacity: [0, 1, 0], scale: [1, 1.5, 1] }}
                               transition={{ repeat: Infinity, duration: 0.5 }}
                               className="absolute -right-4 md:-right-6 text-2xl md:text-4xl filter drop-shadow-[0_0_5px_red]"
                             >
                               🔥
                             </motion.div>
                          )}

                          {/* Placement Marker */}
                          <div className={`absolute -top-4 -left-2 w-6 h-6 flex items-center justify-center text-xs font-black border-2 border-black rounded-full shadow-sm
                             ${placement === 1 ? 'bg-yellow-400 text-black' : placement === 2 ? 'bg-gray-300 text-black' : placement === 3 ? 'bg-orange-400 text-black' : 'bg-black text-white'}`}
                          >
                             {placement}
                          </div>

                          {/* Sweat/Exhaustion marks */}
                          {r.staminaLeft <= 0 && !r.finished && (
                             <div className="absolute -top-6 right-0 text-blue-300 animate-bounce">💦</div>
                          )}
                       </div>
                    );
                 })}
              </div>

              {/* LIVE COMMENTARY BOX */}
              <div className="w-full bg-black border-4 border-white mt-4 p-2 md:p-4 shadow-[4px_4px_0_#e50000]">
                 <div className="flex items-center gap-2">
                    <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
                    <span className="text-[#e50000] font-black italic text-sm tracking-widest">LIVE</span>
                 </div>
                 <p className="text-white font-bold font-mono text-sm md:text-lg mt-1 tracking-tight uppercase">
                    {commentary}
                 </p>
              </div>

              {/* SKILL CUT IN OVERLAY */}
              <AnimatePresence>
                 {showCutIn && (
                    <motion.div 
                      initial={{ x: -1000, skewX: -30, opacity: 0 }}
                      animate={{ x: 0, skewX: -10, opacity: 1 }}
                      exit={{ x: 1000, opacity: 0 }}
                      transition={{ type: "spring", damping: 12 }}
                      className="absolute top-1/4 left-0 w-full bg-[#e50000] border-y-4 border-white py-4 z-40 overflow-hidden shadow-2xl flex items-center justify-center"
                    >
                       <div className="w-full h-full absolute bg-[repeating-linear-gradient(45deg,transparent,transparent_10px,black_10px,black_20px)] opacity-20"></div>
                       <h2 className="text-3xl md:text-6xl text-white font-black italic drop-shadow-[4px_4px_0_black] z-10 whitespace-nowrap tracking-tighter">
                          LAST SPURT ACTIVATED!!
                       </h2>
                    </motion.div>
                 )}
              </AnimatePresence>
           </div>
        )}
      </div>

      <AnimatePresence>
        {gameState === 'result' && (
           <motion.div 
             initial={{ opacity: 0 }}
             animate={{ opacity: 1 }}
             className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm px-4"
           >
             <motion.div 
               initial={{ scale: 0.5, y: 100 }}
               animate={{ scale: 1, y: 0 }}
               className="bg-black text-white p-8 md:p-12 border-4 md:border-8 border-[#e50000] shadow-[15px_15px_0_white] flex flex-col items-center max-w-lg text-center transform -skew-x-2"
             >
                <h2 className="text-4xl md:text-6xl font-black italic mb-4">
                   {playerPlacement === 1 ? '1ST PLACE!' : playerPlacement === 2 ? '2ND PLACE!' : playerPlacement === 3 ? '3RD PLACE!' : 'LAST PLACE...'}
                </h2>
                
                {playerPlacement === 1 ? (
                   <p className="text-[#e50000] font-bold text-lg mb-6">Your training paid off! A spectacular victory!</p>
                ) : (
                   <p className="text-gray-400 font-bold text-lg mb-6">You didn't win. Tweak your training strategy next time!</p>
                )}

                <div className="flex gap-4 font-black italic text-xl mb-8">
                   <div className="text-blue-400">SPD: {stats.speed}</div>
                   <div className="text-green-400">STA: {stats.stamina}</div>
                   <div className="text-red-400">POW: {stats.power}</div>
                </div>

                <button 
                  onClick={resetGame}
                  className="bg-white text-black text-2xl font-black italic px-8 py-3 hover:bg-[#e50000] hover:text-white transition-colors border-2 border-black"
                >
                  PLAY AGAIN
                </button>
             </motion.div>
           </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

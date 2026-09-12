import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const TOTAL_DAYS = 10;
const TRACK_LENGTH = 1000;

export default function AllOutAttack({ onBack }) { // File is still named AllOutAttack.jsx but component represents Cognitive Derby
  const [gameState, setGameState] = useState('intro'); // intro, training, racing, result
  const [day, setDay] = useState(1);
  const [hp, setHp] = useState(100);
  const [stats, setStats] = useState({ speed: 15, stamina: 15, power: 15 });
  const [log, setLog] = useState(["Welcome to Cognitive Derby! Train your thief."]);
  
  // Race state
  const [runners, setRunners] = useState([]);
  const [raceFinished, setRaceFinished] = useState(false);
  const [playerPlacement, setPlayerPlacement] = useState(0);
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

    // Calculate failure rate
    // If HP is 100, rate = 0%. If HP is 30, rate = 70%.
    const failureRate = Math.max(0, 100 - hp);
    const roll = Math.random() * 100;

    if (roll < failureRate) {
       // Failed!
       setHp(prev => Math.max(0, prev - 10));
       addLog(`Training FAILED! (Fatigue). Lost 10 HP.`);
    } else {
       // Success!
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
     // Initialize runners
     setRunners([
        { id: 'player', name: 'Joker (You)', stats: { ...stats }, staminaLeft: stats.stamina * 10, distance: 0, finished: false, color: '#e50000' },
        { id: 'shadow_a', name: 'Shadow Racer (Speed)', stats: { speed: 45, stamina: 20, power: 20 }, staminaLeft: 20 * 10, distance: 0, finished: false, color: '#444' },
        { id: 'shadow_b', name: 'Shadow Bruiser (Stamina)', stats: { speed: 25, stamina: 60, power: 25 }, staminaLeft: 60 * 10, distance: 0, finished: false, color: '#666' },
        { id: 'shadow_c', name: 'Shadow Elite (Balanced)', stats: { speed: 35, stamina: 35, power: 35 }, staminaLeft: 35 * 10, distance: 0, finished: false, color: '#222' }
     ]);
     setRaceFinished(false);
  };

  useEffect(() => {
     if (gameState === 'racing' && !raceFinished) {
        raceRef.current = requestAnimationFrame(raceLoop);
     }
     return () => cancelAnimationFrame(raceRef.current);
  }, [gameState, raceFinished, runners]);

  const raceLoop = () => {
     setRunners(prevRunners => {
        let allFinished = true;
        const newRunners = prevRunners.map(r => {
           if (r.distance >= TRACK_LENGTH) {
              return { ...r, finished: true };
           }
           allFinished = false;

           // Deplete stamina based on speed and power
           // Power gives base speed bonus. Speed gives max speed.
           let currentSpeed = r.stats.speed + (r.stats.power * 0.2);
           
           if (r.staminaLeft > 0) {
              // Sprinting
              r.staminaLeft -= (currentSpeed * 0.05);
           } else {
              // Exhausted! Huge speed penalty
              currentSpeed *= 0.3;
           }

           const newDist = Math.min(TRACK_LENGTH, r.distance + currentSpeed * 0.1);
           return { ...r, distance: newDist };
        });

        if (allFinished) {
           // Sort by who reached finish first? 
           // Actually, since they all might hit TRACK_LENGTH in the same frame, we should sort by actual overflow distance, but Math.min caps it.
           // Better to track placement organically. 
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
           setRaceFinished(true);
           setGameState('result');
        } else if (finishedRunners.length > 0) {
           // Find player placement
           const pIndex = finishedRunners.findIndex(r => r.id === 'player');
           if (pIndex !== -1 && playerPlacement === 0) {
              // Player just finished! Their placement is the current number of finished runners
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

  return (
    <div className="w-full flex flex-col items-center select-none">
      <div className="w-full flex justify-between items-start max-w-4xl mx-auto mb-4 px-4">
        <button 
          onClick={onBack}
          className="bg-white text-black px-4 py-1 font-black italic border-2 border-black transform -skew-x-12 shadow-[4px_4px_0_black] hover:bg-[#e50000] hover:text-white transition-colors"
        >
          ◀ RETREAT
        </button>
      </div>

      <div className="w-[95%] max-w-4xl bg-black border-4 border-white p-4 shadow-[10px_10px_0_#e50000] relative z-10 overflow-hidden">
        <div className="absolute top-2 left-2 bg-white text-black font-black text-xs md:text-sm px-2 py-1 border-2 border-black z-20">
          COGNITIVE DERBY
        </div>

        {gameState === 'intro' && (
           <div className="flex flex-col items-center text-center mt-12 mb-8 px-4 text-white">
              <h1 className="text-4xl md:text-6xl font-black italic text-[#e50000] transform -skew-x-6 drop-shadow-[2px_2px_0_white]">THIEF TRAINING SIM</h1>
              <p className="mt-4 text-lg">Train your Phantom Thief for 10 days.</p>
              <p className="mb-8 text-gray-400">Balance your Speed, Stamina, and Power to win the Palace Sprint!</p>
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
              {/* Left Column: Stats */}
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

                 {/* Logs */}
                 <div className="mt-6 border-t border-gray-600 pt-2 text-xs md:text-sm font-mono text-gray-400 h-24 overflow-hidden">
                    {log.map((l, i) => (
                       <p key={i} className={i === 0 ? "text-white font-bold" : ""}>{l}</p>
                    ))}
                 </div>
              </div>

              {/* Right Column: Actions */}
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
           <div className="mt-12 mb-4 w-full px-2 text-white">
              <h2 className="text-3xl font-black italic text-center mb-6 text-[#e50000]">THE PALACE SPRINT</h2>
              
              <div className="w-full bg-[#111] border-4 border-[#333] relative py-4 flex flex-col gap-4 overflow-hidden">
                 {/* Finish Line */}
                 <div className="absolute right-0 top-0 w-8 h-full bg-[repeating-linear-gradient(45deg,white,white_10px,black_10px,black_20px)] border-l-4 border-[#e50000] z-0 opacity-50"></div>
                 
                 {runners.map((r, i) => (
                    <div key={r.id} className="w-full relative h-12 flex items-center border-b border-gray-800 z-10">
                       <div 
                         className="absolute left-0 h-full flex items-center transition-all duration-75 ease-linear"
                         style={{ width: `${(r.distance / TRACK_LENGTH) * 90}%` }} // Max width 90% so icon stays visible
                       >
                          <div 
                            className="w-10 h-10 border-2 border-white flex items-center justify-center font-black absolute right-[-20px] shadow-lg"
                            style={{ backgroundColor: r.color }}
                          >
                             {i + 1}
                          </div>
                       </div>
                       
                       {/* Overlay name and stamina */}
                       <div className="ml-14 flex flex-col justify-center opacity-70">
                          <span className="font-bold text-sm leading-none text-white drop-shadow-md">{r.name}</span>
                          <span className="text-[10px] text-gray-400 mt-1 font-mono">
                             STA: {Math.max(0, Math.floor(r.staminaLeft))}
                          </span>
                       </div>

                       {r.staminaLeft <= 0 && r.distance < TRACK_LENGTH && (
                          <span className="absolute right-12 text-[#e50000] font-black italic text-xs animate-pulse">EXHAUSTED!</span>
                       )}
                       {r.finished && (
                          <span className="absolute right-12 text-green-400 font-black italic text-xs">FINISHED!</span>
                       )}
                    </div>
                 ))}
              </div>
           </div>
        )}
      </div>

      <AnimatePresence>
        {gameState === 'result' && (
           <motion.div 
             initial={{ opacity: 0 }}
             animate={{ opacity: 1 }}
             className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm"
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

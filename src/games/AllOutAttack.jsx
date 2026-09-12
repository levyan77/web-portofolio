import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const TOTAL_DAYS = 10;
const TRACK_LENGTH = 3000;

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
        { id: 'player', name: 'JOKER (YOU)', stats: { ...stats }, staminaLeft: stats.stamina * 25, distance: 0, finished: false, isSpurting: false, color: '#e50000', emoji: '🃏', labelColor: 'bg-[#e50000] text-white' },
        { id: 'skull', name: 'SKULL (Bruiser)', stats: { speed: 30, stamina: 70, power: 25 }, staminaLeft: 70 * 25, distance: 0, finished: false, isSpurting: false, color: '#facc15', emoji: '☠️', labelColor: 'bg-[#facc15] text-black' },
        { id: 'panther', name: 'PANTHER (Speed)', stats: { speed: 45, stamina: 25, power: 25 }, staminaLeft: 25 * 25, distance: 0, finished: false, isSpurting: false, color: '#fb7185', emoji: '🐆', labelColor: 'bg-[#fb7185] text-black' },
        { id: 'fox', name: 'FOX (Elite)', stats: { speed: 40, stamina: 40, power: 40 }, staminaLeft: 40 * 25, distance: 0, finished: false, isSpurting: false, color: '#38bdf8', emoji: '🦊', labelColor: 'bg-[#38bdf8] text-black' }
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
           
           if (r.distance > TRACK_LENGTH * 0.7 && !spurt && r.staminaLeft > 100) {
              spurt = true;
              if (r.id === 'player') pCutInTriggered = true;
           }

           if (spurt) {
              currentSpeed += r.stats.power * 0.6;
              r.staminaLeft -= (currentSpeed * 0.08);
           } else {
              if (r.staminaLeft > 0) {
                 r.staminaLeft -= (currentSpeed * 0.03);
              } else {
                 currentSpeed *= 0.3; 
              }
           }

           const newDist = Math.min(TRACK_LENGTH, r.distance + currentSpeed * 0.1);
           return { ...r, distance: newDist, isSpurting: spurt };
        });

        if (pCutInTriggered && !showCutIn) {
           setShowCutIn(true);
           setTimeout(() => setShowCutIn(false), 2000);
           setCommentary("PERSONA!! Joker activates LAST SPURT!");
        } else {
           const sorted = [...newRunners].sort((a, b) => b.distance - a.distance);
           const leader = sorted[0];
           const percent = leader.distance / TRACK_LENGTH;
           
           if (!showCutIn) { 
              if (percent > 0.9) {
                 setCommentary(`The finish line! Can ${leader.name} hold on?!`);
              } else if (percent > 0.7) {
                 setCommentary(`Final stretch! ${leader.name} takes the lead!`);
              } else if (percent > 0.4) {
                 const ex = newRunners.find(r => r.staminaLeft <= 0 && !r.finished);
                 if (ex) setCommentary(`${ex.name} is running out of stamina!`);
                 else setCommentary(`${leader.name} is blazing ahead!`);
              }
           }
        }

        return newRunners;
     });
     
     raceRef.current = requestAnimationFrame(raceLoop);
  };

  useEffect(() => {
     if (gameState === 'racing') {
        const finishedRunners = runners.filter(r => r.distance >= TRACK_LENGTH);
        if (finishedRunners.length === runners.length) {
           setTimeout(() => {
             setRaceFinished(true);
             setGameState('result');
           }, 1000); 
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
        {/* Polka dot subtle background */}
        <div className="absolute inset-0 bg-[radial-gradient(#333_2px,transparent_2px)] [background-size:16px_16px] opacity-30 z-0"></div>

        <div className="absolute top-2 left-2 bg-white text-black font-black text-[10px] md:text-sm px-2 py-1 border-2 border-black z-20 shadow-[2px_2px_0_#e50000] transform -rotate-2">
          COGNITIVE DERBY
        </div>

        {gameState === 'intro' && (
           <div className="flex flex-col items-center text-center mt-12 mb-8 px-4 text-white relative z-10">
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
           <div className="flex flex-col md:flex-row w-full mt-10 text-white gap-6 relative z-10">
              <div className="flex-1 bg-white text-black p-4 border-4 border-black shadow-[5px_5px_0_#e50000] transform skew-x-2">
                 <div className="flex justify-between items-end border-b-4 border-black mb-4 pb-2">
                    <span className="font-black text-3xl italic text-[#e50000]">DAY {day} / {TOTAL_DAYS}</span>
                 </div>
                 
                 <div className="mb-6 transform -skew-x-2">
                    <p className="font-black text-xl mb-1">ENERGY (HP): {hp}/100</p>
                    <div className="w-full h-6 bg-gray-300 border-2 border-black relative overflow-hidden">
                       <motion.div className="h-full bg-[#e50000]" animate={{ width: `${hp}%` }} />
                    </div>
                    <p className="text-sm font-bold text-[#e50000] mt-1 italic">Failure Risk: {Math.max(0, 100 - hp)}%</p>
                 </div>

                 <div className="space-y-3 font-black italic text-2xl transform -skew-x-2">
                    <div className="flex justify-between border-b-2 border-gray-200"><span>SPEED</span> <span className="text-blue-600">{stats.speed}</span></div>
                    <div className="flex justify-between border-b-2 border-gray-200"><span>STAMINA</span> <span className="text-green-600">{stats.stamina}</span></div>
                    <div className="flex justify-between border-b-2 border-gray-200"><span>POWER</span> <span className="text-red-600">{stats.power}</span></div>
                 </div>

                 <div className="mt-6 p-2 bg-black text-white text-xs md:text-sm font-mono h-24 overflow-hidden transform -skew-x-2 border-2 border-[#e50000]">
                    {log.map((l, i) => (
                       <p key={i} className={i === 0 ? "text-[#e50000] font-bold" : "text-gray-400"}>{l}</p>
                    ))}
                 </div>
              </div>

              <div className="flex-1 grid grid-cols-1 gap-4">
                 <button onClick={() => doTraining('speed')} className="bg-[#111] border-4 border-blue-500 p-4 text-left hover:bg-blue-600 group transition-all transform -skew-x-6 hover:-skew-x-2 hover:-translate-y-1 shadow-[4px_4px_0_black]">
                    <p className="font-black italic text-2xl group-hover:text-white text-blue-400 drop-shadow-md">TREADMILL (Speed)</p>
                    <p className="text-sm text-gray-300 group-hover:text-white font-bold">-25 HP, +15 Speed</p>
                 </button>
                 <button onClick={() => doTraining('stamina')} className="bg-[#111] border-4 border-green-500 p-4 text-left hover:bg-green-600 group transition-all transform -skew-x-6 hover:-skew-x-2 hover:-translate-y-1 shadow-[4px_4px_0_black]">
                    <p className="font-black italic text-2xl group-hover:text-white text-green-400 drop-shadow-md">MEDITATION (Stamina)</p>
                    <p className="text-sm text-gray-300 group-hover:text-white font-bold">-25 HP, +15 Stamina</p>
                 </button>
                 <button onClick={() => doTraining('power')} className="bg-[#111] border-4 border-red-500 p-4 text-left hover:bg-[#e50000] group transition-all transform -skew-x-6 hover:-skew-x-2 hover:-translate-y-1 shadow-[4px_4px_0_black]">
                    <p className="font-black italic text-2xl group-hover:text-white text-red-500 drop-shadow-md">WEIGHTLIFT (Power)</p>
                    <p className="text-sm text-gray-300 group-hover:text-white font-bold">-25 HP, +15 Power</p>
                 </button>
                 <button onClick={() => doTraining('rest')} className="bg-white border-4 border-black p-4 text-left hover:bg-yellow-400 group transition-all transform -skew-x-6 hover:-skew-x-2 hover:-translate-y-1 shadow-[4px_4px_0_black] mt-2">
                    <p className="font-black italic text-2xl text-black drop-shadow-md">REST</p>
                    <p className="text-sm text-gray-700 font-bold">+50 HP</p>
                 </button>
              </div>
           </div>
        )}

        {(gameState === 'racing' || gameState === 'result') && (
           <div className="mt-12 mb-4 w-full text-white relative z-10">
              <h2 className="text-3xl md:text-4xl font-black italic text-center mb-4 text-white drop-shadow-[2px_2px_0_#e50000]">THE PALACE SPRINT</h2>
              
              {/* SIDE SCROLLING MEMENTOS TRACK */}
              <div className="w-full h-64 md:h-[22rem] bg-[#1a0000] border-4 border-[#e50000] relative overflow-hidden shadow-[inset_0_0_50px_#000] flex flex-col justify-end">
                 
                 {/* Mementos Floor Grid */}
                 <div 
                   className="absolute inset-0 bg-[repeating-linear-gradient(90deg,transparent,transparent_40px,#e50000_40px,#e50000_42px)] opacity-30 transform skew-x-[-15deg] origin-bottom scale-110"
                   style={{ backgroundPositionX: `${-cameraDistance % 42}px` }}
                 ></div>

                 {/* Glowing Lane lines */}
                 {[0,1,2,3].map(i => (
                    <div key={i} className="absolute w-full h-[2px] bg-[#e50000] shadow-[0_0_10px_#e50000]" style={{ bottom: `${20 + i*50}px` }}></div>
                 ))}

                 {/* Finish Line */}
                 <div 
                   className="absolute top-0 h-full w-16 bg-[repeating-linear-gradient(45deg,white,white_10px,black_10px,black_20px)] border-l-8 border-yellow-400 z-0 shadow-[0_0_20px_yellow]"
                   style={{ left: `${70 + ((TRACK_LENGTH - cameraDistance) / 10)}%` }} 
                 >
                    <div className="absolute -left-20 top-4 text-white drop-shadow-[2px_2px_0_black] font-black italic transform -rotate-90 origin-top-right text-4xl">FINISH</div>
                 </div>
                 
                 {/* Runners */}
                 {runners.map((r, i) => {
                    const leftPercent = 70 - ((cameraDistance - r.distance) / 10);
                    const placement = getPlacement(r);
                    const isExhausted = r.staminaLeft <= 0 && !r.finished;
                    const skewDegree = r.isSpurting ? -20 : isExhausted ? 0 : -10; // Lean forward when running fast

                    return (
                       <div 
                         key={r.id} 
                         className="absolute flex items-end transition-none"
                         style={{ 
                            left: `${leftPercent}%`, 
                            bottom: `${20 + i * 50}px`,
                            zIndex: 10 + (4-placement) 
                         }}
                       >
                          {/* Dust Trail (Behind Runner) */}
                          {!r.finished && r.staminaLeft > 0 && (
                             <motion.div 
                               animate={{ x: [-10, -30], opacity: [0.8, 0], scale: [1, 2] }}
                               transition={{ repeat: Infinity, duration: 0.3 }}
                               className="absolute bottom-2 -left-4 w-4 h-4 bg-white rounded-full filter blur-sm"
                             />
                          )}

                          {/* Persona 5 Diamond Avatar */}
                          <motion.div 
                             animate={{ y: [0, -10, 0] }}
                             transition={{ repeat: Infinity, duration: isExhausted ? 0.6 : 0.25, ease: 'linear' }} 
                             className={`relative w-14 h-14 md:w-20 md:h-20 bg-black border-4 border-white shadow-[4px_4px_0_black] flex flex-col items-center justify-center font-black ${isExhausted ? 'opacity-75 grayscale' : ''}`}
                             style={{ 
                               transform: `rotate(45deg) skew(${skewDegree}deg)`,
                               borderColor: r.color 
                             }}
                          >
                             <div className="transform -rotate-45 text-2xl md:text-4xl drop-shadow-md">
                                {r.emoji}
                             </div>
                          </motion.div>

                          {/* Dynamic Labels Overlay (Outside the rotating box to stay readable) */}
                          <div className={`absolute -bottom-4 -right-12 md:-right-16 text-[8px] md:text-xs font-black px-2 py-1 border-2 border-black whitespace-nowrap transform -skew-x-12 z-20 ${r.labelColor} shadow-[2px_2px_0_black]`}>
                             {r.name}
                          </div>
                          
                          <div className="absolute -bottom-8 -right-4 text-[10px] md:text-xs font-mono font-bold text-white bg-black px-1 border border-white z-20">
                             STA: {Math.max(0, Math.floor(r.staminaLeft))}
                          </div>

                          {/* Skill Cut-In / Fire effect */}
                          {r.isSpurting && !r.finished && (
                             <motion.div 
                               initial={{ opacity: 0, scale: 0 }}
                               animate={{ opacity: [0, 1, 0], scale: [1, 2, 1] }}
                               transition={{ repeat: Infinity, duration: 0.4 }}
                               className="absolute -right-6 md:-right-10 top-0 text-3xl md:text-5xl filter drop-shadow-[0_0_10px_#e50000]"
                             >
                               🔥
                             </motion.div>
                          )}

                          {/* Placement Marker */}
                          <div className={`absolute -top-6 -left-4 w-8 h-8 flex items-center justify-center text-sm md:text-base font-black border-4 border-black rounded-full shadow-lg z-30
                             ${placement === 1 ? 'bg-yellow-400 text-black' : placement === 2 ? 'bg-gray-300 text-black' : placement === 3 ? 'bg-orange-400 text-black' : 'bg-white text-black'}`}
                          >
                             {placement}
                          </div>

                          {/* Exhaustion marks */}
                          {isExhausted && (
                             <div className="absolute -top-8 right-0 text-blue-300 animate-bounce text-xl">💦</div>
                          )}
                       </div>
                    );
                 })}
              </div>

              {/* LIVE COMMENTARY BOX */}
              <div className="w-full bg-white text-black border-4 border-black mt-4 p-2 md:p-4 shadow-[5px_5px_0_#e50000] transform -skew-x-2">
                 <div className="flex items-center gap-2 border-b-2 border-gray-200 pb-1 mb-2">
                    <div className="w-4 h-4 bg-red-500 rounded-full animate-pulse shadow-[0_0_5px_red]"></div>
                    <span className="text-[#e50000] font-black italic text-sm md:text-base tracking-widest">LIVE COMMENTARY</span>
                 </div>
                 <p className="text-black font-black font-serif italic text-lg md:text-2xl uppercase tracking-tighter">
                    "{commentary}"
                 </p>
              </div>

               {/* PERSONA SKILL CUT-IN */}
               <AnimatePresence>
                  {showCutIn && (
                     <motion.div 
                       initial={{ x: '-100vw', skewX: -45 }}
                       animate={{ x: '0vw', skewX: -45 }}
                       exit={{ x: '100vw', skewX: -45 }}
                       transition={{ type: "spring", damping: 15 }}
                       className="fixed top-1/3 left-1/2 -ml-[100vw] w-[200vw] bg-[#e50000] border-y-8 border-white py-6 md:py-8 z-50 overflow-hidden shadow-2xl flex items-center justify-center"
                     >
                        {/* High contrast polka dots */}
                        <div className="w-full h-full absolute bg-[radial-gradient(black_4px,transparent_4px)] [background-size:16px_16px] opacity-40"></div>
                        <h2 className="text-4xl md:text-7xl text-white font-black italic drop-shadow-[5px_5px_0_black] z-10 whitespace-nowrap tracking-tighter">
                           LAST SPURT!! PERSONA!!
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
             className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-md px-4"
           >
             {/* Diagonal stripe background */}
             <div className="absolute inset-0 bg-[repeating-linear-gradient(45deg,transparent,transparent_20px,rgba(229,0,0,0.1)_20px,rgba(229,0,0,0.1)_40px)] z-0"></div>
             
             <motion.div 
               initial={{ scale: 0.5, y: 100, rotate: -5 }}
               animate={{ scale: 1, y: 0, rotate: -2 }}
               className="bg-white text-black p-8 md:p-12 border-8 border-black shadow-[20px_20px_0_#e50000] flex flex-col items-center max-w-lg text-center z-10"
             >
                <div className="absolute -top-6 -left-6 bg-[#e50000] text-white px-4 py-2 font-black text-2xl border-4 border-black transform -rotate-12 shadow-[4px_4px_0_black]">
                   RESULT
                </div>
                
                <h2 className="text-5xl md:text-7xl font-black italic mb-2 mt-4 tracking-tighter">
                   {playerPlacement === 1 ? '1ST PLACE!' : playerPlacement === 2 ? '2ND PLACE!' : playerPlacement === 3 ? '3RD PLACE!' : 'LAST PLACE...'}
                </h2>
                
                <div className="w-full h-2 bg-black mb-6"></div>

                {playerPlacement === 1 ? (
                   <p className="text-[#e50000] font-bold text-xl mb-6 italic">A SPECTACULAR THEFT! THEY NEVER SAW IT COMING!</p>
                ) : (
                   <p className="text-gray-600 font-bold text-xl mb-6 italic">YOU FELL BEHIND. TRAIN HARDER NEXT TIME!</p>
                )}

                <div className="flex gap-4 font-black italic text-2xl mb-8 border-4 border-black p-4 bg-gray-100">
                   <div className="text-blue-600">SPD: {stats.speed}</div>
                   <div className="text-green-600">STA: {stats.stamina}</div>
                   <div className="text-red-600">POW: {stats.power}</div>
                </div>

                <div className="flex flex-col md:flex-row gap-4 w-full justify-center mt-2">
                  <button 
                    onClick={resetGame}
                    className="flex-1 bg-[#e50000] text-white text-2xl font-black italic px-4 py-4 hover:bg-black transition-colors border-4 border-black shadow-[6px_6px_0_black] transform skew-x-[-10deg] hover:translate-y-1 hover:shadow-[2px_2px_0_black]"
                  >
                    PLAY AGAIN
                  </button>
                  <button 
                    onClick={onBack}
                    className="flex-1 bg-white text-black text-2xl font-black italic px-4 py-4 hover:bg-yellow-400 transition-colors border-4 border-black shadow-[6px_6px_0_black] transform skew-x-[-10deg] hover:translate-y-1 hover:shadow-[2px_2px_0_black]"
                  >
                    RETREAT
                  </button>
                </div>
             </motion.div>
           </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

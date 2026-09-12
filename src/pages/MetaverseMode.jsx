import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import AllOutAttack from '../games/AllOutAttack';
import PhantomRunner from '../games/PhantomRunner';
import PhantomRacing from '../games/PhantomRacing';
import PhantomTetris from '../games/PhantomTetris';
import VelvetDuel from '../games/VelvetDuel';
import Lockpick from '../games/Lockpick';

export default function MetaverseMode() {
  const [activeGame, setActiveGame] = useState(null); // 'all-out', 'runner', etc.

  // Audio for selecting games
  useEffect(() => {
    const selectAudio = document.getElementById('select-sfx');
    if (selectAudio && activeGame) {
      selectAudio.currentTime = 0;
      selectAudio.play().catch(e => console.log("Audio play blocked", e));
    }
  }, [activeGame]);

  const games = [
    {
      id: 'all-out',
      title: 'COGNITIVE DERBY',
      subtitle: 'THIEF TRAINING SIM',
      desc: 'Train your stats and win the race.',
      color: 'bg-black',
      status: 'AVAILABLE',
      component: <AllOutAttack onBack={() => setActiveGame(null)} />
    },
    {
      id: 'runner',
      title: 'PHANTOM RUNNER',
      subtitle: 'MEMENTOS ESCAPE',
      desc: 'Dodge the shadows. Keep running.',
      color: 'bg-[#e50000]',
      status: 'AVAILABLE',
      component: <PhantomRunner onBack={() => setActiveGame(null)} />
    },
    {
      id: 'racing',
      title: 'MEMENTOS HIGHWAY',
      subtitle: 'RACING SIM',
      desc: 'Top speed action. Avoid the traffic.',
      color: 'bg-[#0000e5]',
      status: 'AVAILABLE',
      component: <PhantomRacing onBack={() => setActiveGame(null)} />
    },
    {
      id: 'tetris',
      title: 'STEAL THE BLOCKS',
      subtitle: 'TETRIS PUZZLE',
      desc: 'Classic block stacking.',
      color: 'bg-yellow-500',
      status: 'AVAILABLE',
      component: <PhantomTetris onBack={() => setActiveGame(null)} />
    },
    {
      id: 'cards',
      title: 'VELVET DUEL',
      subtitle: 'CARD BATTLE',
      desc: 'A clash of fate.',
      color: 'bg-blue-800',
      status: 'AVAILABLE',
      component: <VelvetDuel onBack={() => setActiveGame(null)} />
    },
    {
      id: 'lockpick',
      title: 'COGNITIVE LOCKPICK',
      subtitle: 'INFILTRATION GEAR',
      desc: 'Crack the Metaverse Chest.',
      color: 'bg-orange-500',
      status: 'AVAILABLE',
      component: <Lockpick onBack={() => setActiveGame(null)} />
    }
  ];

  return (
    <div className="w-full text-white min-h-screen relative z-20 px-4 pt-24 pb-24 md:p-8 md:pt-24 overflow-hidden bg-[#a30000] flex flex-col items-center">
      {/* Background Graphic Elements */}
      <div className="fixed inset-0 z-[-1] pointer-events-none">
        <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(#000 2px, transparent 2px)', backgroundSize: '10px 10px' }}></div>
        <div className="absolute -top-1/4 -right-1/4 w-[150%] h-[150%] bg-[#cc0000] transform rotate-12 -z-10 shadow-[0_0_50px_rgba(0,0,0,0.5)]"></div>
        <div className="absolute bottom-0 left-0 w-full h-1/3 bg-black" style={{ clipPath: 'polygon(0 40%, 20% 0, 40% 60%, 70% 20%, 100% 70%, 100% 100%, 0 100%)' }}></div>
        
        <motion.div 
          animate={{ rotate: 360 }} 
          transition={{ duration: 100, repeat: Infinity, ease: "linear" }}
          className="absolute top-1/4 -left-20 w-[40rem] h-[40rem] border-[40px] border-black/10 rounded-full border-dashed"
        />
        
        <motion.div animate={{ y: [0, -30, 0], rotate: [0, 10, 0] }} transition={{ duration: 3, repeat: Infinity }} className="absolute top-20 right-20 text-6xl text-white/30 font-black">★</motion.div>
        <motion.div animate={{ y: [0, 20, 0], rotate: [0, -20, 0] }} transition={{ duration: 4, repeat: Infinity }} className="absolute bottom-40 right-1/4 text-8xl text-black/20 font-black">★</motion.div>
      </div>

      <AnimatePresence mode="wait">
        {!activeGame ? (
          <motion.div 
            key="menu"
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 50 }}
            className="flex flex-col items-center gap-10 max-w-4xl w-full mx-auto mt-16 md:mt-10"
          >
            <div className="relative inline-block rotate-[-3deg] transform-gpu max-w-[90vw]">
              <div className="absolute -inset-2 md:-inset-4 bg-black transform rotate-2"></div>
              <div className="absolute -inset-2 md:-inset-4 bg-white transform -rotate-1"></div>
              <h1 className="text-[13vw] sm:text-6xl md:text-8xl font-black uppercase text-black relative z-10 px-2 md:px-4 py-1 md:py-2" style={{ fontFamily: 'Impact, sans-serif' }}>
                METAVERSE
              </h1>
              <div className="absolute -bottom-6 md:-bottom-10 -right-2 md:right-0 bg-[#e50000] text-white px-2 md:px-4 py-1 text-sm sm:text-lg md:text-2xl font-black italic shadow-[-3px_3px_0_black] md:shadow-[-5px_5px_0_black] transform rotate-6 border-2 md:border-4 border-black whitespace-nowrap z-20">
                PHANTOM ARCADE
              </div>
            </div>

            <div className="mt-12 w-full max-w-2xl flex flex-col gap-4">
               {games.map((game, i) => (
                  <motion.div 
                    key={game.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.1 }}
                    onClick={() => game.status === 'AVAILABLE' && setActiveGame(game.id)}
                    className={`relative p-4 md:p-6 border-4 border-black transform skew-x-[-5deg] flex justify-between items-center transition-all ${
                      game.status === 'AVAILABLE' 
                        ? 'bg-white cursor-pointer hover:scale-105 shadow-[5px_5px_0_#000] hover:shadow-[10px_10px_0_#e50000]' 
                        : 'bg-gray-800 border-gray-600 opacity-80 cursor-not-allowed'
                    }`}
                  >
                     {/* Cut corner accent */}
                     {game.status === 'AVAILABLE' && (
                       <div className="absolute -top-2 -left-2 w-4 h-4 bg-[#e50000] border-2 border-black transform rotate-45"></div>
                     )}
                     
                     <div className="flex flex-col">
                        <span className={`text-xs md:text-sm font-bold tracking-widest ${game.status === 'AVAILABLE' ? 'text-[#e50000]' : 'text-gray-400'}`}>{game.subtitle}</span>
                        <span className={`text-xl md:text-3xl font-black italic ${game.status === 'AVAILABLE' ? 'text-black' : 'text-gray-500'}`}>{game.title}</span>
                     </div>
                     
                     <div className={`px-3 py-1 border-2 font-black italic text-xs md:text-sm transform skew-x-12 ${
                        game.status === 'AVAILABLE' 
                          ? 'bg-black text-white border-black' 
                          : 'bg-transparent text-gray-500 border-gray-500'
                     }`}>
                        {game.status}
                     </div>
                  </motion.div>
               ))}
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="game"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.1 }}
            className="w-full mt-10 md:mt-20"
          >
            {games.find(g => g.id === activeGame)?.component}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

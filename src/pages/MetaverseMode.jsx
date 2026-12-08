import React, { useState, useEffect, lazy, Suspense } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

// Lazy-load setiap mini-game agar chunk game & chess.js hanya diunduh saat dipilih
const AllOutAttack = lazy(() => import('../games/AllOutAttack'));
const PhantomRunner = lazy(() => import('../games/PhantomRunner'));
const PhantomRacing = lazy(() => import('../games/PhantomRacing'));
const PhantomTetris = lazy(() => import('../games/PhantomTetris'));
const VelvetDuel = lazy(() => import('../games/VelvetDuel'));
const Lockpick = lazy(() => import('../games/Lockpick'));
const PersonaChess = lazy(() => import('../games/PersonaChess'));

const GameLoader = () => (
  <div className="w-full h-[calc(100dvh-6rem)] flex items-center justify-center">
    <div className="bg-black text-white border-4 border-[#e50000] px-6 py-3 font-black italic text-xl tracking-widest transform -skew-x-12 shadow-[6px_6px_0_white] animate-pulse">
      <span className="inline-block skew-x-12">LOADING ARCADE...</span>
    </div>
  </div>
);

export default function MetaverseMode() {
  const [activeGame, setActiveGame] = useState(null); 
  const [hoveredGame, setHoveredGame] = useState(null);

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
      desc: 'Train your stats and win the race in this side-scrolling management sim.',
      color: 'bg-[#e50000]',
      textColor: 'text-[#e50000]',
      status: 'AVAILABLE',
      Component: AllOutAttack
    },
    {
      id: 'runner',
      title: 'PHANTOM RUNNER',
      subtitle: 'MEMENTOS ESCAPE',
      desc: 'Dodge the shadows. Keep running. A 3D Subway Surfers style evasion game.',
      color: 'bg-[#00ffff]',
      textColor: 'text-[#00ffff]',
      status: 'AVAILABLE',
      Component: PhantomRunner
    },
    {
      id: 'racing',
      title: 'MEMENTOS HIGHWAY',
      subtitle: 'RACING SIM',
      desc: 'Top speed action. Avoid the traffic.',
      color: 'bg-[#0000e5]',
      textColor: 'text-[#0000e5]',
      status: 'AVAILABLE',
      Component: PhantomRacing
    },
    {
      id: 'tetris',
      title: 'STEAL THE BLOCKS',
      subtitle: 'TETRIS PUZZLE',
      desc: 'Classic block stacking logic puzzle.',
      color: 'bg-yellow-400',
      textColor: 'text-yellow-400',
      status: 'AVAILABLE',
      Component: PhantomTetris
    },
    {
      id: 'cards',
      title: 'VELVET DUEL',
      subtitle: 'CARD BATTLE',
      desc: 'A clash of fate in the Velvet Room (Marvel Snap style).',
      color: 'bg-blue-800',
      textColor: 'text-blue-500',
      status: 'AVAILABLE',
      Component: VelvetDuel
    },
    {
      id: 'lockpick',
      title: 'COGNITIVE LOCKPICK',
      subtitle: 'INFILTRATION GEAR',
      desc: 'Crack the Metaverse Chest with Skyrim-style lockpicking mechanics.',
      color: 'bg-orange-500',
      textColor: 'text-orange-500',
      status: 'AVAILABLE',
      Component: Lockpick
    },
    {
      id: 'chess',
      title: 'ROYAL GAME',
      subtitle: 'PERSONA CHESS',
      desc: 'A tactical board game for phantom thieves. Play Local 2-Player.',
      color: 'bg-purple-600',
      textColor: 'text-purple-400',
      status: 'AVAILABLE',
      Component: PersonaChess
    }
  ];

  const preview = hoveredGame ? games.find(g => g.id === hoveredGame) : games[0];
  const ActiveGameComponent = activeGame ? games.find(g => g.id === activeGame)?.Component : null;

  return (
    <div className="w-full text-white min-h-screen relative z-20 overflow-hidden bg-[#a30000] flex flex-col">
      {/* Background Graphic Elements */}
      <div className="fixed inset-0 z-[-1] pointer-events-none">
        <div className="absolute inset-0 opacity-20" style={{ backgroundImage: 'radial-gradient(#000 2px, transparent 2px)', backgroundSize: '10px 10px' }}></div>
        <div className="absolute -top-1/4 -right-1/4 w-[150%] h-[150%] bg-[#cc0000] transform rotate-12 -z-10 shadow-[0_0_50px_rgba(0,0,0,0.5)]"></div>
        <div className="absolute bottom-0 left-0 w-full h-1/3 bg-black" style={{ clipPath: 'polygon(0 40%, 20% 0, 40% 60%, 70% 20%, 100% 70%, 100% 100%, 0 100%)' }}></div>
      </div>

      <AnimatePresence mode="wait">
        {!activeGame ? (
          <motion.div 
            key="menu"
            initial={{ opacity: 0, x: -50 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 50 }}
            className="flex flex-col md:flex-row w-full min-h-screen items-center justify-center p-4 md:p-12 gap-8 md:gap-16 pt-24"
          >
            {/* LEFT: Vertical Menu List */}
            <div className="w-full md:w-1/2 flex flex-col gap-2 transform -skew-x-6">
               <div className="mb-8 border-l-8 border-black pl-4">
                  <h1 className="text-5xl md:text-7xl font-black italic text-black drop-shadow-[2px_2px_0_white]">
                    ARCADE HUB
                  </h1>
               </div>

               {games.map((game, i) => (
                  <motion.button 
                    key={game.id}
                    onMouseEnter={() => setHoveredGame(game.id)}
                    onMouseLeave={() => setHoveredGame(null)}
                    onClick={() => game.status === 'AVAILABLE' && setActiveGame(game.id)}
                    initial={{ opacity: 0, x: -50 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.05 }}
                    className={`relative w-full text-left px-6 py-4 border-4 border-black transition-all ${
                      game.status === 'AVAILABLE' 
                        ? 'bg-black text-white hover:bg-white hover:text-black hover:scale-105 shadow-[6px_6px_0_rgba(0,0,0,0.5)]' 
                        : 'bg-gray-800 text-gray-500 opacity-80 cursor-not-allowed'
                    }`}
                  >
                     <h2 className="text-2xl md:text-4xl font-black italic whitespace-nowrap overflow-hidden text-ellipsis">
                        {game.title}
                     </h2>
                     <div className={`absolute top-0 right-0 h-full w-4 ${game.color} border-l-4 border-black`}></div>
                  </motion.button>
               ))}
            </div>

            {/* RIGHT: Preview Panel */}
            <motion.div 
               className="w-full md:w-1/2 flex flex-col items-center md:items-start transform skew-x-2 mt-8 md:mt-0"
               initial={{ opacity: 0 }}
               animate={{ opacity: 1 }}
               key={preview.id}
            >
               <div className="bg-black border-8 border-white p-4 md:p-8 shadow-[10px_10px_0_rgba(0,0,0,0.5)] md:shadow-[15px_15px_0_rgba(0,0,0,0.5)] relative max-w-lg w-full">
                  <div className={`absolute -top-4 md:-top-6 -left-4 md:-left-6 ${preview.color} border-4 border-black px-2 md:px-4 py-1 md:py-2 text-white font-black italic text-sm md:text-2xl transform -rotate-12 z-10`}>
                     {preview.subtitle}
                  </div>
                  
                  <div className="mt-6 md:mt-8 mb-4 md:mb-6">
                     <h2 className={`text-3xl md:text-5xl font-black italic uppercase leading-none ${preview.textColor} drop-shadow-[2px_2px_0_white]`}>
                        {preview.title}
                     </h2>
                  </div>
                  
                  <p className="text-gray-300 font-bold text-sm md:text-xl mb-6 md:mb-8 leading-tight">
                     {preview.desc}
                  </p>

                  <div className="w-full flex justify-end">
                     {preview.status === 'AVAILABLE' ? (
                        <button 
                          onClick={() => setActiveGame(preview.id)}
                          className="animate-pulse flex items-center gap-2 text-white font-black italic text-xl md:text-2xl hover:text-yellow-400 transition-colors"
                        >
                           <span className="text-2xl md:text-3xl">▶</span> SELECT
                        </button>
                     ) : (
                        <div className="text-gray-600 font-black italic text-xl md:text-2xl">
                           LOCKED
                        </div>
                     )}
                  </div>

                  <div className={`absolute -bottom-10 -right-10 w-32 h-32 ${preview.color} rounded-full mix-blend-overlay filter blur-xl opacity-50 pointer-events-none`}></div>
               </div>
            </motion.div>
          </motion.div>
        ) : (
          <motion.div
            key="game"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.1 }}
            className="w-full min-h-screen bg-[#050505] pt-16 md:pt-24"
          >
            {ActiveGameComponent && (
              <Suspense fallback={<GameLoader />}>
                <ActiveGameComponent onBack={() => setActiveGame(null)} />
              </Suspense>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

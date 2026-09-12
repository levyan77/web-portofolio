import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

// --- CONSTANTS ---
const MAX_HP = 50;

const ELEMENTS = {
  FIRE: { name: 'AGI', color: 'bg-red-600', text: 'text-red-100', beats: 'WIND' },
  ICE: { name: 'BUFU', color: 'bg-cyan-500', text: 'text-cyan-50', beats: 'FIRE' },
  ELEC: { name: 'ZIO', color: 'bg-yellow-400', text: 'text-yellow-900', beats: 'ICE' },
  WIND: { name: 'GARU', color: 'bg-green-500', text: 'text-green-50', beats: 'ELEC' },
  PHYS: { name: 'CLEAVE', color: 'bg-gray-300', text: 'text-gray-900', beats: 'NONE' }
};

const ELEMENT_KEYS = Object.keys(ELEMENTS);

const generateCard = () => {
  const el = ELEMENT_KEYS[Math.floor(Math.random() * ELEMENT_KEYS.length)];
  // Value between 3 and 9
  const val = Math.floor(Math.random() * 7) + 3;
  return { id: Math.random().toString(), element: el, value: val };
};

// --- COMPONENT ---
export default function VelvetDuel({ onBack }) {
  const [gameState, setGameState] = useState('start'); // start, playing, result, win, lose
  const [playerHp, setPlayerHp] = useState(MAX_HP);
  const [enemyHp, setEnemyHp] = useState(MAX_HP);
  const [hand, setHand] = useState([]);
  
  const [playerCard, setPlayerCard] = useState(null);
  const [enemyCard, setEnemyCard] = useState(null);
  
  const [clashResult, setClashResult] = useState(null); // { text, damage, winner: 'player'|'enemy'|'tie' }

  // Init game
  const startGame = () => {
    setPlayerHp(MAX_HP);
    setEnemyHp(MAX_HP);
    setHand([generateCard(), generateCard(), generateCard()]);
    setPlayerCard(null);
    setEnemyCard(null);
    setClashResult(null);
    setGameState('playing');
  };

  const playCard = (cardIndex) => {
    if (gameState !== 'playing') return;

    const selected = hand[cardIndex];
    const newHand = [...hand];
    newHand.splice(cardIndex, 1);
    // Draw a new card
    newHand.push(generateCard());
    setHand(newHand);

    const enemySelection = generateCard();

    setPlayerCard(selected);
    setEnemyCard(enemySelection);
    setGameState('result');

    // Calculate clash
    setTimeout(() => resolveClash(selected, enemySelection), 1000);
  };

  const resolveClash = (pCard, eCard) => {
    let pVal = pCard.value;
    let eVal = eCard.value;
    let weakText = '';

    const pEl = ELEMENTS[pCard.element];
    const eEl = ELEMENTS[eCard.element];

    if (pEl.beats === eCard.element) {
      pVal += 4;
      weakText = 'WEAKNESS STRUCK! Player +4';
    } else if (eEl.beats === pCard.element) {
      eVal += 4;
      weakText = 'WEAKNESS STRUCK! Enemy +4';
    }

    setTimeout(() => {
      let resultObj = {};
      if (pVal > eVal) {
        resultObj = { text: 'PLAYER WINS!', damage: pVal, winner: 'player' };
        setEnemyHp(prev => Math.max(0, prev - pVal));
      } else if (eVal > pVal) {
        resultObj = { text: 'ENEMY WINS!', damage: eVal, winner: 'enemy' };
        setPlayerHp(prev => Math.max(0, prev - eVal));
      } else {
        resultObj = { text: 'TIE!', damage: 0, winner: 'tie' };
      }
      
      setClashResult({ ...resultObj, weakText });

      setTimeout(() => {
        setGameState('check_end');
      }, 2000);

    }, 500);
  };

  useEffect(() => {
    if (gameState === 'check_end') {
      if (playerHp <= 0) setGameState('lose');
      else if (enemyHp <= 0) setGameState('win');
      else {
        setPlayerCard(null);
        setEnemyCard(null);
        setClashResult(null);
        setGameState('playing');
      }
    }
  }, [gameState, playerHp, enemyHp]);

  // UI Helpers
  const CardVisual = ({ card, hidden, className = '' }) => {
    if (!card) return <div className={`w-20 h-28 md:w-24 md:h-36 rounded-lg border-2 border-white/20 bg-blue-900/30 ${className}`} />;
    
    if (hidden) {
      return (
        <div className={`w-20 h-28 md:w-24 md:h-36 rounded-lg border-2 border-blue-400 bg-blue-800 flex items-center justify-center shadow-lg ${className}`}>
           <div className="w-16 h-24 border border-blue-400/50 flex items-center justify-center">
              <span className="text-blue-300 font-serif text-3xl">?</span>
           </div>
        </div>
      );
    }

    const style = ELEMENTS[card.element];
    
    return (
      <motion.div 
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className={`w-20 h-28 md:w-24 md:h-36 rounded-lg border-2 border-yellow-500 flex flex-col justify-between shadow-lg overflow-hidden ${style.color} ${className}`}
      >
        <div className="w-full text-center py-1 bg-black/40">
           <span className={`font-black tracking-widest text-xs md:text-sm ${style.text}`}>{style.name}</span>
        </div>
        <div className="flex-grow flex items-center justify-center">
           <span className="text-3xl md:text-4xl font-black text-white drop-shadow-md">{card.value}</span>
        </div>
        <div className="w-full text-center py-1 bg-black/40">
           <span className="text-[8px] md:text-[10px] text-white uppercase">{card.element}</span>
        </div>
      </motion.div>
    );
  };

  return (
    <div className="w-full min-h-[90vh] bg-[#000a20] bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-[#001b4a] to-[#000412] flex flex-col select-none text-white font-sans border-x-4 border-blue-600/30 relative overflow-hidden">
      
      {/* Background Velvet Room aesthetic elements */}
      <div className="absolute inset-0 z-0 opacity-10 pointer-events-none flex items-center justify-center">
         <div className="w-[150vw] h-[15px] bg-yellow-600 transform rotate-45 absolute" />
         <div className="w-[150vw] h-[15px] bg-yellow-600 transform -rotate-45 absolute" />
      </div>

      <div className="w-full flex justify-between items-start max-w-4xl mx-auto px-4 pt-4 z-10 relative">
        <button 
          onClick={onBack}
          className="bg-blue-900 text-yellow-400 px-4 py-1 font-black italic border-2 border-yellow-500 shadow-[4px_4px_0_rgba(234,179,8,0.5)] hover:bg-yellow-500 hover:text-blue-900 transition-colors"
        >
          ◀ DEPART
        </button>
        <div className="text-center">
           <h1 className="text-xl md:text-2xl font-serif text-yellow-400 tracking-[0.2em] uppercase">Velvet Duel</h1>
        </div>
      </div>

      {gameState === 'start' && (
        <div className="flex-grow flex flex-col items-center justify-center z-10">
           <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="max-w-md text-center p-6 bg-blue-950/80 border border-blue-400/30 rounded shadow-2xl backdrop-blur-sm"
           >
              <h2 className="text-2xl text-yellow-500 font-serif mb-4">Welcome to the Velvet Room</h2>
              <p className="text-blue-200 mb-2 text-sm">A simple clash of fate.</p>
              <p className="text-blue-200 mb-6 text-sm text-left leading-relaxed">
                 - Elements: Fire &gt; Wind &gt; Elec &gt; Ice &gt; Fire.<br/>
                 - Phys has no weakness.<br/>
                 - Striking a weakness grants +4 Value.<br/>
                 - Highest Value deals its full number in damage.
              </p>
              <button 
                 onClick={startGame}
                 className="bg-yellow-500 text-blue-950 font-black px-8 py-3 w-full hover:bg-yellow-400 transition-colors shadow-[0_0_15px_rgba(234,179,8,0.5)]"
              >
                 BEGIN DUEL
              </button>
           </motion.div>
        </div>
      )}

      {(gameState === 'playing' || gameState === 'result' || gameState === 'check_end') && (
        <div className="flex-grow flex flex-col justify-between max-w-2xl mx-auto w-full z-10 py-4 px-2">
           
           {/* ENEMY AREA */}
           <div className="flex flex-col items-center">
              <div className="w-full flex justify-between items-center mb-2 px-4">
                 <span className="font-serif text-blue-300 text-lg">SHADOW</span>
                 <span className="font-black text-2xl text-white">{enemyHp} <span className="text-sm text-blue-400">/ {MAX_HP}</span></span>
              </div>
              <div className="w-full h-4 bg-gray-900 border border-blue-900 rounded-full overflow-hidden mb-6 mx-4">
                 <motion.div 
                    initial={false}
                    animate={{ width: `${(enemyHp / MAX_HP) * 100}%` }}
                    className="h-full bg-red-600"
                 />
              </div>

              <div className="h-40 flex items-center justify-center">
                 <AnimatePresence mode="wait">
                   {enemyCard ? (
                      <CardVisual key="enemy-card" card={enemyCard} hidden={gameState !== 'result' && gameState !== 'check_end'} />
                   ) : (
                      <div key="enemy-empty" className="text-blue-500/50 font-serif text-sm">Waiting...</div>
                   )}
                 </AnimatePresence>
              </div>
           </div>

           {/* CLASH ARENA */}
           <div className="h-24 flex flex-col items-center justify-center relative">
              {clashResult && (
                 <motion.div 
                    initial={{ scale: 0, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="text-center absolute"
                 >
                    {clashResult.weakText && (
                       <p className="text-yellow-400 font-black text-xs md:text-sm tracking-wider mb-1 animate-pulse">
                          {clashResult.weakText}
                       </p>
                    )}
                    <h3 className={`text-2xl md:text-4xl font-black ${clashResult.winner === 'player' ? 'text-blue-400' : clashResult.winner === 'enemy' ? 'text-red-500' : 'text-gray-400'} drop-shadow-[0_4px_4px_rgba(0,0,0,0.8)]`}>
                       {clashResult.text}
                    </h3>
                    {clashResult.damage > 0 && (
                       <p className="text-white font-bold mt-1">
                          {clashResult.damage} DMG
                       </p>
                    )}
                 </motion.div>
              )}
           </div>

           {/* PLAYER AREA */}
           <div className="flex flex-col items-center">
              <div className="h-40 flex items-center justify-center mb-6">
                 <AnimatePresence mode="wait">
                   {playerCard ? (
                      <motion.div key="player-card" layoutId="played-card">
                         <CardVisual card={playerCard} />
                      </motion.div>
                   ) : (
                      <div key="player-empty" className="text-blue-500/50 font-serif text-sm">Your turn...</div>
                   )}
                 </AnimatePresence>
              </div>

              <div className="w-full flex justify-between items-center mb-2 px-4">
                 <span className="font-serif text-blue-300 text-lg">TRICKSTER</span>
                 <span className="font-black text-2xl text-white">{playerHp} <span className="text-sm text-blue-400">/ {MAX_HP}</span></span>
              </div>
              <div className="w-full h-4 bg-gray-900 border border-blue-900 rounded-full overflow-hidden mb-4 mx-4">
                 <motion.div 
                    initial={false}
                    animate={{ width: `${(playerHp / MAX_HP) * 100}%` }}
                    className="h-full bg-blue-500"
                 />
              </div>

              {/* Hand */}
              <div className="flex gap-2 md:gap-4 justify-center">
                 {hand.map((card, idx) => (
                    <motion.button
                       key={card.id}
                       whileHover={gameState === 'playing' ? { y: -10 } : {}}
                       whileTap={gameState === 'playing' ? { scale: 0.95 } : {}}
                       onClick={() => playCard(idx)}
                       disabled={gameState !== 'playing'}
                       className={`relative ${gameState !== 'playing' ? 'opacity-50 grayscale cursor-not-allowed' : 'cursor-pointer hover:shadow-[0_0_15px_rgba(255,255,255,0.3)]'} rounded-lg transition-all`}
                    >
                       {playerCard?.id === card.id ? (
                          // Empty placeholder for layout
                          <div className="w-20 h-28 md:w-24 md:h-36 opacity-0" />
                       ) : (
                          <CardVisual card={card} />
                       )}
                    </motion.button>
                 ))}
              </div>
           </div>

        </div>
      )}

      {(gameState === 'win' || gameState === 'lose') && (
         <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md">
            <motion.div 
               initial={{ scale: 0.5, opacity: 0 }}
               animate={{ scale: 1, opacity: 1 }}
               className="text-center"
            >
               <h2 className={`text-6xl md:text-8xl font-black mb-4 ${gameState === 'win' ? 'text-blue-400' : 'text-red-600'} drop-shadow-xl transform -skew-x-6`}>
                  {gameState === 'win' ? 'VICTORY' : 'DEFEAT'}
               </h2>
               <button 
                  onClick={startGame}
                  className="bg-transparent border-2 border-yellow-500 text-yellow-500 font-black px-8 py-3 hover:bg-yellow-500 hover:text-black transition-colors"
               >
                  PLAY AGAIN
               </button>
            </motion.div>
         </div>
      )}

    </div>
  );
}

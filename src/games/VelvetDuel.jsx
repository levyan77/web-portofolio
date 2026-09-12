import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

// --- CONSTANTS & DATABASE ---
const MAX_TURNS = 6;
const MAX_HAND_SIZE = 7;
const MAX_CARDS_PER_LOC = 4;

// Converted to Snap mechanics: Cost & Power
const CARD_DB = [
  { id: 'c1', name: 'Pixie', cost: 1, power: 2, element: 'ELEC', race: 'Fairy', desc: 'A small fairy.', img: '🧚' },
  { id: 'c2', name: 'Slime', cost: 1, power: 3, element: 'PHYS', race: 'Ooze', desc: 'A sticky blob.', img: '🦠' },
  { id: 'c3', name: 'Jack Frost', cost: 2, power: 3, element: 'ICE', race: 'Fairy', desc: 'Hee-ho!', img: '⛄' },
  { id: 'c4', name: 'Agathion', cost: 2, power: 4, element: 'FIRE', race: 'Spirit', desc: 'Spirit in a pot.', img: '🏺' },
  { id: 'c5', name: 'Arsene', cost: 3, power: 4, element: 'PHYS', race: 'Thief', desc: 'Gentleman thief.', img: '🎩' },
  { id: 'c6', name: 'Carmen', cost: 3, power: 5, element: 'FIRE', race: 'Lover', desc: 'Flamenco dancer.', img: '💃' },
  { id: 'c7', name: 'Zorro', cost: 4, power: 6, element: 'WIND', race: 'Hero', desc: 'Masked vigilante.', img: '🤺' },
  { id: 'c8', name: 'Capt. Kidd', cost: 5, power: 8, element: 'ELEC', race: 'Pirate', desc: 'Infamous pirate.', img: '🏴‍☠️' },
  { id: 'c9', name: 'Johanna', cost: 5, power: 9, element: 'PHYS', race: 'Vehicle', desc: 'Armored motorcycle.', img: '🏍️' },
  { id: 'c10', name: 'Thor', cost: 6, power: 12, element: 'ELEC', race: 'Deity', desc: 'God of thunder.', img: '⚡' },
];

const LOCATIONS = [
  'Shibuya', 'Mementos', 'Velvet Room', 'Palace', 'LeBlanc', 'Subway'
];

const generateCard = () => {
  const template = CARD_DB[Math.floor(Math.random() * CARD_DB.length)];
  return { ...template, uid: Math.random().toString(36).substr(2, 9) };
};

const getRandomLocations = () => {
  const shuffled = [...LOCATIONS].sort(() => 0.5 - Math.random());
  return [
    { id: 0, name: shuffled[0], player: [], enemy: [] },
    { id: 1, name: shuffled[1], player: [], enemy: [] },
    { id: 2, name: shuffled[2], player: [], enemy: [] },
  ];
};

// --- COMPONENT ---
export default function VelvetDuel({ onBack }) {
  const [gameState, setGameState] = useState('start'); // start, player_turn, enemy_turn, reveal, gameover
  
  const [turn, setTurn] = useState(1);
  const [mana, setMana] = useState(1);
  
  const [locations, setLocations] = useState(getRandomLocations());
  const [playerHand, setPlayerHand] = useState([]);
  
  const [selectedCardIndex, setSelectedCardIndex] = useState(null);
  const [combatLogs, setCombatLogs] = useState([]);
  const [gameResult, setGameResult] = useState(null); // win, lose, tie

  const logMsg = (msg) => {
    setCombatLogs(prev => [...prev, msg].slice(-4)); 
  };

  const drawCard = (setHandFn) => {
    setHandFn(prev => {
      if (prev.length < MAX_HAND_SIZE) return [...prev, generateCard()];
      return prev;
    });
  };

  const startGame = () => {
    setTurn(1);
    setMana(1);
    setLocations(getRandomLocations());
    setPlayerHand([generateCard(), generateCard(), generateCard()]);
    setCombatLogs(['Welcome to Velvet Snap!']);
    setGameResult(null);
    setGameState('player_turn');
  };

  // --- PLAYER ACTIONS ---
  const handleLocationClick = (locIdx) => {
    if (gameState !== 'player_turn' || selectedCardIndex === null) return;
    
    const loc = locations[locIdx];
    if (loc.player.length >= MAX_CARDS_PER_LOC) {
      logMsg("Location is full!");
      return;
    }

    const card = playerHand[selectedCardIndex];
    if (mana < card.cost) {
      logMsg("Not enough SP/Stars!");
      setSelectedCardIndex(null);
      return;
    }

    // Play Card
    setMana(prev => prev - card.cost);
    
    const newLocs = [...locations];
    newLocs[locIdx].player.push({ ...card, justPlayed: true });
    setLocations(newLocs);
    
    const newHand = [...playerHand];
    newHand.splice(selectedCardIndex, 1);
    setPlayerHand(newHand);
    setSelectedCardIndex(null);
  };

  const endTurn = () => {
    if (gameState !== 'player_turn') return;
    setSelectedCardIndex(null);
    setGameState('enemy_turn');
  };

  // --- ENEMY AI & RESOLUTION ---
  const resolveEnemyTurn = useCallback(async () => {
    logMsg("Shadow is plotting...");
    await new Promise(r => setTimeout(r, 600));
    
    let eMana = turn; // AI gets mana equal to turn
    const newLocs = [...locations];
    
    // AI simple logic: try to play random cards into non-full locations
    let attempts = 10;
    while (eMana > 0 && attempts > 0) {
       let possibleCards = CARD_DB.filter(c => c.cost <= eMana);
       let possibleLocs = newLocs.filter(l => l.enemy.length < MAX_CARDS_PER_LOC);
       
       if (possibleCards.length > 0 && possibleLocs.length > 0) {
          const card = { ...possibleCards[Math.floor(Math.random() * possibleCards.length)], uid: Math.random().toString(36).substr(2, 9), justPlayed: true };
          const loc = possibleLocs[Math.floor(Math.random() * possibleLocs.length)];
          
          loc.enemy.push(card);
          eMana -= card.cost;
       }
       attempts--;
    }
    
    setLocations(newLocs);
    setGameState('reveal');
  }, [locations, turn]);

  const resolveReveal = useCallback(async () => {
    logMsg(`Turn ${turn} ends!`);
    await new Promise(r => setTimeout(r, 800));

    // Clear "justPlayed" flags for visual neatness
    setLocations(prev => prev.map(loc => ({
      ...loc,
      player: loc.player.map(c => ({...c, justPlayed: false})),
      enemy: loc.enemy.map(c => ({...c, justPlayed: false})),
    })));

    if (turn >= MAX_TURNS) {
      calculateWinner();
    } else {
      setTurn(prev => prev + 1);
      setMana(turn + 1);
      drawCard(setPlayerHand);
      logMsg(`Turn ${turn + 1} begins!`);
      setGameState('player_turn');
    }
  }, [turn, locations]);

  const calculateWinner = () => {
    let pWins = 0;
    let eWins = 0;
    let pTotal = 0;
    let eTotal = 0;

    locations.forEach(loc => {
       const pPow = loc.player.reduce((acc, c) => acc + c.power, 0);
       const ePow = loc.enemy.reduce((acc, c) => acc + c.power, 0);
       pTotal += pPow;
       eTotal += ePow;
       
       if (pPow > ePow) pWins++;
       else if (ePow > pPow) eWins++;
    });

    if (pWins > eWins) {
       setGameResult('win');
    } else if (eWins > pWins) {
       setGameResult('lose');
    } else {
       if (pTotal > eTotal) setGameResult('win');
       else if (eTotal > pTotal) setGameResult('lose');
       else setGameResult('tie');
    }
    setGameState('gameover');
  };

  useEffect(() => {
    if (gameState === 'enemy_turn') {
      resolveEnemyTurn();
    } else if (gameState === 'reveal') {
      resolveReveal();
    }
  }, [gameState, resolveEnemyTurn, resolveReveal]);

  // --- SUB-COMPONENTS ---
  const Card = ({ card, onClick, isSelected, isPlayable, small = false }) => {
    if (!card) return null;
    const frameColor = 'bg-[#c87635]'; 
    const bgColor = 'bg-[#c38c4b]';
    
    if (small) {
       // Mini Board Card
       return (
         <motion.div 
           initial={card.justPlayed ? { scale: 0, opacity: 0 } : false}
           animate={{ scale: 1, opacity: 1 }}
           className={`${bgColor} p-0.5 rounded shadow-md flex flex-col justify-between border border-black/80 w-full h-full aspect-[2.2/3.2] max-h-[80px] md:max-h-[120px]`}
         >
           <div className={`w-full h-full ${frameColor} border border-black/40 flex flex-col items-center justify-center relative overflow-hidden`}>
              <div className="absolute top-0 right-0 bg-yellow-400 border border-black text-black font-black w-3 h-3 md:w-4 md:h-4 flex items-center justify-center rounded-full text-[6px] md:text-[8px] z-20 shadow-sm translate-x-1/4 -translate-y-1/4">
                 {card.power}
              </div>
              <span className="text-2xl md:text-4xl drop-shadow-lg z-10">{card.img}</span>
              <div className="absolute bottom-0 w-full bg-black/60 text-white text-center text-[5px] md:text-[7px] font-black truncate px-0.5">
                 {card.name}
              </div>
           </div>
         </motion.div>
       );
    }
    
    // Detailed Hand Card
    return (
      <motion.div 
        whileHover={onClick && isPlayable ? { y: -10 } : {}}
        onClick={onClick}
        className={`
          ${bgColor} p-1 rounded-sm shadow-xl flex flex-col justify-between relative cursor-pointer transition-all
          ${isSelected ? 'shadow-[0_0_20px_rgba(253,224,71,1)] -translate-y-4 ring-2 ring-yellow-400' : 'border border-black'}
          ${!isPlayable && onClick ? 'brightness-[0.4] opacity-90' : ''}
        `}
        style={{
           aspectRatio: '2.2/3.2',
           height: 'max(20vh, 130px)',
           maxHeight: '220px'
        }}
      >
        <div className={`w-full h-full ${frameColor} border border-black/40 flex flex-col p-[2px]`}>
           {/* Cost Bubble (Snap Style) */}
           <div className="absolute top-0 left-0 bg-blue-600 border-2 border-white text-white font-black w-[3vh] h-[3vh] min-w-[16px] min-h-[16px] flex items-center justify-center rounded-full text-xs z-20 shadow-lg -translate-x-1/3 -translate-y-1/3">
              {card.cost}
           </div>

           {/* Name Row */}
           <div className="flex justify-center items-center border border-black/30 p-px shadow-sm bg-gradient-to-r from-gray-100 to-gray-300 mt-1">
              <span className="font-serif font-black uppercase truncate text-black drop-shadow-sm leading-none" style={{ fontSize: 'clamp(8px, 1.8vh, 12px)' }}>{card.name}</span>
           </div>
           
           {/* Art Box */}
           <div className="border-[1.5px] border-gray-400 bg-gradient-to-b from-gray-100 to-gray-400 flex-grow flex items-center justify-center my-[2px] shadow-inner relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-transparent via-white/20 to-transparent transform -skew-x-12 animate-pulse" />
              <span className="drop-shadow-lg relative z-10" style={{ fontSize: 'clamp(24px, 5vh, 40px)' }}>{card.img}</span>
           </div>
           
           {/* Effect Box */}
           <div className="bg-[#e4d4b3] border-[1.5px] border-orange-200/50 p-[2px] flex flex-col relative" style={{height: '35%'}}>
              
              {/* Power Bubble (Snap Style) */}
              <div className="absolute top-0 right-0 bg-yellow-400 border-2 border-black text-black font-black w-[3vh] h-[3vh] min-w-[16px] min-h-[16px] flex items-center justify-center rounded-full text-xs z-20 shadow-lg translate-x-1/3 -translate-y-1/2">
                 {card.power}
              </div>

              <p className="font-serif font-black text-black border-b border-black/10 pb-px mb-px truncate mt-1" style={{ fontSize: 'clamp(6px, 1.2vh, 10px)', lineHeight: '1.1' }}>
                 [{card.race} / Effect]
              </p>
              <p className="font-serif italic text-black overflow-hidden flex-grow opacity-90 text-center" style={{ fontSize: 'clamp(7px, 1.3vh, 10px)', lineHeight: '1.1' }}>
                 {card.desc}
              </p>
           </div>
        </div>
      </motion.div>
    );
  };

  const Location = ({ loc, idx }) => {
    const pPower = loc.player.reduce((a,c) => a + c.power, 0);
    const ePower = loc.enemy.reduce((a,c) => a + c.power, 0);
    
    // Highlight winning side
    const pWin = pPower > ePower;
    const eWin = ePower > pPower;

    return (
      <div 
         onClick={() => handleLocationClick(idx)}
         className={`flex flex-col flex-1 border-2 border-gray-600/50 rounded-lg overflow-hidden relative cursor-pointer
           ${gameState === 'player_turn' && selectedCardIndex !== null ? 'hover:bg-blue-900/30 hover:border-yellow-400 border-dashed' : 'bg-black/40'}
         `}
      >
         {/* Enemy Slots (Top) */}
         <div className="flex-1 grid grid-cols-2 gap-1 p-1 md:gap-2 md:p-2 content-start min-h-[10vh]">
            {loc.enemy.map(c => <Card key={c.uid} card={c} small />)}
         </div>

         {/* Location Divider */}
         <div className="h-10 md:h-12 bg-gradient-to-r from-gray-900 via-blue-950 to-gray-900 border-y-2 border-blue-600/40 flex flex-col items-center justify-center relative shadow-[0_0_10px_black] z-10">
            <span className="text-[8px] md:text-xs font-serif italic text-blue-200 uppercase tracking-widest">{loc.name}</span>
            <div className="flex justify-between w-full px-2 md:px-4 text-xs md:text-sm font-black absolute inset-0 items-center pointer-events-none">
               <span className={`px-1 rounded ${eWin ? 'bg-red-600 text-white shadow-[0_0_10px_red]' : 'text-red-300'}`}>{ePower}</span>
               <span className={`px-1 rounded ${pWin ? 'bg-blue-500 text-white shadow-[0_0_10px_blue]' : 'text-blue-300'}`}>{pPower}</span>
            </div>
         </div>

         {/* Player Slots (Bottom) */}
         <div className="flex-1 grid grid-cols-2 gap-1 p-1 md:gap-2 md:p-2 content-end min-h-[10vh]">
            {loc.player.map(c => <Card key={c.uid} card={c} small />)}
         </div>
      </div>
    );
  };

  return (
    <div className="w-full h-screen md:h-[90vh] bg-[#050510] bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-[#0a0a2a] to-[#020205] flex flex-col select-none text-white font-sans border-x-4 border-blue-600/30 relative overflow-hidden">
      
      {/* Background Decor */}
      <div className="absolute inset-0 z-0 opacity-[0.03] pointer-events-none flex items-center justify-center">
         <div className="w-[150vw] h-[20px] bg-blue-400 transform rotate-45 absolute" />
         <div className="w-[150vw] h-[20px] bg-red-400 transform -rotate-45 absolute" />
      </div>

      <div className="w-full flex justify-between items-start max-w-4xl mx-auto px-4 pt-4 z-10 relative">
        <button 
          onClick={onBack}
          className="bg-blue-900 text-yellow-400 px-4 py-1 font-black italic border-2 border-yellow-500 shadow-[4px_4px_0_rgba(234,179,8,0.5)] hover:bg-yellow-500 hover:text-blue-900 transition-colors"
        >
          ◀ DEPART
        </button>
        <div className="text-right">
           <h1 className="text-lg md:text-2xl font-serif text-yellow-400 tracking-[0.2em] uppercase drop-shadow-md">Velvet Snap</h1>
           {gameState !== 'start' && <p className="text-xs text-blue-300 font-black">TURN {turn} / {MAX_TURNS}</p>}
        </div>
      </div>

      {gameState === 'start' && (
        <div className="flex-grow flex flex-col items-center justify-center z-10 p-4">
           <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="max-w-md text-center p-6 bg-blue-950/80 border border-blue-400/30 rounded shadow-2xl backdrop-blur-sm"
           >
              <h2 className="text-3xl text-yellow-500 font-black mb-4">VELVET SNAP</h2>
              <p className="text-blue-200 mb-6 text-sm text-left leading-relaxed">
                 - 6 Turns total. Energy resets each turn.<br/>
                 - Play cards to the 3 Locations.<br/>
                 - High Power wins the Location.<br/>
                 - Win 2 out of 3 Locations to win the match!
              </p>
              <button 
                 onClick={startGame}
                 className="bg-yellow-500 text-blue-950 font-black px-8 py-3 w-full hover:bg-yellow-400 transition-colors shadow-[0_0_15px_rgba(234,179,8,0.5)]"
              >
                 SNAP!
              </button>
           </motion.div>
        </div>
      )}

      {gameState !== 'start' && (
        <div className="flex-grow flex flex-col justify-between max-w-4xl mx-auto w-full z-10 p-1 md:p-2 overflow-hidden pb-4">
           
           {/* ENEMY LEADER */}
           <div className="flex justify-between items-center bg-black/40 border border-red-900 p-2 rounded-lg mb-1">
              <div className="flex items-center gap-2 md:gap-4">
                 <div className="w-8 h-8 md:w-10 md:h-10 bg-red-900 border border-red-500 rounded-full flex items-center justify-center font-black text-lg shadow-[0_0_10px_red]">
                    😈
                 </div>
                 <p className="font-serif text-red-400 font-bold text-xs md:text-sm">SHADOW</p>
              </div>
              <div className="text-right">
                 <p className="text-red-300 font-black text-[10px] md:text-xs">ENERGY: ?/6</p>
              </div>
           </div>

           {/* BOARD ARENA */}
           <div className="flex-grow flex justify-center gap-2 md:gap-4 my-1 relative h-[45vh]">
              {locations.map((loc, idx) => (
                 <Location key={loc.id} loc={loc} idx={idx} />
              ))}
           </div>

           {/* PLAYER LEADER & HAND */}
           <div className="flex flex-col gap-1 relative">
              <div className="flex justify-between items-end bg-black/40 border border-blue-900 p-2 rounded-lg z-10 relative">
                 <div className="flex items-center gap-2 md:gap-4">
                    <div className="w-8 h-8 md:w-10 md:h-10 bg-blue-900 border border-blue-400 rounded-full flex items-center justify-center font-black text-lg shadow-[0_0_10px_blue]">
                       🃏
                    </div>
                    <p className="font-serif text-blue-300 font-bold text-xs md:text-sm">TRICKSTER</p>
                 </div>
                 
                 <div className="flex flex-col items-end gap-2">
                    <div className="text-right">
                       <p className="text-blue-300 font-black text-[10px] md:text-sm">ENERGY: <span className="text-yellow-400 text-lg">{mana}</span>/{turn}</p>
                    </div>
                    <button 
                       onClick={endTurn}
                       disabled={gameState !== 'player_turn'}
                       className={`px-4 py-2 font-black rounded border-2 transition-all text-xs md:text-sm ${gameState === 'player_turn' ? 'bg-yellow-500 border-yellow-300 text-black shadow-[0_0_10px_yellow] hover:bg-yellow-400' : 'bg-gray-800 border-gray-600 text-gray-500 cursor-not-allowed'}`}
                    >
                       {gameState === 'player_turn' ? 'END TURN' : 'WAIT...'}
                    </button>
                 </div>
              </div>

              {/* Hand */}
              <div className="flex justify-center -space-x-12 md:-space-x-8 mt-1 items-end overflow-visible z-20" style={{ height: 'max(20vh, 130px)' }}>
                 <AnimatePresence>
                    {playerHand.map((card, idx) => (
                       <motion.div
                          key={card.uid}
                          initial={{ y: 50, opacity: 0 }}
                          animate={{ y: 0, opacity: 1 }}
                          exit={{ scale: 0, opacity: 0 }}
                          className="origin-bottom relative hover:z-30 transition-z"
                          style={{ zIndex: selectedCardIndex === idx ? 40 : idx }}
                       >
                          <Card 
                             card={card} 
                             onClick={() => setSelectedCardIndex(idx === selectedCardIndex ? null : idx)}
                             isSelected={selectedCardIndex === idx}
                             isPlayable={mana >= card.cost}
                          />
                       </motion.div>
                    ))}
                 </AnimatePresence>
              </div>
           </div>

        </div>
      )}

      {/* End Screen Overlay */}
      {gameState === 'gameover' && (
         <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md">
            <motion.div 
               initial={{ scale: 0.5, opacity: 0 }}
               animate={{ scale: 1, opacity: 1 }}
               className="text-center"
            >
               <h2 className={`text-5xl md:text-8xl font-black mb-4 ${gameResult === 'win' ? 'text-blue-400' : gameResult === 'lose' ? 'text-red-600' : 'text-gray-400'} drop-shadow-xl transform -skew-x-6`}>
                  {gameResult === 'win' ? 'VICTORY' : gameResult === 'lose' ? 'DEFEAT' : 'TIED'}
               </h2>
               <button 
                  onClick={startGame}
                  className="bg-transparent border-2 border-yellow-500 text-yellow-500 font-black px-8 py-3 hover:bg-yellow-500 hover:text-black transition-colors mt-4 md:mt-8"
               >
                  PLAY AGAIN
               </button>
            </motion.div>
         </div>
      )}

    </div>
  );
}

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

// --- CONSTANTS & DATABASE ---
const MAX_BOARD_SLOTS = 3;
const MAX_HAND_SIZE = 5;
const MAX_LP = 8000;

const CARD_DB = [
  { id: 'c1', name: 'Pixie', cost: 1, atk: 1000, hp: 2000, element: 'ELEC', race: 'Fairy', desc: 'A small fairy that loves to play pranks.', img: '🧚' },
  { id: 'c2', name: 'Slime', cost: 1, atk: 2000, hp: 1000, element: 'PHYS', race: 'Ooze', desc: 'A sticky blob of unknown origin.', img: '🦠' },
  { id: 'c3', name: 'Jack Frost', cost: 2, atk: 2000, hp: 3000, element: 'ICE', race: 'Fairy', desc: 'Hee-ho! A friendly snowman demon.', img: '⛄' },
  { id: 'c4', name: 'Agathion', cost: 2, atk: 3000, hp: 1000, element: 'FIRE', race: 'Spirit', desc: 'A spirit trapped within a pot.', img: '🏺' },
  { id: 'c5', name: 'Arsene', cost: 3, atk: 4000, hp: 2000, element: 'PHYS', race: 'Thief', desc: 'The gentleman thief of legend.', img: '🎩' },
  { id: 'c6', name: 'Carmen', cost: 3, atk: 3000, hp: 4000, element: 'FIRE', race: 'Lover', desc: 'A passionate flamenco dancer.', img: '💃' },
  { id: 'c7', name: 'Zorro', cost: 4, atk: 4000, hp: 5000, element: 'WIND', race: 'Hero', desc: 'The masked vigilante of the wind.', img: '🤺' },
  { id: 'c8', name: 'Capt. Kidd', cost: 5, atk: 6000, hp: 4000, element: 'ELEC', race: 'Pirate', desc: 'The infamous pirate riding a ship.', img: '🏴‍☠️' },
  { id: 'c9', name: 'Johanna', cost: 5, atk: 4000, hp: 7000, element: 'PHYS', race: 'Vehicle', desc: 'A high-speed armored motorcycle.', img: '🏍️' },
  { id: 'c10', name: 'Thor', cost: 7, atk: 8000, hp: 8000, element: 'ELEC', race: 'Deity', desc: 'The god of thunder wielding Mjolnir.', img: '⚡' },
];

const generateCard = () => {
  const template = CARD_DB[Math.floor(Math.random() * CARD_DB.length)];
  return { ...template, uid: Math.random().toString(36).substr(2, 9) };
};

// --- COMPONENT ---
export default function VelvetDuel({ onBack }) {
  const [gameState, setGameState] = useState('start'); // start, player_turn, combat, enemy_turn, win, lose
  
  // Players
  const [playerHp, setPlayerHp] = useState(MAX_LP);
  const [playerMana, setPlayerMana] = useState(1);
  const [playerMaxMana, setPlayerMaxMana] = useState(1);
  
  const [enemyHp, setEnemyHp] = useState(MAX_LP);
  const [enemyMana, setEnemyMana] = useState(1);
  const [enemyMaxMana, setEnemyMaxMana] = useState(1);

  // Board (3 slots each)
  const [playerBoard, setPlayerBoard] = useState([null, null, null]);
  const [enemyBoard, setEnemyBoard] = useState([null, null, null]);

  // Hands
  const [playerHand, setPlayerHand] = useState([]);
  
  // UI State
  const [selectedCardIndex, setSelectedCardIndex] = useState(null);
  const [combatLogs, setCombatLogs] = useState([]);
  const [turnCount, setTurnCount] = useState(1);

  const combatInProgress = useRef(false); // Ref to prevent double execution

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
    setPlayerHp(MAX_LP);
    setEnemyHp(MAX_LP);
    setPlayerMaxMana(1);
    setPlayerMana(1);
    setEnemyMaxMana(1);
    setEnemyMana(1);
    setPlayerBoard([null, null, null]);
    setEnemyBoard([null, null, null]);
    setPlayerHand([generateCard(), generateCard(), generateCard(), generateCard()]);
    setCombatLogs(['Duel Started!']);
    setTurnCount(1);
    combatInProgress.current = false;
    setGameState('player_turn');
  };

  // --- PLAYER ACTIONS ---
  const handleSlotClick = (slotIndex) => {
    if (gameState !== 'player_turn' || selectedCardIndex === null) return;
    
    if (playerBoard[slotIndex] !== null) {
      logMsg("Slot is already occupied!");
      return;
    }

    const card = playerHand[selectedCardIndex];
    if (playerMana < card.cost) {
      logMsg("Not enough SP/Stars!");
      setSelectedCardIndex(null);
      return;
    }

    // Play Card
    setPlayerMana(prev => prev - card.cost);
    const newBoard = [...playerBoard];
    newBoard[slotIndex] = { ...card, ready: false }; 
    setPlayerBoard(newBoard);
    
    const newHand = [...playerHand];
    newHand.splice(selectedCardIndex, 1);
    setPlayerHand(newHand);
    setSelectedCardIndex(null);
    logMsg(`Summoned ${card.name}!`);
  };

  const endTurn = () => {
    if (gameState !== 'player_turn') return;
    setSelectedCardIndex(null);
    setGameState('combat');
  };

  // --- COMBAT RESOLUTION ---
  const resolveCombat = useCallback(async () => {
    if (combatInProgress.current || gameState !== 'combat') return;
    combatInProgress.current = true;
    
    logMsg("Combat Phase begins...");
    let currentEnemyHp = enemyHp;
    let currentPlayerHp = playerHp;

    const newPBoard = [...playerBoard];
    const newEBoard = [...enemyBoard];

    const sleep = ms => new Promise(r => setTimeout(r, ms));

    // Player attacks
    for (let i = 0; i < MAX_BOARD_SLOTS; i++) {
      if (currentEnemyHp <= 0 || currentPlayerHp <= 0) break;
      
      let pCard = newPBoard[i];
      if (pCard && pCard.ready) {
        if (newEBoard[i]) {
          logMsg(`${pCard.name} attacks ${newEBoard[i].name}!`);
          newEBoard[i].hp -= pCard.atk;
          pCard.hp -= newEBoard[i].atk;
          await sleep(600);
        } else {
          logMsg(`${pCard.name} attacks directly for ${pCard.atk} LP!`);
          currentEnemyHp -= pCard.atk;
          setEnemyHp(Math.max(0, currentEnemyHp));
          await sleep(600);
        }
      }
    }

    // Enemy attacks
    for (let i = 0; i < MAX_BOARD_SLOTS; i++) {
      if (currentEnemyHp <= 0 || currentPlayerHp <= 0) break;
      
      let eCard = newEBoard[i];
      if (eCard && eCard.ready) {
        if (newPBoard[i]) {
          if (newPBoard[i].hp > 0) {
             logMsg(`${eCard.name} attacks ${newPBoard[i].name}!`);
             newPBoard[i].hp -= eCard.atk;
             eCard.hp -= newPBoard[i].atk;
             await sleep(600);
          }
        } else {
          logMsg(`${eCard.name} attacks YOU for ${eCard.atk} LP!`);
          currentPlayerHp -= eCard.atk;
          setPlayerHp(Math.max(0, currentPlayerHp));
          await sleep(600);
        }
      }
    }

    // Clean up dead minions and set ready state
    for (let i = 0; i < MAX_BOARD_SLOTS; i++) {
      if (newPBoard[i] && newPBoard[i].hp <= 0) {
         logMsg(`Your ${newPBoard[i].name} was destroyed!`);
         newPBoard[i] = null;
      } else if (newPBoard[i]) {
         newPBoard[i].ready = true;
      }

      if (newEBoard[i] && newEBoard[i].hp <= 0) {
         logMsg(`Enemy ${newEBoard[i].name} was destroyed!`);
         newEBoard[i] = null;
      } else if (newEBoard[i]) {
         newEBoard[i].ready = true;
      }
    }

    setPlayerBoard(newPBoard);
    setEnemyBoard(newEBoard);
    
    await sleep(500);
    combatInProgress.current = false;

    if (currentEnemyHp <= 0) {
      setGameState('win');
    } else if (currentPlayerHp <= 0) {
      setGameState('lose');
    } else {
      setGameState('enemy_turn');
    }
  }, [playerBoard, enemyBoard, enemyHp, playerHp, gameState]);

  // --- ENEMY AI ---
  const resolveEnemyTurn = useCallback(async () => {
    if (combatInProgress.current || gameState !== 'enemy_turn') return;
    combatInProgress.current = true;
    
    logMsg("Enemy's turn...");
    let eMana = enemyMaxMana;
    const newEBoard = [...enemyBoard];
    
    for (let i = 0; i < MAX_BOARD_SLOTS; i++) {
      if (newEBoard[i] === null) {
         if (eMana > 0 && Math.random() > 0.2) {
            let possibleCards = CARD_DB.filter(c => c.cost <= eMana);
            if (possibleCards.length > 0) {
               // Prefer playing stronger cards
               possibleCards.sort((a,b) => b.cost - a.cost);
               const template = possibleCards[0];
               const cardToPlay = { ...template, uid: Math.random().toString(36).substr(2, 9), ready: false };
               newEBoard[i] = cardToPlay;
               eMana -= cardToPlay.cost;
               logMsg(`Shadow summoned ${cardToPlay.name}!`);
               setEnemyBoard([...newEBoard]);
               await new Promise(r => setTimeout(r, 600));
            }
         }
      }
    }

    await new Promise(r => setTimeout(r, 600));
    combatInProgress.current = false;
    
    setTurnCount(prev => prev + 1);
    setPlayerMaxMana(prev => Math.min(10, prev + 1));
    setPlayerMana(Math.min(10, playerMaxMana + 1));
    
    setEnemyMaxMana(prev => Math.min(10, prev + 1));
    setEnemyMana(Math.min(10, enemyMaxMana + 1));

    drawCard(setPlayerHand);
    logMsg("Your turn!");
    setGameState('player_turn');
  }, [enemyBoard, enemyMaxMana, playerMaxMana, gameState]);

  // Orchestrator
  useEffect(() => {
    if (gameState === 'combat') {
      resolveCombat();
    } else if (gameState === 'enemy_turn') {
      resolveEnemyTurn();
    }
  }, [gameState, resolveCombat, resolveEnemyTurn]);


  // --- SUB-COMPONENTS ---
  const Card = ({ card, onClick, isSelected, isPlayable, small = false }) => {
    if (!card) return null;
    
    // Yu-Gi-Oh aesthetic normal monster color
    const frameColor = 'bg-[#c87635]'; 
    const bgColor = 'bg-[#c38c4b]';
    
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
           height: small ? 'max(14vh, 100px)' : 'max(20vh, 130px)',
           maxHeight: small ? '140px' : '220px'
        }}
      >
        <div className={`w-full h-full ${frameColor} border border-black/40 flex flex-col p-[2px]`}>
           {/* Name Row */}
           <div className="flex justify-between items-center border border-black/30 p-px shadow-sm bg-gradient-to-r from-gray-100 to-gray-300">
              <span className="font-serif font-black uppercase truncate text-black drop-shadow-sm leading-none" style={{ fontSize: small ? 'clamp(6px, 1.5vh, 10px)' : 'clamp(8px, 2vh, 12px)' }}>{card.name}</span>
              <div className="w-[1.5vh] h-[1.5vh] min-w-[12px] min-h-[12px] max-w-[16px] max-h-[16px] rounded-full bg-red-600 text-white font-bold flex items-center justify-center shadow-inner shrink-0" style={{ fontSize: 'clamp(6px, 1vh, 8px)' }}>
                 {card.element.charAt(0)}
              </div>
           </div>
           
           {/* Level/Stars */}
           <div className="flex justify-end mt-[2px] pr-1 h-[1.5vh] min-h-[10px]">
              {[...Array(card.cost)].map((_, i) => (
                <span key={i} className="text-yellow-400 leading-none drop-shadow-sm -ml-0.5" style={{ fontSize: small ? 'clamp(6px, 1.2vh, 10px)' : 'clamp(8px, 1.5vh, 12px)' }}>⭐</span>
              ))}
           </div>
           
           {/* Art Box */}
           <div className="border-[1.5px] border-gray-400 bg-gradient-to-b from-gray-100 to-gray-400 flex-grow flex items-center justify-center my-[2px] shadow-inner relative overflow-hidden">
              {/* Fake foil background */}
              <div className="absolute inset-0 bg-gradient-to-br from-transparent via-white/20 to-transparent transform -skew-x-12 animate-pulse" />
              <span className="drop-shadow-lg relative z-10" style={{ fontSize: small ? 'clamp(16px, 4vh, 24px)' : 'clamp(24px, 5vh, 40px)' }}>{card.img}</span>
           </div>
           
           {/* Effect Box */}
           <div className="bg-[#e4d4b3] border-[1.5px] border-orange-200/50 p-[2px] flex flex-col" style={{height: small ? '35%' : '40%'}}>
              <p className="font-serif font-black text-black border-b border-black/10 pb-px mb-px truncate" style={{ fontSize: small ? 'clamp(5px, 1vh, 8px)' : 'clamp(6px, 1.2vh, 10px)', lineHeight: '1.1' }}>
                 [{card.race} / Effect]
              </p>
              {!small && (
                 <p className="font-serif italic text-black overflow-hidden flex-grow opacity-90" style={{ fontSize: 'clamp(6px, 1.1vh, 9px)', lineHeight: '1.1' }}>
                    {card.desc}
                 </p>
              )}
              <div className="text-right border-t border-black/30 pt-px mt-auto flex justify-end gap-1">
                 <span className="font-black text-black leading-none" style={{ fontSize: small ? 'clamp(5px, 1vh, 8px)' : 'clamp(6px, 1.2vh, 10px)' }}>ATK/<span className="font-mono">{card.atk}</span></span>
                 <span className="font-black text-black leading-none" style={{ fontSize: small ? 'clamp(5px, 1vh, 8px)' : 'clamp(6px, 1.2vh, 10px)' }}>DEF/<span className="font-mono">{card.hp}</span></span>
              </div>
           </div>
        </div>

        {/* Ready Indicator */}
        {card.ready && (
          <div className="absolute inset-0 border-4 border-green-500 animate-pulse pointer-events-none rounded-sm" />
        )}
      </motion.div>
    );
  };

  const BoardSlot = ({ card, onClick, isEnemy }) => {
    return (
      <div 
        onClick={onClick}
        className={`border-2 rounded-sm flex items-center justify-center transition-colors
          ${card ? 'border-transparent' : 'border-blue-500/30 bg-blue-900/20'}
          ${!card && !isEnemy && gameState === 'player_turn' && selectedCardIndex !== null ? 'hover:bg-blue-600/40 cursor-pointer border-dashed border-yellow-400' : ''}
        `}
        style={{
           aspectRatio: '2.2/3.2',
           height: 'max(14vh, 100px)',
           maxHeight: '140px'
        }}
      >
         {card && <Card card={card} small />}
      </div>
    );
  };

  return (
    <div className="w-full h-screen md:h-[90vh] bg-[#000a20] bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-[#001b4a] to-[#000412] flex flex-col select-none text-white font-sans border-x-4 border-blue-600/30 relative overflow-hidden">
      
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
        <div className="text-right">
           <h1 className="text-lg md:text-2xl font-serif text-yellow-400 tracking-[0.2em] uppercase">Velvet Duel</h1>
           {gameState !== 'start' && <p className="text-xs text-blue-300 font-black">TURN {turnCount}</p>}
        </div>
      </div>

      {gameState === 'start' && (
        <div className="flex-grow flex flex-col items-center justify-center z-10 p-4">
           <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="max-w-md text-center p-6 bg-blue-950/80 border border-blue-400/30 rounded shadow-2xl backdrop-blur-sm"
           >
              <h2 className="text-3xl text-yellow-500 font-black mb-4">DUEL MONSTERS</h2>
              <p className="text-blue-200 mb-6 text-sm text-left leading-relaxed">
                 - Draw cards and spend <b>Stars (SP)</b> to summon Monsters.<br/>
                 - Hit <b>End Turn</b> to declare attacks automatically.<br/>
                 - Attack an empty slot to strike the opponent's Life Points directly.<br/>
                 - Reduce Enemy LP from 8000 to 0!
              </p>
              <button 
                 onClick={startGame}
                 className="bg-yellow-500 text-blue-950 font-black px-8 py-3 w-full hover:bg-yellow-400 transition-colors shadow-[0_0_15px_rgba(234,179,8,0.5)]"
              >
                 DUEL!
              </button>
           </motion.div>
        </div>
      )}

      {gameState !== 'start' && (
        <div className="flex-grow flex flex-col justify-between max-w-4xl mx-auto w-full z-10 p-2 md:p-4 pb-6">
           
           {/* ENEMY LEADER */}
           <div className="flex justify-between items-center bg-black/40 border border-blue-900 p-2 rounded-lg mb-2">
              <div className="flex items-center gap-2 md:gap-4">
                 <div className="w-10 h-10 md:w-12 md:h-12 bg-red-900 border-2 border-red-500 rounded-full flex items-center justify-center font-black text-xl shadow-[0_0_10px_red]">
                    😈
                 </div>
                 <div>
                    <p className="font-serif text-red-400 font-bold text-xs md:text-sm">SHADOW</p>
                    <p className="font-black text-lg md:text-xl text-white">LP: {enemyHp}</p>
                 </div>
              </div>
              <div className="text-right">
                 <p className="text-blue-300 font-black text-[10px] md:text-sm">STARS: {enemyMana}/{enemyMaxMana}</p>
              </div>
           </div>

           {/* BOARD ARENA */}
           <div className="flex-grow flex flex-col justify-center gap-4 md:gap-6 my-2 relative">
              
              <div className="absolute left-0 top-1/2 -translate-y-1/2 w-48 hidden lg:block bg-black/60 p-2 border border-blue-500/30 rounded text-xs">
                 <p className="text-yellow-500 font-black mb-2 border-b border-gray-600 pb-1">COMBAT LOG</p>
                 {combatLogs.map((log, i) => (
                    <p key={i} className="text-gray-300 mb-1">{log}</p>
                 ))}
              </div>

              {/* Enemy Board */}
              <div className="flex justify-center gap-2 md:gap-4">
                 {enemyBoard.map((card, idx) => (
                    <BoardSlot key={`e-${idx}`} card={card} isEnemy={true} />
                 ))}
              </div>

              {/* VS Divider */}
              <div className="w-full flex justify-center items-center gap-4 opacity-50">
                 <div className="h-px bg-gradient-to-r from-transparent via-blue-500 to-transparent flex-grow" />
                 <span className="font-serif text-blue-300 italic tracking-widest text-xs md:text-sm">BATTLEFIELD</span>
                 <div className="h-px bg-gradient-to-r from-transparent via-blue-500 to-transparent flex-grow" />
              </div>

              {/* Player Board */}
              <div className="flex justify-center gap-2 md:gap-4">
                 {playerBoard.map((card, idx) => (
                    <BoardSlot 
                      key={`p-${idx}`} 
                      card={card} 
                      onClick={() => handleSlotClick(idx)} 
                    />
                 ))}
              </div>
           </div>

           {/* PLAYER LEADER & HAND */}
           <div className="flex flex-col gap-2 relative">
              <div className="flex justify-between items-end bg-black/40 border border-blue-900 p-2 rounded-lg z-10 relative">
                 <div className="flex items-center gap-2 md:gap-4">
                    <div className="w-10 h-10 md:w-12 md:h-12 bg-blue-900 border-2 border-blue-400 rounded-full flex items-center justify-center font-black text-xl shadow-[0_0_10px_blue]">
                       🃏
                    </div>
                    <div>
                       <p className="font-serif text-blue-300 font-bold text-xs md:text-sm">TRICKSTER</p>
                       <p className="font-black text-lg md:text-xl text-white">LP: {playerHp}</p>
                    </div>
                 </div>
                 
                 <div className="flex flex-col items-end gap-2">
                    <div className="text-right">
                       <p className="text-blue-300 font-black text-[10px] md:text-sm">STARS: {playerMana}/{playerMaxMana}</p>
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

              {/* Hand - Fixed for Mobile Responsiveness using negative space */}
              <div className="flex justify-center -space-x-12 md:-space-x-8 mt-2 items-end overflow-visible z-20" style={{ height: 'max(20vh, 130px)' }}>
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
                             isPlayable={playerMana >= card.cost}
                          />
                       </motion.div>
                    ))}
                 </AnimatePresence>
                 {playerHand.length === 0 && (
                    <div className="h-full flex items-center text-gray-500 font-serif italic text-sm">No cards in hand.</div>
                 )}
              </div>
           </div>

        </div>
      )}

      {/* End Screen Overlay */}
      {(gameState === 'win' || gameState === 'lose') && (
         <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md">
            <motion.div 
               initial={{ scale: 0.5, opacity: 0 }}
               animate={{ scale: 1, opacity: 1 }}
               className="text-center"
            >
               <h2 className={`text-5xl md:text-8xl font-black mb-4 ${gameState === 'win' ? 'text-blue-400' : 'text-red-600'} drop-shadow-xl transform -skew-x-6`}>
                  {gameState === 'win' ? 'VICTORY' : 'DEFEAT'}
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

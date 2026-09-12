import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

// --- CONSTANTS & DATABASE ---
const MAX_BOARD_SLOTS = 3;
const MAX_HAND_SIZE = 5;

const CARD_DB = [
  { id: 'c1', name: 'Pixie', cost: 1, atk: 1, hp: 2, element: 'ELEC', color: 'bg-yellow-400', img: '🧚' },
  { id: 'c2', name: 'Slime', cost: 1, atk: 2, hp: 1, element: 'PHYS', color: 'bg-gray-400', img: '🦠' },
  { id: 'c3', name: 'Jack Frost', cost: 2, atk: 2, hp: 3, element: 'ICE', color: 'bg-cyan-400', img: '⛄' },
  { id: 'c4', name: 'Agathion', cost: 2, atk: 3, hp: 1, element: 'FIRE', color: 'bg-red-500', img: '🏺' },
  { id: 'c5', name: 'Arsene', cost: 3, atk: 4, hp: 2, element: 'PHYS', color: 'bg-red-700', img: '🎩' },
  { id: 'c6', name: 'Carmen', cost: 3, atk: 3, hp: 4, element: 'FIRE', color: 'bg-rose-500', img: '💃' },
  { id: 'c7', name: 'Zorro', cost: 4, atk: 4, hp: 5, element: 'WIND', color: 'bg-green-500', img: '🤺' },
  { id: 'c8', name: 'Capt. Kidd', cost: 5, atk: 6, hp: 4, element: 'ELEC', color: 'bg-yellow-500', img: '🏴‍☠️' },
  { id: 'c9', name: 'Johanna', cost: 5, atk: 4, hp: 7, element: 'PHYS', color: 'bg-slate-300', img: '🏍️' },
  { id: 'c10', name: 'Thor', cost: 7, atk: 8, hp: 8, element: 'ELEC', color: 'bg-yellow-300', img: '⚡' },
];

const generateCard = () => {
  const template = CARD_DB[Math.floor(Math.random() * CARD_DB.length)];
  return { ...template, uid: Math.random().toString(36).substr(2, 9) };
};

// --- COMPONENT ---
export default function VelvetDuel({ onBack }) {
  const [gameState, setGameState] = useState('start'); // start, player_turn, combat, enemy_turn, win, lose
  
  // Players
  const [playerHp, setPlayerHp] = useState(20);
  const [playerMana, setPlayerMana] = useState(1);
  const [playerMaxMana, setPlayerMaxMana] = useState(1);
  
  const [enemyHp, setEnemyHp] = useState(20);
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

  const logMsg = (msg) => {
    setCombatLogs(prev => [...prev, msg].slice(-4)); // Keep last 4 logs
  };

  const drawCard = (hand, setHandFn) => {
    setHandFn(prev => {
      if (prev.length < MAX_HAND_SIZE) return [...prev, generateCard()];
      return prev;
    });
  };

  const startGame = () => {
    setPlayerHp(20);
    setEnemyHp(20);
    setPlayerMaxMana(1);
    setPlayerMana(1);
    setEnemyMaxMana(1);
    setEnemyMana(1);
    setPlayerBoard([null, null, null]);
    setEnemyBoard([null, null, null]);
    setPlayerHand([generateCard(), generateCard(), generateCard()]);
    setCombatLogs(['Duel Started!']);
    setTurnCount(1);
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
      logMsg("Not enough SP!");
      setSelectedCardIndex(null);
      return;
    }

    // Play Card
    setPlayerMana(prev => prev - card.cost);
    const newBoard = [...playerBoard];
    newBoard[slotIndex] = { ...card, ready: false }; // Cannot attack on first turn (summoning sickness)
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
    logMsg("Combat Phase begins...");
    let currentEnemyHp = enemyHp;
    let currentPlayerHp = playerHp;

    const newPBoard = [...playerBoard];
    const newEBoard = [...enemyBoard];

    // Helper to pause execution for visual effect
    const sleep = ms => new Promise(r => setTimeout(r, ms));

    // Player attacks
    for (let i = 0; i < MAX_BOARD_SLOTS; i++) {
      let pCard = newPBoard[i];
      if (pCard && pCard.ready) {
        if (newEBoard[i]) {
          // Attack enemy minion
          logMsg(`${pCard.name} attacks ${newEBoard[i].name}!`);
          newEBoard[i].hp -= pCard.atk;
          pCard.hp -= newEBoard[i].atk;
          await sleep(600);
        } else {
          // Attack enemy directly
          logMsg(`${pCard.name} attacks the Shadow directly for ${pCard.atk} DMG!`);
          currentEnemyHp -= pCard.atk;
          setEnemyHp(currentEnemyHp);
          await sleep(600);
        }
      }
    }

    // Enemy attacks
    for (let i = 0; i < MAX_BOARD_SLOTS; i++) {
      let eCard = newEBoard[i];
      if (eCard && eCard.ready) {
        if (newPBoard[i]) {
          // Enemy attacks player minion (already happened in clash, but if we want turn-based clash...)
          // Wait, standard card games: attacker deals damage, defender retaliates simultaneously.
          // Since we already calculated retaliation during player turn, only attack if enemy wasn't attacked?
          // Actually, let's make it Hearthstone style automatic: 
          // Enemies attack whatever is in front of them.
          if (newPBoard[i].hp > 0) {
             logMsg(`${eCard.name} attacks ${newPBoard[i].name}!`);
             newPBoard[i].hp -= eCard.atk;
             eCard.hp -= newPBoard[i].atk;
             await sleep(600);
          }
        } else {
          // Attack player directly
          logMsg(`${eCard.name} attacks YOU for ${eCard.atk} DMG!`);
          currentPlayerHp -= eCard.atk;
          setPlayerHp(currentPlayerHp);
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
         newPBoard[i].ready = true; // Ready for next turn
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

    if (currentEnemyHp <= 0) {
      setGameState('win');
    } else if (currentPlayerHp <= 0) {
      setGameState('lose');
    } else {
      setGameState('enemy_turn');
    }

  }, [playerBoard, enemyBoard, enemyHp, playerHp]);

  // --- ENEMY AI ---
  const resolveEnemyTurn = useCallback(async () => {
    logMsg("Enemy's turn...");
    let eMana = enemyMaxMana;
    const newEBoard = [...enemyBoard];
    
    // Very simple AI: Generate random cards until out of mana, place in empty slots.
    for (let i = 0; i < MAX_BOARD_SLOTS; i++) {
      if (newEBoard[i] === null) {
         // 50% chance to try playing a card, or if it has lots of mana
         if (eMana > 0 && Math.random() > 0.3) {
            // Generate a card the enemy can afford (or cheat slightly)
            let possibleCards = CARD_DB.filter(c => c.cost <= eMana);
            if (possibleCards.length > 0) {
               const template = possibleCards[Math.floor(Math.random() * possibleCards.length)];
               const cardToPlay = { ...template, uid: Math.random().toString(36).substr(2, 9), ready: false };
               newEBoard[i] = cardToPlay;
               eMana -= cardToPlay.cost;
               logMsg(`Shadow summoned ${cardToPlay.name}!`);
               setEnemyBoard([...newEBoard]);
               await new Promise(r => setTimeout(r, 800));
            }
         }
      }
    }

    await new Promise(r => setTimeout(r, 1000));
    
    // Start Player Turn again
    setTurnCount(prev => prev + 1);
    setPlayerMaxMana(prev => Math.min(10, prev + 1));
    setPlayerMana(Math.min(10, playerMaxMana + 1));
    
    setEnemyMaxMana(prev => Math.min(10, prev + 1));
    setEnemyMana(Math.min(10, enemyMaxMana + 1));

    drawCard(playerHand, setPlayerHand);
    logMsg("Your turn!");
    setGameState('player_turn');
  }, [enemyBoard, enemyMaxMana, playerMaxMana, playerHand]);

  // State Machine Orchestrator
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
    
    const baseClass = small ? "w-16 h-24 md:w-20 md:h-28 text-[10px] md:text-xs" : "w-24 h-32 md:w-32 md:h-44 text-xs md:text-sm";
    
    return (
      <motion.div 
        whileHover={onClick && isPlayable ? { y: -10 } : {}}
        onClick={onClick}
        className={`
          ${baseClass} rounded-lg border-2 flex flex-col justify-between shadow-lg overflow-hidden relative cursor-pointer transition-all
          ${isSelected ? 'border-yellow-300 shadow-[0_0_15px_rgba(253,224,71,1)] -translate-y-4' : 'border-black/50'}
          ${!isPlayable && onClick ? 'opacity-50 grayscale' : ''}
          ${card.color}
        `}
      >
        {/* Cost Bubble */}
        <div className="absolute top-1 left-1 bg-blue-900 text-white rounded-full w-5 h-5 md:w-6 md:h-6 flex items-center justify-center font-black border border-blue-400 z-10">
           {card.cost}
        </div>
        
        <div className="w-full text-center py-1 bg-black/60 pt-2 md:pt-3">
           <span className="font-black text-white truncate px-1 block">{card.name}</span>
        </div>
        
        <div className="flex-grow flex items-center justify-center bg-black/20 text-3xl md:text-5xl">
           {card.img}
        </div>
        
        <div className="w-full bg-black/80 flex justify-between px-2 py-1 font-black">
           <span className="text-yellow-400">⚔️{card.atk}</span>
           <span className="text-red-500">❤️{card.hp}</span>
        </div>
        
        {/* Ready Indicator */}
        {card.ready && (
          <div className="absolute inset-0 border-4 border-green-500 animate-pulse pointer-events-none rounded-lg" />
        )}
      </motion.div>
    );
  };

  const BoardSlot = ({ card, onClick, isEnemy }) => {
    return (
      <div 
        onClick={onClick}
        className={`w-16 h-24 md:w-24 md:h-32 border-2 rounded-lg flex items-center justify-center transition-colors
          ${card ? 'border-transparent' : 'border-blue-500/30 bg-blue-900/20'}
          ${!card && !isEnemy && gameState === 'player_turn' && selectedCardIndex !== null ? 'hover:bg-blue-600/40 cursor-pointer border-dashed border-yellow-400' : ''}
        `}
      >
         {card && <Card card={card} small />}
      </div>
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
        <div className="text-right">
           <h1 className="text-lg md:text-2xl font-serif text-yellow-400 tracking-[0.2em] uppercase">Velvet Duel</h1>
           {gameState !== 'start' && <p className="text-xs text-blue-300 font-black">TURN {turnCount}</p>}
        </div>
      </div>

      {gameState === 'start' && (
        <div className="flex-grow flex flex-col items-center justify-center z-10">
           <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="max-w-md text-center p-6 bg-blue-950/80 border border-blue-400/30 rounded shadow-2xl backdrop-blur-sm"
           >
              <h2 className="text-3xl text-yellow-500 font-black mb-4">PERSONA TCG</h2>
              <p className="text-blue-200 mb-6 text-sm text-left leading-relaxed">
                 A tactical card battler.<br/><br/>
                 - Draw cards and spend <b>SP</b> (Mana) to summon Personas to the board.<br/>
                 - Personas attack automatically during the Combat phase.<br/>
                 - They attack the enemy directly in front of them, or the Shadow Leader if the slot is empty.<br/>
                 - Reduce the Shadow's HP to 0 to win!
              </p>
              <button 
                 onClick={startGame}
                 className="bg-yellow-500 text-blue-950 font-black px-8 py-3 w-full hover:bg-yellow-400 transition-colors shadow-[0_0_15px_rgba(234,179,8,0.5)]"
              >
                 ENTER COMBAT
              </button>
           </motion.div>
        </div>
      )}

      {gameState !== 'start' && (
        <div className="flex-grow flex flex-col justify-between max-w-4xl mx-auto w-full z-10 p-2 md:p-4">
           
           {/* ENEMY LEADER */}
           <div className="flex justify-between items-center bg-black/40 border border-blue-900 p-2 rounded-lg mb-2">
              <div className="flex items-center gap-4">
                 <div className="w-12 h-12 bg-red-900 border-2 border-red-500 rounded-full flex items-center justify-center font-black text-xl shadow-[0_0_10px_red]">
                    😈
                 </div>
                 <div>
                    <p className="font-serif text-red-400 font-bold">SHADOW</p>
                    <p className="font-black text-xl text-white">HP: {enemyHp} <span className="text-red-500 text-sm">/ 20</span></p>
                 </div>
              </div>
              <div className="text-right">
                 <p className="text-blue-300 font-black text-sm">SP: {enemyMana}/{enemyMaxMana}</p>
                 <div className="flex gap-1 mt-1 justify-end">
                    {[...Array(enemyMaxMana)].map((_, i) => (
                       <div key={i} className={`w-3 h-3 rounded-full ${i < enemyMana ? 'bg-blue-400 shadow-[0_0_5px_blue]' : 'bg-gray-700'}`} />
                    ))}
                 </div>
              </div>
           </div>

           {/* BOARD ARENA */}
           <div className="flex-grow flex flex-col justify-center gap-4 md:gap-8 my-4 relative">
              
              {/* Combat Log overlay (absolute to not mess up layout) */}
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
                 <span className="font-serif text-blue-300 italic tracking-widest text-sm">BATTLEFIELD</span>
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
           <div className="flex flex-col gap-2">
              <div className="flex justify-between items-end bg-black/40 border border-blue-900 p-2 rounded-lg">
                 <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-blue-900 border-2 border-blue-400 rounded-full flex items-center justify-center font-black text-xl shadow-[0_0_10px_blue]">
                       🃏
                    </div>
                    <div>
                       <p className="font-serif text-blue-300 font-bold">TRICKSTER</p>
                       <p className="font-black text-xl text-white">HP: {playerHp} <span className="text-blue-500 text-sm">/ 20</span></p>
                    </div>
                 </div>
                 
                 <div className="flex flex-col items-end gap-2">
                    <div className="text-right">
                       <p className="text-blue-300 font-black text-sm">SP: {playerMana}/{playerMaxMana}</p>
                       <div className="flex gap-1 mt-1 justify-end">
                          {[...Array(playerMaxMana)].map((_, i) => (
                             <div key={i} className={`w-3 h-3 rounded-full ${i < playerMana ? 'bg-blue-400 shadow-[0_0_5px_blue]' : 'bg-gray-700'}`} />
                          ))}
                       </div>
                    </div>
                    <button 
                       onClick={endTurn}
                       disabled={gameState !== 'player_turn'}
                       className={`px-4 py-1 font-black rounded border-2 transition-all ${gameState === 'player_turn' ? 'bg-yellow-500 border-yellow-300 text-black shadow-[0_0_10px_yellow] hover:bg-yellow-400' : 'bg-gray-800 border-gray-600 text-gray-500 cursor-not-allowed'}`}
                    >
                       {gameState === 'player_turn' ? 'END TURN' : 'WAIT...'}
                    </button>
                 </div>
              </div>

              {/* Hand */}
              <div className="flex justify-center gap-2 mt-2 h-36 md:h-48 items-end">
                 <AnimatePresence>
                    {playerHand.map((card, idx) => (
                       <motion.div
                          key={card.uid}
                          initial={{ y: 50, opacity: 0 }}
                          animate={{ y: 0, opacity: 1 }}
                          exit={{ scale: 0, opacity: 0 }}
                          className="origin-bottom"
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
               <h2 className={`text-6xl md:text-8xl font-black mb-4 ${gameState === 'win' ? 'text-blue-400' : 'text-red-600'} drop-shadow-xl transform -skew-x-6`}>
                  {gameState === 'win' ? 'VICTORY' : 'DEFEAT'}
               </h2>
               <button 
                  onClick={startGame}
                  className="bg-transparent border-2 border-yellow-500 text-yellow-500 font-black px-8 py-3 hover:bg-yellow-500 hover:text-black transition-colors mt-8"
               >
                  PLAY AGAIN
               </button>
            </motion.div>
         </div>
      )}

    </div>
  );
}

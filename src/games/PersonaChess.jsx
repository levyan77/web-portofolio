import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Chess } from 'chess.js';

// --- SIMPLE CHESS AI ---
const PIECE_VALUES = { p: 10, n: 30, b: 30, r: 50, q: 90, k: 900 };

const evaluateBoard = (chess) => {
  let score = 0;
  const board = chess.board();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (piece) {
        const val = PIECE_VALUES[piece.type];
        // Center control bonus for simplicity
        const centerBonus = (r >= 3 && r <= 4 && c >= 3 && c <= 4) ? 1 : 0;
        score += piece.color === 'w' ? (val + centerBonus) : -(val + centerBonus);
      }
    }
  }
  return score;
};

const minimax = (chess, depth, alpha, beta, isMaximizingPlayer) => {
  if (depth === 0 || chess.isGameOver()) {
    return evaluateBoard(chess);
  }
  const moves = chess.moves();
  if (isMaximizingPlayer) {
    let maxEval = -Infinity;
    for (let move of moves) {
      chess.move(move);
      let ev = minimax(chess, depth - 1, alpha, beta, false);
      chess.undo();
      maxEval = Math.max(maxEval, ev);
      alpha = Math.max(alpha, ev);
      if (beta <= alpha) break;
    }
    return maxEval;
  } else {
    let minEval = Infinity;
    for (let move of moves) {
      chess.move(move);
      let ev = minimax(chess, depth - 1, alpha, beta, true);
      chess.undo();
      minEval = Math.min(minEval, ev);
      beta = Math.min(beta, ev);
      if (beta <= alpha) break;
    }
    return minEval;
  }
};

const getBestMove = (chess, depth) => {
  const moves = chess.moves();
  if (moves.length === 0) return null;
  moves.sort(() => Math.random() - 0.5); // Shuffle for variety
  
  let bestMove = null;
  let bestValue = Infinity; // AI plays Black (minimizing)

  for (let move of moves) {
    chess.move(move);
    const boardValue = minimax(chess, depth - 1, -Infinity, Infinity, true);
    chess.undo();
    if (boardValue < bestValue) {
      bestValue = boardValue;
      bestMove = move;
    }
  }
  return bestMove || moves[0];
};

export default function PersonaChess({ onBack }) {
  const [game, setGame] = useState(new Chess());
  const [selectedSquare, setSelectedSquare] = useState(null);
  const [validMoves, setValidMoves] = useState([]);
  const [checkAlert, setCheckAlert] = useState(false);
  const [gameMode, setGameMode] = useState('2p'); // '2p', 'easy', 'normal', 'hard'
  const [isThinking, setIsThinking] = useState(false);

  // Unicode chess pieces mapping
  const PIECE_SYMBOLS = {
    p: '♟', n: '♞', b: '♝', r: '♜', q: '♛', k: '♚'
  };

  useEffect(() => {
    if (gameMode !== '2p' && game.turn() === 'b' && !game.isGameOver()) {
       setIsThinking(true);
       
       // Use setTimeout to allow UI to render "Thinking..." state
       const timer = setTimeout(() => {
          const depth = gameMode === 'easy' ? 1 : gameMode === 'normal' ? 2 : 3;
          const bestMove = getBestMove(game, depth);
          
          if (bestMove) {
             game.move(bestMove);
             setGame(new Chess(game.fen()));
             if (game.inCheck()) {
                setCheckAlert(true);
                setTimeout(() => setCheckAlert(false), 2000);
             }
          }
          setIsThinking(false);
       }, 300);
       
       return () => clearTimeout(timer);
    }
  }, [game.fen(), gameMode]);

  const handleSquareClick = (square) => {
    if (game.isGameOver() || (gameMode !== '2p' && game.turn() === 'b') || isThinking) return;

    // If we click on a valid move square (and have a selected piece)
    if (selectedSquare && validMoves.includes(square)) {
      const move = game.move({
        from: selectedSquare,
        to: square,
        promotion: 'q' // always promote to queen for simplicity
      });

      if (move) {
        setGame(new Chess(game.fen()));
        setSelectedSquare(null);
        setValidMoves([]);
        
        if (game.inCheck()) {
           setCheckAlert(true);
           setTimeout(() => setCheckAlert(false), 2000);
        }
      }
      return;
    }

    // Otherwise, try to select a piece
    const piece = game.get(square);
    if (piece && piece.color === game.turn()) {
      setSelectedSquare(square);
      const moves = game.moves({ square, verbose: true }).map(m => m.to);
      setValidMoves(moves);
    } else {
      setSelectedSquare(null);
      setValidMoves([]);
    }
  };

  const resetGame = () => {
     setGame(new Chess());
     setSelectedSquare(null);
     setValidMoves([]);
     setIsThinking(false);
  };

  const board = game.board();

  return (
    <div className="w-full h-[100dvh] flex flex-col items-center select-none overflow-hidden touch-none relative bg-[#111]">
      
      {/* RETREAT BUTTON (Absolute Top Left) */}
      <div className="absolute top-4 left-4 z-50">
        <button 
          onClick={onBack}
          className="bg-white text-black px-4 py-1 font-black italic border-2 border-black transform -skew-x-12 shadow-[4px_4px_0_black] hover:bg-[#e50000] hover:text-white transition-colors"
        >
          ◀ RETREAT
        </button>
      </div>

      <div className="w-[95%] max-w-2xl relative z-10 flex flex-col items-center h-full pt-16 pb-4">
        
        {/* HEADER */}
        <div className="w-full bg-[#e50000] border-4 border-black p-2 md:p-4 shadow-[4px_4px_0_white] transform -skew-x-2 mb-2 flex justify-between items-center z-20">
           <div>
              <h1 className="text-xl md:text-3xl font-black italic text-white drop-shadow-[2px_2px_0_black]">ROYAL GAME</h1>
              <p className="text-black font-bold text-[10px] md:text-sm">Persona Chess</p>
           </div>
           
           <div className={`px-2 md:px-4 py-1 md:py-2 font-black italic text-xs md:text-xl border-2 border-black ${game.turn() === 'w' ? 'bg-white text-black' : 'bg-black text-white'}`}>
              {game.turn() === 'w' ? 'WHITE TURN' : isThinking ? 'THINKING...' : 'BLACK TURN'}
           </div>
        </div>

        {/* GAME MODE SELECTOR */}
        <div className="flex flex-wrap justify-center gap-1 md:gap-2 mb-4 md:mb-6 mt-1 z-20">
           <button onClick={() => { setGameMode('2p'); resetGame(); }} className={`px-2 md:px-4 py-1 font-black italic border-2 border-black transform -skew-x-6 text-[10px] md:text-sm ${gameMode === '2p' ? 'bg-yellow-400 text-black shadow-[2px_2px_0_white]' : 'bg-gray-800 text-white'}`}>
              LOCAL 2P
           </button>
           <button onClick={() => { setGameMode('easy'); resetGame(); }} className={`px-2 md:px-4 py-1 font-black italic border-2 border-black transform -skew-x-6 text-[10px] md:text-sm ${gameMode === 'easy' ? 'bg-green-400 text-black shadow-[2px_2px_0_white]' : 'bg-gray-800 text-white'}`}>
              VS SHADOW
           </button>
           <button onClick={() => { setGameMode('normal'); resetGame(); }} className={`px-2 md:px-4 py-1 font-black italic border-2 border-black transform -skew-x-6 text-[10px] md:text-sm ${gameMode === 'normal' ? 'bg-blue-400 text-black shadow-[2px_2px_0_white]' : 'bg-gray-800 text-white'}`}>
              VS AKECHI
           </button>
           <button onClick={() => { setGameMode('hard'); resetGame(); }} className={`px-2 md:px-4 py-1 font-black italic border-2 border-black transform -skew-x-6 text-[10px] md:text-sm ${gameMode === 'hard' ? 'bg-[#e50000] text-white shadow-[2px_2px_0_white]' : 'bg-gray-800 text-white'}`}>
              VS TWINS
           </button>
        </div>

        {/* CHESS BOARD WRAPPER (Flexible Box to take remaining space) */}
        <div className="flex-1 w-full flex items-center justify-center relative perspective-[1200px] mb-8">
           
           {/* 3D Board Container */}
           <div 
             className="relative border-4 md:border-8 border-black bg-[#222] p-1 shadow-[10px_10px_0_rgba(229,0,0,0.8)] z-10 transition-transform duration-700 ease-in-out"
             style={{ 
                transformStyle: 'preserve-3d',
                transform: `rotateX(45deg) rotateZ(${game.turn() === 'w' ? -15 : 165}deg)`
             }}
           >
              {/* Ransomware Coordinates (Cols) */}
              <div className="absolute -top-8 left-0 w-full flex justify-around px-2 z-0 pointer-events-none">
                 {['A','B','C','D','E','F','G','H'].map((col, i) => (
                    <span key={col} className={`font-black text-sm md:text-xl px-1 md:px-2 py-0 md:py-1 transform ${i % 2 === 0 ? 'bg-white text-black rotate-6' : 'bg-[#e50000] text-white -rotate-6'} border-2 border-black shadow-[2px_2px_0_black]`}>
                       <div className="transition-transform duration-700 ease-in-out" style={{ transform: `rotateZ(${game.turn() === 'w' ? 0 : 180}deg)` }}>
                          {col}
                       </div>
                    </span>
                 ))}
              </div>
              
              {/* Ransomware Coordinates (Rows) */}
              <div className="absolute -left-8 top-0 h-full flex flex-col justify-around py-2 z-0 pointer-events-none">
                 {[8,7,6,5,4,3,2,1].map((row, i) => (
                    <span key={row} className={`font-black text-sm md:text-xl px-1 md:px-2 py-0 md:py-1 transform ${i % 2 !== 0 ? 'bg-black text-white rotate-3' : 'bg-white text-black -rotate-12'} border-2 border-black shadow-[2px_2px_0_#e50000]`}>
                       <div className="transition-transform duration-700 ease-in-out" style={{ transform: `rotateZ(${game.turn() === 'w' ? 0 : 180}deg)` }}>
                          {row}
                       </div>
                    </span>
                 ))}
              </div>

              {/* Aspect Square Grid that scales with viewport vmin */}
              <div 
                 className="grid grid-cols-8 grid-rows-8 w-[70vmin] max-w-[450px] aspect-square"
                 style={{ transformStyle: 'preserve-3d' }}
              >
                 {board.map((row, rowIndex) => (
                    row.map((piece, colIndex) => {
                       const isLightSquare = (rowIndex + colIndex) % 2 === 0;
                       const squareId = String.fromCharCode(97 + colIndex) + (8 - rowIndex);
                       const isSelected = selectedSquare === squareId;
                       const isValideMove = validMoves.includes(squareId);
                       const isKingInCheck = piece && piece.type === 'k' && piece.color === game.turn() && game.inCheck();

                       let bgColor = isLightSquare ? 'bg-[#ffcccc]' : 'bg-[#a30000]';
                       let zIndex = 1;
                       if (isSelected) {
                          bgColor = 'bg-yellow-400 border-2 border-white';
                          zIndex = 10;
                       }
                       if (isKingInCheck) {
                          bgColor = 'bg-black animate-pulse';
                       }
                       if (isValideMove && !piece) {
                          bgColor = isLightSquare ? 'bg-[#ff8888]' : 'bg-[#e50000]';
                       }

                       // Volumetric 3D Shadow for pieces
                       const get3DShadow = (isWhite) => {
                          const base = isWhite ? '#999' : '#330000';
                          let shadow = '';
                          for(let i=1; i<=12; i++) {
                             shadow += `0px ${i}px 0px ${base}, `;
                          }
                          shadow += `0px 15px 10px rgba(0,0,0,0.8)`;
                          return shadow;
                       };

                       return (
                          <div 
                            key={squareId}
                            className={`relative flex items-center justify-center ${bgColor} transition-colors border-[1px] border-black/20 hover:bg-white`}
                            style={{ transformStyle: 'preserve-3d', zIndex }}
                          >
                             {/* HITBOX OVERLAY (Fixes pointer issues on 3D objects) */}
                             <div 
                                className="absolute inset-0 z-50 cursor-pointer"
                                onPointerDown={(e) => {
                                   e.stopPropagation();
                                   handleSquareClick(squareId);
                                }}
                             />

                             {/* Valid Move Indicator (Capture) */}
                             {isValideMove && piece && (
                                <div className="absolute inset-0 m-auto w-[90%] h-[90%] border-4 border-yellow-400 z-0 pointer-events-none"></div>
                             )}

                             {/* Valid Move Indicator (Empty) */}
                             {isValideMove && !piece && (
                                <div className="absolute inset-0 m-auto w-3 h-3 md:w-5 md:h-5 bg-black rounded-full opacity-30 z-0 shadow-[0_0_10px_black] pointer-events-none"></div>
                             )}

                             {/* Piece */}
                             {piece && (
                                <div 
                                   className="transition-transform duration-700 ease-in-out z-20 pointer-events-none absolute inset-0 flex items-center justify-center"
                                   style={{ 
                                      transformStyle: 'preserve-3d',
                                      transform: `rotateZ(${game.turn() === 'w' ? 15 : -165}deg)`
                                   }}
                                >
                                   <motion.div 
                                     initial={{ scale: 0.8, opacity: 0 }}
                                     animate={{ 
                                        scale: 1, 
                                        opacity: 1, 
                                        rotateX: -45, 
                                        y: -10 
                                     }}
                                     className={`text-[8vmin] md:text-5xl pointer-events-none ${piece.color === 'w' ? 'text-white' : 'text-black'}`}
                                     style={{
                                        transformOrigin: 'bottom center',
                                        textShadow: get3DShadow(piece.color === 'w')
                                     }}
                                   >
                                      {PIECE_SYMBOLS[piece.type]}
                                   </motion.div>
                                </div>
                             )}
                          </div>
                       );
                    })
                 ))}
              </div>
              
              {/* Decorator borders */}
              <div className="absolute -top-2 -left-2 md:-top-4 md:-left-4 w-4 h-4 md:w-8 md:h-8 bg-black border border-white" style={{ transform: 'translateZ(1px)' }}></div>
              <div className="absolute -bottom-2 -right-2 md:-bottom-4 md:-right-4 w-4 h-4 md:w-8 md:h-8 bg-[#e50000] border border-black" style={{ transform: 'translateZ(1px)' }}></div>
           </div>
           
           <button 
              onClick={resetGame}
              className="absolute -bottom-8 bg-white text-black px-6 py-2 font-black italic border-4 border-black hover:bg-black hover:text-white transition-colors shadow-[4px_4px_0_#e50000] transform skew-x-12 z-30 text-sm md:text-base"
           >
              RESET BOARD
           </button>
        </div>

        {/* CHECK CUT-IN */}
        <AnimatePresence>
           {checkAlert && (
              <motion.div 
                 initial={{ scale: 0, rotate: -20 }}
                 animate={{ scale: 1, rotate: 0 }}
                 exit={{ scale: 2, opacity: 0 }}
                 className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 z-50 pointer-events-none"
              >
                 <div className="bg-[#e50000] text-white px-8 py-4 font-black italic text-6xl md:text-8xl border-8 border-black shadow-[10px_10px_0_white] transform -skew-x-12">
                    HOLD UP!
                 </div>
              </motion.div>
           )}
        </AnimatePresence>

        {/* GAME OVER SCREEN */}
        <AnimatePresence>
           {game.isGameOver() && (
              <motion.div 
                 initial={{ opacity: 0 }}
                 animate={{ opacity: 1 }}
                 className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm px-4"
              >
                 <div className="absolute inset-0 bg-[repeating-linear-gradient(45deg,transparent,transparent_20px,rgba(229,0,0,0.1)_20px,rgba(229,0,0,0.1)_40px)] z-0 pointer-events-none"></div>
                 
                 <motion.div 
                   initial={{ scale: 0.5, y: 100, rotate: -5 }}
                   animate={{ scale: 1, y: 0, rotate: -2 }}
                   className="bg-white text-black p-8 md:p-12 border-8 border-black shadow-[20px_20px_0_#e50000] flex flex-col items-center max-w-lg text-center z-10"
                 >
                    <h2 className="text-5xl md:text-7xl font-black italic mb-2 mt-4 tracking-tighter text-[#e50000] uppercase drop-shadow-[2px_2px_0_black]">
                       {game.isCheckmate() ? 'THE SHOW IS OVER!' : 'DRAW!'}
                    </h2>
                    
                    <div className="w-full h-2 bg-black mb-6"></div>

                    {game.isCheckmate() && (
                       <p className="text-black font-bold text-xl mb-8 italic">
                          {game.turn() === 'w' ? 'Black' : 'White'} Phantom takes the victory!
                       </p>
                    )}

                    <button 
                      onClick={resetGame}
                      className="bg-[#e50000] text-white text-2xl font-black italic px-8 py-3 hover:bg-black transition-colors border-4 border-black shadow-[6px_6px_0_black] transform skew-x-[-10deg] hover:-translate-y-1"
                    >
                      PLAY AGAIN
                    </button>
                 </motion.div>
              </motion.div>
           )}
        </AnimatePresence>
      </div>
    </div>
  );
}

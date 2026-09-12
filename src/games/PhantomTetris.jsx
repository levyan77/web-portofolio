import React, { useState, useEffect, useCallback, useRef } from 'react';

// --- CONSTANTS ---
const STAGE_WIDTH = 10;
const STAGE_HEIGHT = 20;

const TETROMINOES = {
  0: { shape: [[0]], color: 'transparent', border: 'transparent' },
  I: { shape: [[0, 'I', 0, 0], [0, 'I', 0, 0], [0, 'I', 0, 0], [0, 'I', 0, 0]], color: '#00ffff', border: '#008888' },
  J: { shape: [[0, 'J', 0], [0, 'J', 0], ['J', 'J', 0]], color: '#0000ff', border: '#000088' },
  L: { shape: [[0, 'L', 0], [0, 'L', 0], [0, 'L', 'L']], color: '#ffa500', border: '#884400' },
  O: { shape: [['O', 'O'], ['O', 'O']], color: '#ffff00', border: '#888800' },
  S: { shape: [[0, 'S', 'S'], ['S', 'S', 0], [0, 0, 0]], color: '#00ff00', border: '#008800' },
  T: { shape: [[0, 0, 0], ['T', 'T', 'T'], [0, 'T', 0]], color: '#800080', border: '#440044' },
  Z: { shape: [['Z', 'Z', 0], [0, 'Z', 'Z'], [0, 0, 0]], color: '#e50000', border: '#660000' },
};

const createStage = () => Array.from(Array(STAGE_HEIGHT), () => new Array(STAGE_WIDTH).fill([0, 'clear']));

// --- COMPONENT ---
export default function PhantomTetris({ onBack }) {
  const [gameState, setGameState] = useState('start'); // 'start', 'playing', 'paused', 'gameover'
  const [dropTime, setDropTime] = useState(null);
  
  const [player, setPlayer] = useState({
    pos: { x: 0, y: 0 },
    tetromino: TETROMINOES[0].shape,
    pieceName: 0,
    collided: false,
  });

  const [stage, setStage] = useState(createStage());
  
  const [score, setScore] = useState(0);
  const [rows, setRows] = useState(0);
  const [level, setLevel] = useState(1);
  const [linesClearedAction, setLinesClearedAction] = useState(false);

  // New Features: 7-Bag, Hold, Next
  const bagRef = useRef([]);
  const [nextPieceName, setNextPieceName] = useState(null);
  const [heldPiece, setHeldPiece] = useState(null);
  const [canHold, setCanHold] = useState(true);

  const getNextPieceName = useCallback(() => {
     if (bagRef.current.length === 0) {
        const newBag = ['I', 'J', 'L', 'O', 'S', 'T', 'Z'];
        for (let i = newBag.length - 1; i > 0; i--) {
           const j = Math.floor(Math.random() * (i + 1));
           [newBag[i], newBag[j]] = [newBag[j], newBag[i]];
        }
        bagRef.current = newBag;
     }
     return bagRef.current.pop();
  }, []);

  const togglePause = useCallback(() => {
    setGameState(prev => {
      if (prev === 'playing') return 'paused';
      if (prev === 'paused') return 'playing';
      return prev;
    });
  }, []);

  // --- LOGIC ---
  const checkCollision = (player, stage, { x: moveX, y: moveY }) => {
    for (let y = 0; y < player.tetromino.length; y += 1) {
      for (let x = 0; x < player.tetromino[y].length; x += 1) {
        if (player.tetromino[y][x] !== 0) {
          if (
            !stage[y + player.pos.y + moveY] || 
            !stage[y + player.pos.y + moveY][x + player.pos.x + moveX] || 
            (stage[y + player.pos.y + moveY][x + player.pos.x + moveX][1] !== 'clear' && 
             stage[y + player.pos.y + moveY][x + player.pos.x + moveX][1] !== 'ghost')
          ) {
            return true;
          }
        }
      }
    }
    return false;
  };

  const updatePlayerPos = ({ x, y, collided }) => {
    setPlayer(prev => ({
      ...prev,
      pos: { x: (prev.pos.x + x), y: (prev.pos.y + y) },
      collided,
    }));
  };

  const resetPlayer = useCallback(() => {
    setPlayer({
      pos: { x: STAGE_WIDTH / 2 - 2, y: 0 },
      tetromino: TETROMINOES[nextPieceName].shape,
      pieceName: nextPieceName,
      collided: false,
    });
    setNextPieceName(getNextPieceName());
    setCanHold(true);
  }, [nextPieceName, getNextPieceName]);

  const rotate = (matrix, dir) => {
    const rotatedTetro = matrix.map((_, index) => matrix.map(col => col[index]));
    if (dir > 0) return rotatedTetro.map(row => row.reverse());
    return rotatedTetro.reverse();
  };

  const playerRotate = (stage, dir) => {
    const clonedPlayer = JSON.parse(JSON.stringify(player));
    clonedPlayer.tetromino = rotate(clonedPlayer.tetromino, dir);

    const pos = clonedPlayer.pos.x;
    let offset = 1;
    while (checkCollision(clonedPlayer, stage, { x: 0, y: 0 })) {
      clonedPlayer.pos.x += offset;
      offset = -(offset + (offset > 0 ? 1 : -1));
      if (offset > clonedPlayer.tetromino[0].length) {
        rotate(clonedPlayer.tetromino, -dir);
        clonedPlayer.pos.x = pos;
        return;
      }
    }
    setPlayer(clonedPlayer);
  };

  const hold = useCallback(() => {
    if (!canHold || gameState !== 'playing') return;
    
    if (heldPiece === null) {
       setHeldPiece(player.pieceName);
       resetPlayer();
    } else {
       const prevHeld = heldPiece;
       setHeldPiece(player.pieceName);
       setPlayer({
         pos: { x: STAGE_WIDTH / 2 - 2, y: 0 },
         tetromino: TETROMINOES[prevHeld].shape,
         pieceName: prevHeld,
         collided: false
       });
    }
    setCanHold(false);
    setDropTime(1000 / level + 200);
  }, [canHold, gameState, heldPiece, player.pieceName, resetPlayer, level]);

  useEffect(() => {
    setRows(0);
    const updateStage = prevStage => {
      const newStage = prevStage.map(row =>
        row.map(cell => (cell[1] === 'clear' || cell[1] === 'ghost' ? [0, 'clear'] : cell))
      );

      // Ghost Piece
      if (player.tetromino !== TETROMINOES[0].shape) {
         let ghostY = player.pos.y;
         while (!checkCollision(player, prevStage, { x: 0, y: (ghostY - player.pos.y) + 1 })) {
            ghostY += 1;
         }

         player.tetromino.forEach((row, y) => {
           row.forEach((value, x) => {
             if (value !== 0) {
               newStage[y + ghostY][x + player.pos.x] = [value, 'ghost'];
             }
           });
         });
      }

      // Real Piece
      player.tetromino.forEach((row, y) => {
        row.forEach((value, x) => {
          if (value !== 0) {
            newStage[y + player.pos.y][x + player.pos.x] = [
              value,
              `${player.collided ? 'merged' : 'clear'}`,
            ];
          }
        });
      });

      if (player.collided) {
        // Fix: Proper Game Over Check! If it locked at the very top row, freeze the board and end game.
        if (player.pos.y <= 1) {
           setGameState('gameover');
           setDropTime(null);
           return newStage; 
        }

        resetPlayer();
        const sweepRows = newStage.reduce((ack, row) => {
          if (row.findIndex(cell => cell[0] === 0) === -1) {
            setRows(prev => prev + 1);
            ack.unshift(new Array(STAGE_WIDTH).fill([0, 'clear']));
            return ack;
          }
          ack.push(row);
          return ack;
        }, []);
        return sweepRows;
      }

      return newStage;
    };

    setStage(prev => updateStage(prev));
  }, [player.collided, player.pos.x, player.pos.y, player.tetromino, resetPlayer]);

  useEffect(() => {
    if (rows > 0) {
      const linePoints = [40, 100, 300, 1200];
      setScore(prev => prev + linePoints[rows - 1] * level);
      
      if (rows >= 4) {
         setLinesClearedAction(true);
         setTimeout(() => setLinesClearedAction(false), 1000);
      }
    }
  }, [rows, level]);

  const drop = useCallback(() => {
    if (score > level * 1000) {
      setLevel(prev => prev + 1);
      setDropTime(1000 / (level + 1) + 200);
    }

    if (!checkCollision(player, stage, { x: 0, y: 1 })) {
      updatePlayerPos({ x: 0, y: 1, collided: false });
    } else {
      updatePlayerPos({ x: 0, y: 0, collided: true });
    }
  }, [player, stage, score, level]);

  const keyUp = ({ keyCode }) => {
    if (gameState === 'playing') {
      if (keyCode === 40) {
        setDropTime(1000 / level + 200);
      }
    }
  };

  const dropPlayer = () => {
    setDropTime(null);
    drop();
  };
  
  const hardDrop = () => {
     let tmpY = 0;
     while (!checkCollision(player, stage, { x: 0, y: tmpY + 1 })) {
        tmpY += 1;
     }
     updatePlayerPos({ x: 0, y: tmpY, collided: true });
  };

  const movePlayer = dir => {
    if (!checkCollision(player, stage, { x: dir, y: 0 })) {
      updatePlayerPos({ x: dir, y: 0, collided: false });
    }
  };

  const move = useCallback(({ keyCode }) => {
    if (keyCode === 80 || keyCode === 27) { 
       togglePause();
       return;
    }

    if (gameState === 'playing') {
      if (keyCode === 37) movePlayer(-1);
      else if (keyCode === 39) movePlayer(1);
      else if (keyCode === 40) dropPlayer();
      else if (keyCode === 38) playerRotate(stage, 1);
      else if (keyCode === 32) hardDrop();
      else if (keyCode === 67 || keyCode === 16) hold(); // C or Shift
    }
  }, [gameState, playerRotate, movePlayer, dropPlayer, hardDrop, hold, togglePause, stage]);

  useEffect(() => {
    if (dropTime !== null && gameState === 'playing') {
      const dropInterval = setInterval(() => {
        drop();
      }, dropTime);
      return () => clearInterval(dropInterval);
    }
  }, [dropTime, drop, gameState]);

  useEffect(() => {
     const handleKeyDown = (e) => {
        if([32, 37, 38, 39, 40].indexOf(e.keyCode) > -1) {
            e.preventDefault();
        }
        move(e);
     };
     const handleKeyUp = (e) => keyUp(e);
     
     document.addEventListener('keydown', handleKeyDown);
     document.addEventListener('keyup', handleKeyUp);
     
     return () => {
         document.removeEventListener('keydown', handleKeyDown);
         document.removeEventListener('keyup', handleKeyUp);
     }
  }, [move, keyUp]);

  const startGame = () => {
    bagRef.current = [];
    const firstPiece = getNextPieceName();
    const secondPiece = getNextPieceName();

    setStage(createStage());
    setDropTime(1000);
    setPlayer({
      pos: { x: STAGE_WIDTH / 2 - 2, y: 0 },
      tetromino: TETROMINOES[firstPiece].shape,
      pieceName: firstPiece,
      collided: false
    });
    setNextPieceName(secondPiece);
    setHeldPiece(null);
    setCanHold(true);
    setScore(0);
    setLevel(1);
    setGameState('playing');
  };

  return (
    <div className="w-full flex flex-col items-center select-none bg-black min-h-[90vh]">
      <div className="w-full flex justify-between items-start max-w-4xl mx-auto mb-4 px-4 pt-4">
        <button 
          onClick={onBack}
          className="bg-white text-black px-4 py-1 font-black italic border-2 border-black transform -skew-x-12 shadow-[4px_4px_0_#e50000] hover:bg-[#e50000] hover:text-white transition-colors"
        >
          ◀ RETREAT
        </button>
      </div>

      <div className="w-full max-w-lg flex flex-col items-center relative z-10 px-4">
        {/* Header Title */}
        <div className="w-full flex justify-center mb-4 md:mb-6">
           <div className="bg-[#e50000] text-white font-black text-xl md:text-4xl px-6 py-2 border-4 border-white transform -rotate-3 shadow-[8px_8px_0_rgba(255,255,255,0.2)]">
              STEAL THE BLOCKS
           </div>
        </div>

        {/* Game Layout */}
        <div className="flex flex-row w-full justify-center gap-2 md:gap-4 relative">
           
           {linesClearedAction && (
              <div className="absolute inset-0 z-50 flex items-center justify-center pointer-events-none">
                 <div className="bg-black text-[#e50000] font-black text-4xl md:text-7xl p-4 transform rotate-12 border-4 border-[#e50000] animate-ping text-center">
                    TAKE YOUR HEART!
                 </div>
              </div>
           )}

           {/* Left Panel: Hold */}
           <div className="flex flex-col gap-4 w-16 md:w-24">
              <div className="transform skew-x-6">
                 <p className="text-gray-400 font-bold text-[10px] md:text-xs tracking-widest bg-black border-x-2 border-t-2 border-white px-2 text-center">HOLD</p>
                 <div className="bg-[#111] border-2 border-white flex justify-center items-center h-16 md:h-20 overflow-hidden shadow-[4px_4px_0_#e50000]">
                    {heldPiece && (
                       <div className="grid gap-px" style={{ gridTemplateRows: `repeat(${TETROMINOES[heldPiece].shape.length}, 8px)`, gridTemplateColumns: `repeat(${TETROMINOES[heldPiece].shape[0].length}, 8px)` }}>
                          {TETROMINOES[heldPiece].shape.map(row => row.map((cell, x) => (
                             <div key={x} style={{ background: cell === 0 ? 'transparent' : TETROMINOES[heldPiece].color }} />
                          )))}
                       </div>
                    )}
                 </div>
              </div>
           </div>
           
           {/* Tetris Board */}
           <div className="relative h-[55vh] md:h-[65vh] max-h-[600px] aspect-[10/20] bg-[#111] p-1 border-2 md:border-4 border-white shadow-[8px_8px_0_#e50000]">
             <div 
               className="w-full h-full bg-[#222] grid" 
               style={{ 
                  gridTemplateRows: `repeat(${STAGE_HEIGHT}, 1fr)`,
                  gridTemplateColumns: `repeat(${STAGE_WIDTH}, 1fr)`,
               }}
             >
               {stage.map(row => row.map((cell, x) => (
                 <div 
                   key={x} 
                   style={{
                     background: cell[1] === 'ghost' ? 'rgba(255,255,255,0.15)' : cell[0] === 0 ? 'rgba(0,0,0,0.8)' : TETROMINOES[cell[0]].color,
                     border: cell[1] === 'ghost' ? `2px dashed ${TETROMINOES[cell[0]].border}` : cell[0] === 0 ? '1px solid rgba(255,255,255,0.05)' : `2px solid ${TETROMINOES[cell[0]].border}`,
                     borderRadius: cell[0] === 0 ? '0' : '2px',
                   }}
                 />
               )))}
             </div>
             
             {gameState === 'start' && (
                <div className="absolute inset-0 z-40 bg-black/80 flex flex-col items-center justify-center border-4 border-white m-1">
                   <p className="text-white font-black text-xl mb-4 text-center px-2">READY?</p>
                   <button 
                     onClick={startGame} 
                     className="bg-[#e50000] text-white font-black text-xl px-6 py-2 transform hover:bg-white hover:text-black transition-colors"
                   >
                     START
                   </button>
                </div>
             )}

             {gameState === 'paused' && (
                <div className="absolute inset-0 z-40 bg-black/80 flex flex-col items-center justify-center border-4 border-white m-1">
                   <p className="text-white font-black text-2xl md:text-3xl mb-6 tracking-widest text-center">PAUSED</p>
                   <button 
                     onClick={togglePause} 
                     className="bg-white text-black font-black text-xl px-8 py-2 transform hover:bg-[#e50000] hover:text-white transition-colors"
                   >
                     RESUME
                   </button>
                </div>
             )}

             {gameState === 'gameover' && (
                <div className="absolute inset-0 z-40 bg-black/80 flex flex-col items-center justify-center border-4 border-[#e50000] m-1">
                   <p className="text-[#e50000] font-black text-3xl md:text-4xl mb-4 transform -rotate-6">BUSTED</p>
                   <button 
                     onClick={startGame} 
                     className="bg-white text-black font-black text-xl px-6 py-2 transform rotate-2 hover:bg-[#e50000] hover:text-white transition-colors"
                   >
                     RETRY
                   </button>
                </div>
             )}
           </div>

           {/* Right Panel: Next & Stats */}
           <div className="flex flex-col gap-4 w-16 md:w-24">
              <div className="transform skew-x-6">
                 <p className="text-gray-400 font-bold text-[10px] md:text-xs tracking-widest bg-black border-x-2 border-t-2 border-white px-2 text-center">NEXT</p>
                 <div className="bg-[#111] border-2 border-white flex justify-center items-center h-16 md:h-20 overflow-hidden shadow-[4px_4px_0_#e50000]">
                    {nextPieceName && (
                       <div className="grid gap-px" style={{ gridTemplateRows: `repeat(${TETROMINOES[nextPieceName].shape.length}, 8px)`, gridTemplateColumns: `repeat(${TETROMINOES[nextPieceName].shape[0].length}, 8px)` }}>
                          {TETROMINOES[nextPieceName].shape.map(row => row.map((cell, x) => (
                             <div key={x} style={{ background: cell === 0 ? 'transparent' : TETROMINOES[nextPieceName].color }} />
                          )))}
                       </div>
                    )}
                 </div>
              </div>

              <div className="bg-black border-2 border-white p-2 transform skew-x-6">
                 <p className="text-gray-400 font-bold text-[10px] md:text-xs tracking-widest">SCORE</p>
                 <p className="text-white font-black text-sm md:text-xl break-all">{score}</p>
              </div>
              <div className="bg-black border-2 border-white p-2 transform skew-x-6">
                 <p className="text-gray-400 font-bold text-[10px] md:text-xs tracking-widest">LVL</p>
                 <p className="text-white font-black text-sm md:text-xl">{level}</p>
              </div>
              
              {(gameState === 'playing' || gameState === 'paused') && (
                 <button 
                   onClick={togglePause} 
                   className="hidden md:block mt-2 bg-gray-800 text-white font-bold py-2 border-2 border-white hover:bg-white hover:text-black transition-colors"
                 >
                    {gameState === 'paused' ? 'RESUME' : 'PAUSE (P)'}
                 </button>
              )}

              {gameState === 'playing' && (
                 <div className="mt-auto hidden md:flex flex-col gap-1 text-white text-[10px] md:text-xs font-bold border-t-2 border-gray-600 pt-2">
                    <p>⬅️ ➡️ Move</p>
                    <p>⬆️ Rotate</p>
                    <p>⬇️ Drop</p>
                    <p>SPACE H-Drop</p>
                    <p>C/SHIFT Hold</p>
                 </div>
              )}
           </div>
        </div>
        
        {/* Mobile Controls */}
        {(gameState === 'playing' || gameState === 'paused') && (
           <div className="md:hidden flex flex-col items-center gap-4 mt-6 w-full max-w-xs">
              <div className="flex justify-between w-full px-2 mb-2">
                 <button onClick={togglePause} className="bg-white/20 text-white px-4 py-2 font-black border-2 border-white rounded shadow-lg active:bg-white active:text-black">
                    {gameState === 'paused' ? 'RESUME' : 'PAUSE'}
                 </button>
                 <button onClick={hold} className="bg-purple-600 text-white px-4 py-2 font-black border-2 border-white rounded shadow-lg active:bg-white active:text-purple-600">
                    HOLD
                 </button>
                 <button onClick={hardDrop} className="bg-[#e50000] text-white px-4 py-2 font-black border-2 border-white rounded shadow-lg active:bg-white active:text-[#e50000]">
                    H-DROP
                 </button>
              </div>

              {gameState === 'playing' && (
                 <div className="flex justify-between w-full">
                    <button 
                       onClick={() => movePlayer(-1)}
                       className="w-14 h-14 rounded-full bg-white/20 border-2 border-white text-white font-black active:bg-white active:text-black flex items-center justify-center shadow-lg"
                    >
                       ◀
                    </button>
                    <div className="flex gap-4">
                       <button 
                          onClick={() => { dropPlayer(); drop(); }}
                          className="w-14 h-14 rounded-full bg-white/20 border-2 border-white text-white font-black active:bg-white active:text-black flex items-center justify-center shadow-lg"
                       >
                          ▼
                       </button>
                       <button 
                          onClick={() => playerRotate(stage, 1)}
                          className="w-14 h-14 rounded-full bg-white/20 border-2 border-white text-white font-black active:bg-white active:text-black flex items-center justify-center shadow-lg"
                       >
                          ↻
                       </button>
                    </div>
                    <button 
                       onClick={() => movePlayer(1)}
                       className="w-14 h-14 rounded-full bg-white/20 border-2 border-white text-white font-black active:bg-white active:text-black flex items-center justify-center shadow-lg"
                    >
                       ▶
                    </button>
                 </div>
              )}
           </div>
        )}

      </div>
    </div>
  );
}

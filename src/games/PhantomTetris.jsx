import React, { useState, useEffect, useCallback } from 'react';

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
  Z: { shape: [['Z', 'Z', 0], [0, 'Z', 'Z'], [0, 0, 0]], color: '#e50000', border: '#660000' }, // Persona Red
};

const randomTetromino = () => {
  const tetrominos = 'IJLOSTZ';
  const randTetromino = tetrominos[Math.floor(Math.random() * tetrominos.length)];
  return TETROMINOES[randTetromino];
};

const createStage = () => Array.from(Array(STAGE_HEIGHT), () => new Array(STAGE_WIDTH).fill([0, 'clear']));

// --- COMPONENT ---
export default function PhantomTetris({ onBack }) {
  const [dropTime, setDropTime] = useState(null);
  const [gameOver, setGameOver] = useState(true);
  
  const [player, setPlayer] = useState({
    pos: { x: 0, y: 0 },
    tetromino: TETROMINOES[0].shape,
    collided: false,
  });

  const [stage, setStage] = useState(createStage());
  
  const [score, setScore] = useState(0);
  const [rows, setRows] = useState(0);
  const [level, setLevel] = useState(1);
  const [linesClearedAction, setLinesClearedAction] = useState(false); // For visual effect

  // --- LOGIC ---
  const checkCollision = (player, stage, { x: moveX, y: moveY }) => {
    for (let y = 0; y < player.tetromino.length; y += 1) {
      for (let x = 0; x < player.tetromino[y].length; x += 1) {
        if (player.tetromino[y][x] !== 0) {
          if (
            !stage[y + player.pos.y + moveY] || 
            !stage[y + player.pos.y + moveY][x + player.pos.x + moveX] || 
            stage[y + player.pos.y + moveY][x + player.pos.x + moveX][1] !== 'clear'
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
      pos: { x: (prev.pos.x += x), y: (prev.pos.y += y) },
      collided,
    }));
  };

  const resetPlayer = useCallback(() => {
    setPlayer({
      pos: { x: STAGE_WIDTH / 2 - 2, y: 0 },
      tetromino: randomTetromino().shape,
      collided: false,
    });
  }, []);

  const rotate = (matrix, dir) => {
    const rotatedTetro = matrix.map((_, index) => matrix.map(col => col[index]));
    if (dir > 0) return rotatedTetro.map(row => row.reverse());
    return rotatedTetro.reverse();
  };

  const playerRotate = (stage, dir) => {
    const clonedPlayer = JSON.parse(JSON.stringify(player));
    clonedPlayer.tetromino = rotate(clonedPlayer.tetromino, dir);

    // Wall kick
    const pos = clonedPlayer.pos.x;
    let offset = 1;
    while (checkCollision(clonedPlayer, stage, { x: 0, y: 0 })) {
      clonedPlayer.pos.x += offset;
      offset = -(offset + (offset > 0 ? 1 : -1));
      if (offset > clonedPlayer.tetromino[0].length) {
        rotate(clonedPlayer.tetromino, -dir); // Revert
        clonedPlayer.pos.x = pos; // Revert
        return;
      }
    }
    setPlayer(clonedPlayer);
  };

  // Stage update hook
  useEffect(() => {
    setRows(0);
    const updateStage = prevStage => {
      // First flush the stage
      const newStage = prevStage.map(row =>
        row.map(cell => (cell[1] === 'clear' ? [0, 'clear'] : cell))
      );

      // Then draw the tetromino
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

      // Then check if we got some score if collided
      if (player.collided) {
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

  // Score hook
  useEffect(() => {
    if (rows > 0) {
      const linePoints = [40, 100, 300, 1200];
      setScore(prev => prev + linePoints[rows - 1] * level);
      
      if (rows >= 4) {
         setLinesClearedAction(true);
         setTimeout(() => setLinesClearedAction(false), 1000);
      }
      
      // Update level every 10 lines (for simplicity, using score threshold here)
      // Actually standard tetris is 10 lines = 1 level
      // We will increment level randomly for demo, or based on score.
    }
  }, [rows, level]);

  const drop = () => {
    // Increase level when player has cleared 10 rows
    if (score > level * 1000) {
      setLevel(prev => prev + 1);
      setDropTime(1000 / (level + 1) + 200);
    }

    if (!checkCollision(player, stage, { x: 0, y: 1 })) {
      updatePlayerPos({ x: 0, y: 1, collided: false });
    } else {
      // Game Over
      if (player.pos.y < 1) {
        setGameOver(true);
        setDropTime(null);
      }
      updatePlayerPos({ x: 0, y: 0, collided: true });
    }
  };

  const keyUp = ({ keyCode }) => {
    if (!gameOver) {
      // Activate gravity again
      if (keyCode === 40) { // Down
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

  const move = ({ keyCode }) => {
    if (!gameOver) {
      if (keyCode === 37) {
        movePlayer(-1);
      } else if (keyCode === 39) {
        movePlayer(1);
      } else if (keyCode === 40) {
        dropPlayer();
      } else if (keyCode === 38) {
        playerRotate(stage, 1);
      } else if (keyCode === 32) { // Space for hard drop
        hardDrop();
      }
    }
  };

  // Game Loop
  useEffect(() => {
    if (dropTime !== null && !gameOver) {
      const dropInterval = setInterval(() => {
        drop();
      }, dropTime);
      return () => {
        clearInterval(dropInterval);
      };
    }
  }, [dropTime, drop, gameOver]);

  // Key event listeners
  useEffect(() => {
     const handleKeyDown = (e) => {
        // Prevent default scrolling for arrows and space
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
    setStage(createStage());
    setDropTime(1000);
    resetPlayer();
    setScore(0);
    setLevel(1);
    setGameOver(false);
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
        <div className="w-full flex justify-center mb-6">
           <div className="bg-[#e50000] text-white font-black text-2xl md:text-4xl px-6 py-2 border-4 border-white transform -rotate-3 shadow-[8px_8px_0_rgba(255,255,255,0.2)]">
              STEAL THE BLOCKS
           </div>
        </div>

        {/* Game Layout */}
        <div className="flex flex-row w-full justify-center gap-2 md:gap-8 relative">
           
           {/* Visual effect for Tetris (4 lines cleared) */}
           {linesClearedAction && (
              <div className="absolute inset-0 z-50 flex items-center justify-center pointer-events-none">
                 <div className="bg-black text-[#e50000] font-black text-5xl md:text-7xl p-4 transform rotate-12 border-4 border-[#e50000] animate-ping">
                    TAKE YOUR HEART!
                 </div>
              </div>
           )}
           
           {/* Tetris Board */}
           <div className="bg-[#111] p-1 border-4 border-white shadow-[10px_10px_0_#e50000]">
             <div 
               className="grid bg-[#222]" 
               style={{ 
                  gridTemplateRows: `repeat(${STAGE_HEIGHT}, calc(25vw / ${STAGE_WIDTH}))`,
                  gridTemplateColumns: `repeat(${STAGE_WIDTH}, calc(25vw / ${STAGE_WIDTH}))`,
                  width: '100%',
                  maxWidth: '300px',
                  maxHeight: '600px'
               }}
             >
               {stage.map(row => row.map((cell, x) => (
                 <div 
                   key={x} 
                   style={{
                     background: cell[0] === 0 ? 'rgba(0,0,0,0.8)' : TETROMINOES[cell[0]].color,
                     border: cell[0] === 0 ? '1px solid rgba(255,255,255,0.05)' : `4px solid ${TETROMINOES[cell[0]].border}`,
                     borderRadius: cell[0] === 0 ? '0' : '2px',
                   }}
                 />
               )))}
             </div>
             
             {/* Game Over Overlay */}
             {gameOver && (
                <div className="absolute inset-0 z-40 bg-black/80 flex flex-col items-center justify-center border-4 border-[#e50000] m-1">
                   <p className="text-[#e50000] font-black text-4xl mb-4 transform -rotate-6">BUSTED</p>
                   <button 
                     onClick={startGame} 
                     className="bg-white text-black font-black text-xl px-6 py-2 transform rotate-2 hover:bg-[#e50000] hover:text-white transition-colors"
                   >
                     RETRY
                   </button>
                </div>
             )}
           </div>

           {/* Stats Panel */}
           <div className="flex flex-col gap-4 w-24 md:w-32">
              <div className="bg-black border-2 border-white p-2 transform skew-x-6">
                 <p className="text-gray-400 font-bold text-[10px] md:text-xs tracking-widest">SCORE</p>
                 <p className="text-white font-black text-lg md:text-xl">{score}</p>
              </div>
              <div className="bg-black border-2 border-white p-2 transform skew-x-6">
                 <p className="text-gray-400 font-bold text-[10px] md:text-xs tracking-widest">LEVEL</p>
                 <p className="text-white font-black text-lg md:text-xl">{level}</p>
              </div>
              
              {!gameOver && (
                 <div className="mt-auto hidden md:flex flex-col gap-2 text-white text-xs font-bold border-t-2 border-gray-600 pt-2">
                    <p>⬅️ ➡️ Move</p>
                    <p>⬆️ Rotate</p>
                    <p>⬇️ Drop</p>
                    <p>SPACE Hard Drop</p>
                 </div>
              )}
           </div>
        </div>
        
        {/* Mobile Controls (Only visible on small screens) */}
        {!gameOver && (
           <div className="md:hidden flex flex-col items-center gap-4 mt-8 w-full max-w-xs">
              <button 
                 onClick={() => playerRotate(stage, 1)}
                 className="w-16 h-16 rounded-full bg-white/20 border-2 border-white text-white font-black active:bg-white active:text-black flex items-center justify-center"
              >
                 ↻
              </button>
              
              <div className="flex justify-between w-full">
                 <button 
                    onClick={() => movePlayer(-1)}
                    className="w-16 h-16 rounded-full bg-white/20 border-2 border-white text-white font-black active:bg-white active:text-black flex items-center justify-center"
                 >
                    ◀
                 </button>
                 <div className="flex gap-2">
                    <button 
                       onClick={() => { dropPlayer(); drop(); }}
                       className="w-16 h-16 rounded-full bg-white/20 border-2 border-white text-white font-black active:bg-white active:text-black flex items-center justify-center"
                    >
                       ▼
                    </button>
                    <button 
                       onClick={hardDrop}
                       className="w-16 h-16 rounded-full bg-[#e50000] border-2 border-white text-white font-black active:bg-white active:text-[#e50000] flex items-center justify-center"
                    >
                       ⏬
                    </button>
                 </div>
                 <button 
                    onClick={() => movePlayer(1)}
                    className="w-16 h-16 rounded-full bg-white/20 border-2 border-white text-white font-black active:bg-white active:text-black flex items-center justify-center"
                 >
                    ▶
                 </button>
              </div>
           </div>
        )}

      </div>
    </div>
  );
}

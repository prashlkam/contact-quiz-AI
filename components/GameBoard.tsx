
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { CellState, Player, QuizData, GamePhase, PlayerInfo } from '../types';
import { GRID_SIZE, PLAYER_INFO } from '../constants';
import { Check, X, Award, BrainCircuit, User, Repeat, Flag } from 'lucide-react';

interface GameBoardProps {
  quizData: QuizData[];
  onRestart: () => void;
  topic: string;
  playerName: string;
}

// Modal Component defined in the same file to avoid circular dependencies and keep it self-contained for this feature.
const Modal: React.FC<{ title: string; children: React.ReactNode; footer?: React.ReactNode; isOpen: boolean; }> = ({ title, children, footer, isOpen }) => {
    if (!isOpen) return null;
    return (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
            <div className="bg-slate-800 rounded-xl shadow-2xl w-full max-w-lg border border-slate-700">
                <div className="p-6 border-b border-slate-700">
                    <h2 className="text-2xl font-bold text-center">{title}</h2>
                </div>
                <div className="p-6">{children}</div>
                {footer && <div className="p-4 bg-slate-900/50 rounded-b-xl">{footer}</div>}
            </div>
        </div>
    );
};


export const GameBoard: React.FC<GameBoardProps> = ({ quizData, onRestart, topic, playerName }) => {
    const [board, setBoard] = useState<CellState[]>([]);
    const [currentPlayer, setCurrentPlayer] = useState<Player>(1);
    const [gamePhase, setGamePhase] = useState<GamePhase>('SELECTING');
    const [activeQuestion, setActiveQuestion] = useState<CellState | null>(null);
    const [userAnswer, setUserAnswer] = useState('');
    const [feedback, setFeedback] = useState<'correct' | 'incorrect' | null>(null);
    const [winner, setWinner] = useState<Player | null>(null);
    const [playerInfos, setPlayerInfos] = useState<Record<number, PlayerInfo>>(() => {
        const initial = JSON.parse(JSON.stringify(PLAYER_INFO));
        if (playerName) {
            initial[1].name = playerName;
        }
        return initial;
    });
    const [lastCorrectAnswerId, setLastCorrectAnswerId] = useState<number | null>(null);

    // AI-specific state
    const [aiMoveQueue, setAiMoveQueue] = useState<CellState[]>([]);
    const [showAiAnswer, setShowAiAnswer] = useState(false);


    useEffect(() => {
        const initialBoard = quizData.map((data, index) => ({
            id: index,
            letter: data.letter,
            question: data.question,
            answer: data.answer,
            owner: null,
        }));
        setBoard(initialBoard);
    }, [quizData]);

    const getNeighbors = useCallback((id: number): number[] => {
        const neighbors: number[] = [];
        const row = Math.floor(id / GRID_SIZE);
        const col = id % GRID_SIZE;

        for (let i = -1; i <= 1; i++) {
            for (let j = -1; j <= 1; j++) {
                if (i === 0 && j === 0) continue;
                const newRow = row + i;
                const newCol = col + j;
                if (newRow >= 0 && newRow < GRID_SIZE && newCol >= 0 && newCol < GRID_SIZE) {
                    neighbors.push(newRow * GRID_SIZE + newCol);
                }
            }
        }
        return neighbors;
    }, []);

    const checkWin = useCallback((player: Player, currentBoard: CellState[]): boolean => {
        const ownedCells = new Set(currentBoard.filter(c => c.owner === player).map(c => c.id));
        if (ownedCells.size < GRID_SIZE) return false;

        const startNodes: number[] = [];
        const isWin = (id: number): boolean => {
            if (player === 1) return id >= GRID_SIZE * (GRID_SIZE - 1); // Top to Bottom
            if (player === 2) return (id + 1) % GRID_SIZE === 0; // Left to Right
            return false;
        };

        for (let i = 0; i < GRID_SIZE; i++) {
            if (player === 1 && ownedCells.has(i)) startNodes.push(i); // Top row
            if (player === 2 && ownedCells.has(i * GRID_SIZE)) startNodes.push(i * GRID_SIZE); // Left column
        }

        for (const startNode of startNodes) {
            const queue = [startNode];
            const visited = new Set([startNode]);
            
            while (queue.length > 0) {
                const currentId = queue.shift()!;
                if (isWin(currentId)) return true;

                const neighbors = getNeighbors(currentId).filter(n => ownedCells.has(n) && !visited.has(n));
                for (const neighbor of neighbors) {
                    visited.add(neighbor);
                    queue.push(neighbor);
                }
            }
        }

        return false;
    }, [getNeighbors]);
    
    const updateBoardAndScores = useCallback((cellId: number, player: Player) => {
        const newBoard = board.map(cell => cell.id === cellId ? { ...cell, owner: player } : cell);
        setBoard(newBoard);
        setPlayerInfos(prev => ({
            ...prev,
            [player]: { ...prev[player], score: prev[player].score + 1 }
        }));
        return newBoard;
    }, [board]);

    const switchTurn = useCallback(() => {
        setCurrentPlayer(prev => (prev === 1 ? 2 : 1));
    }, []);
    
    const handleCellClick = (cell: CellState) => {
        if (cell.owner || winner || currentPlayer !== 1 || (gamePhase !== 'SELECTING' && gamePhase !== 'CONTACTING')) return;
        
        if (gamePhase === 'CONTACTING') {
            const lastOwnedCell = board.find(c => c.owner === 1 && c.id === lastCorrectAnswerId);
            if (!lastOwnedCell) {
                setGamePhase('SELECTING');
                switchTurn();
                return;
            }
            if (!getNeighbors(lastOwnedCell.id).includes(cell.id)) {
                return;
            }
        }
        
        setActiveQuestion(cell);
        setGamePhase('ANSWERING');
    };
    

    const handleSubmitAnswer = () => {
        if (!activeQuestion) return;
        
        const isCorrect = userAnswer.trim().toLowerCase() === activeQuestion.answer.trim().toLowerCase();
        
        if (isCorrect) {
            setFeedback('correct');
            setLastCorrectAnswerId(activeQuestion.id);
            const newBoard = updateBoardAndScores(activeQuestion.id, currentPlayer);
             if (checkWin(currentPlayer, newBoard)) {
                setWinner(currentPlayer);
                setGamePhase('GAME_OVER');
                setActiveQuestion(null);
                return;
            }

            setTimeout(() => {
                setFeedback(null);
                setUserAnswer('');
                setActiveQuestion(null);
                setGamePhase('CONTACTING');
            }, 1500);
        } else {
            setFeedback('incorrect');
            setTimeout(() => {
                setFeedback(null);
                setUserAnswer('');
                setActiveQuestion(null);
                setGamePhase('SELECTING');
                switchTurn();
            }, 1500);
        }
    };
    
    const handlePass = () => {
         if (gamePhase === 'CONTACTING' || gamePhase === 'ANSWERING') {
            setActiveQuestion(null);
            setUserAnswer('');
            setGamePhase('SELECTING');
            switchTurn();
        }
    };

    // --- AI LOGIC STATE MACHINE ---

    // Strategic Helper: Calculate shortest path distance for a player on a given board configuration.
    // Returns the number of unowned cells needed to bridge the gap.
    const calculateShortestPath = useCallback((player: Player, currentBoard: CellState[]): number => {
        const dist = new Map<number, number>();
        const queue: number[] = [];
        const isPlayer1 = player === 1;

        // Initialize start nodes (Top row for P1, Left col for P2)
        for (let i = 0; i < GRID_SIZE; i++) {
            const id = isPlayer1 ? i : i * GRID_SIZE;
            const cell = currentBoard[id];
            
            // Weights: Own=0, Empty=1, Enemy=Infinity (Blocked)
            if (cell.owner === player) {
                dist.set(id, 0);
                queue.push(id);
            } else if (!cell.owner) {
                dist.set(id, 1);
                queue.push(id);
            }
            // If enemy, do not add to queue
        }

        if (queue.length === 0) return 999; // Completely blocked at start

        // Dijkstra-like traversal
        let minTargetDist = 999;
        
        while (queue.length > 0) {
            // Sort by distance (Pseudo-Priority Queue)
            queue.sort((a, b) => (dist.get(a) || 999) - (dist.get(b) || 999));
            const u = queue.shift()!;
            const d = dist.get(u)!;

            // Target check (Bottom row for P1, Right col for P2)
            const isTarget = isPlayer1 
                ? u >= GRID_SIZE * (GRID_SIZE - 1) 
                : (u + 1) % GRID_SIZE === 0;

            if (isTarget) {
                if (d < minTargetDist) minTargetDist = d;
                return d; // Found optimal path for this search
            }

            if (d >= minTargetDist) continue;

            const neighbors = getNeighbors(u);
            for (const v of neighbors) {
                const cell = currentBoard[v];
                let weight = 1; // Default empty
                if (cell.owner === player) weight = 0;
                else if (cell.owner && cell.owner !== player) weight = 999; // Blocked

                if (weight >= 999) continue;

                const newDist = d + weight;
                if (newDist < (dist.get(v) ?? 999)) {
                    dist.set(v, newDist);
                    queue.push(v);
                }
            }
        }

        return minTargetDist;
    }, [getNeighbors]);

    // Strategic Helper: Evaluates a list of candidates and picks the best one.
    const getBestMoveFromCandidates = useCallback((candidates: CellState[]): CellState | null => {
        if (candidates.length === 0) return null;

        const baseAiPath = calculateShortestPath(2, board);
        const basePlayerPath = calculateShortestPath(1, board);

        let bestScore = -Infinity;
        let bestCandidates: CellState[] = [];

        for (const cell of candidates) {
            let score = 0;

            // Simulate AI taking this cell
            const simBoard = board.map(c => c.id === cell.id ? { ...c, owner: 2 as Player } : c);

            const newAiPath = calculateShortestPath(2, simBoard);
            // Simulate blocking player: if AI owns it, it's blocked for Player 1
            const newPlayerPath = calculateShortestPath(1, simBoard);

            // Factor 1: Offense - Shorten AI path
            const offenseGain = baseAiPath - newAiPath;
            score += offenseGain * 15; // Good weight for progress

            // Factor 2: Defense - Lengthen Player path
            const defenseGain = newPlayerPath - basePlayerPath;
            score += defenseGain * 25; // High weight for blocking

            // Factor 3: Adjacency (Clustering)
            const neighbors = getNeighbors(cell.id);
            const ownNeighbors = neighbors.filter(n => board[n].owner === 2).length;
            score += ownNeighbors * 2;

            // Factor 4: Directional Bias (Rightward for AI)
            const col = cell.id % GRID_SIZE;
            score += col * 0.5;

            // Factor 5: Random tie-breaker
            score += Math.random();

            if (score > bestScore) {
                bestScore = score;
                bestCandidates = [cell];
            } else if (Math.abs(score - bestScore) < 0.1) {
                bestCandidates.push(cell);
            }
        }

        return bestCandidates[Math.floor(Math.random() * bestCandidates.length)];
    }, [board, calculateShortestPath, getNeighbors]);


    const getAiMove = useCallback((): CellState | null => {
        const availableCells = board.filter(c => !c.owner);
        if (availableCells.length === 0) return null;

        // 1. Instant Win Check
        for (const cell of availableCells) {
            const potentialBoard = board.map(c => c.id === cell.id ? { ...c, owner: 2 as Player } : c);
            if (checkWin(2, potentialBoard)) return cell;
        }

        // 2. Instant Block Check
        for (const cell of availableCells) {
            const potentialBoard = board.map(c => c.id === cell.id ? { ...c, owner: 1 as Player } : c);
            if (checkWin(1, potentialBoard)) return cell;
        }

        // 3. Strategic Move
        return getBestMoveFromCandidates(availableCells);
    }, [board, checkWin, getBestMoveFromCandidates]);
    
    const getAiContactMove = useCallback((lastMoveId: number, currentBoard: CellState[]): CellState | null => {
        const neighbors = getNeighbors(lastMoveId);
        const validTargets = neighbors.map(id => currentBoard[id]).filter(cell => !cell.owner);

        // Apply the same strategic scoring to contact moves to find the best block/extension
        return getBestMoveFromCandidates(validTargets);
    }, [getNeighbors, getBestMoveFromCandidates]);

    // 1. AI plans its initial move when its turn starts.
    useEffect(() => {
        if (currentPlayer === 2 && gamePhase === 'SELECTING' && !winner) {
            setGamePhase('AI_THINKING');
            setTimeout(() => {
                const initialMove = getAiMove();
                if (initialMove) {
                    setAiMoveQueue([initialMove]);
                    setGamePhase('AI_ANSWERING'); // Go straight to answering
                } else {
                    // No moves possible, end turn
                    setGamePhase('AI_TURN_OVER');
                }
            }, 1500);
        }
    }, [currentPlayer, gamePhase, winner, getAiMove]);

    // 2. AI processes one move from its queue.
    useEffect(() => {
        if (gamePhase === 'AI_ANSWERING' && aiMoveQueue.length > 0) {
            const currentMove = aiMoveQueue[0];
            
            setActiveQuestion(currentMove);
            setShowAiAnswer(false);
            const answerTimer = setTimeout(() => setShowAiAnswer(true), 1500);

            const moveTimer = setTimeout(() => {
                const newBoard = updateBoardAndScores(currentMove.id, 2);
                setLastCorrectAnswerId(currentMove.id);
                setActiveQuestion(null);
                setAiMoveQueue(q => q.slice(1)); // This empties the queue for now

                if (checkWin(2, newBoard)) {
                    setWinner(2);
                    setGamePhase('GAME_OVER');
                } else {
                    setGamePhase('AI_CONTACTING'); // After answering, decide to contact
                }
            }, 3000);

            return () => {
                clearTimeout(answerTimer);
                clearTimeout(moveTimer);
            };
        }
    }, [gamePhase, aiMoveQueue, winner, updateBoardAndScores, checkWin]);

    // 3. AI decides if it should make a contact move.
    useEffect(() => {
        if (gamePhase === 'AI_CONTACTING' && lastCorrectAnswerId !== null) {
            setTimeout(() => {
                const contactMove = getAiContactMove(lastCorrectAnswerId, board);
                if (contactMove) {
                    // Found a move, queue it and go back to answering
                    setAiMoveQueue([contactMove]);
                    setGamePhase('AI_ANSWERING');
                } else {
                    // No contact move found or chosen, end turn
                    setGamePhase('AI_TURN_OVER');
                }
            }, 1000); // Small delay to simulate thinking about contact
        }
    }, [gamePhase, lastCorrectAnswerId, board, getAiContactMove]);


    // 4. End of the AI's turn, switches back to the player.
    useEffect(() => {
        if (gamePhase === 'AI_TURN_OVER') {
            setGamePhase('SELECTING');
            switchTurn();
        }
    }, [gamePhase, switchTurn]);


    const gridCells = useMemo(() => board.map((cell) => {
        const isPlayer1 = cell.owner === 1;
        const isPlayer2 = cell.owner === 2;
        const baseClasses = "aspect-square flex items-center justify-center text-2xl md:text-3xl font-extrabold rounded-lg transition-all duration-300";
        const stateClasses = isPlayer1 
            ? 'bg-cyan-500 text-white scale-105 shadow-lg shadow-cyan-500/30' 
            : isPlayer2 
            ? 'bg-rose-500 text-white scale-105 shadow-lg shadow-rose-500/30' 
            : 'bg-slate-700 hover:bg-slate-600 cursor-pointer';
        
        let contactable = false;
        if(gamePhase === 'CONTACTING' && currentPlayer === 1 && !cell.owner && lastCorrectAnswerId !== null) {
            if(getNeighbors(lastCorrectAnswerId).includes(cell.id)){
                contactable = true;
            }
        }
        const contactClasses = contactable ? 'animate-pulse ring-4 ring-cyan-400 ring-offset-2 ring-offset-slate-900' : '';

        return (
            <div key={cell.id} className={`${baseClasses} ${stateClasses} ${contactClasses}`} onClick={() => handleCellClick(cell)}>
                {cell.letter}
            </div>
        );
    }), [board, gamePhase, currentPlayer, lastCorrectAnswerId, handleCellClick, getNeighbors]);

    const PlayerCard: React.FC<{player: Player}> = ({player}) => {
        const info = playerInfos[player];
        const Icon = player === 1 ? User : BrainCircuit;
        const isCurrent = currentPlayer === player && !winner;
        return (
            <div className={`p-4 rounded-lg border-2 ${isCurrent ? 'border-yellow-400 bg-slate-700' : 'border-slate-600 bg-slate-800'} transition-all`}>
                <div className="flex items-center gap-3">
                    <Icon className={`w-8 h-8 ${player === 1 ? 'text-cyan-400' : 'text-rose-400'}`} />
                    <div>
                        <h3 className="text-xl font-bold">{info.name}</h3>
                        <p className="text-sm text-slate-400">{info.connectionGoal}</p>
                    </div>
                </div>
                <div className="mt-3 text-2xl font-black">{info.score}</div>
            </div>
        )
    };
    
    return (
        <div className="w-full max-w-5xl mx-auto p-4 md:p-6">
            <header className="text-center mb-4">
                <h1 className="text-3xl font-bold">Contact Quiz</h1>
                <p className="text-slate-400">Topic: {topic}</p>
            </header>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
                 <PlayerCard player={1} />
                
                <div className="grid grid-cols-5 gap-2 md:gap-3">
                    {gridCells}
                </div>
                
                <PlayerCard player={2} />
            </div>
            
            <div className="text-center mt-4 min-h-[28px]">
                {gamePhase === 'AI_THINKING' && <p className="text-lg text-yellow-400 animate-pulse">AI is thinking...</p>}
                {gamePhase === 'CONTACTING' && currentPlayer === 1 && <p className="text-lg text-cyan-400">Select an adjacent letter to contact, or pass your turn.</p>}
            </div>

            <Modal title={activeQuestion ? `Question ${activeQuestion.letter}` : "Game Over"} isOpen={!!activeQuestion || !!winner}>
                {winner ? (
                    <div className="text-center">
                        <Award className={`w-24 h-24 mx-auto ${winner === 1 ? 'text-cyan-400' : 'text-rose-400'}`} />
                        <h3 className="text-3xl font-bold mt-4">{playerInfos[winner].name} Wins!</h3>
                        <p className="text-slate-300 mt-2">Congratulations on making the connection!</p>
                        <button onClick={onRestart} className="mt-6 flex items-center justify-center gap-2 w-full px-6 py-3 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-lg shadow-lg">
                            <Repeat className="w-5 h-5"/> Play Again
                        </button>
                    </div>
                ) : activeQuestion && (
                     currentPlayer === 1 ? (
                        <div>
                            <p className="text-slate-300 text-lg text-center mb-4">{activeQuestion.question}</p>
                            <input
                              type="text"
                              value={userAnswer}
                              onChange={(e) => setUserAnswer(e.target.value)}
                              onKeyPress={(e) => e.key === 'Enter' && handleSubmitAnswer()}
                              autoFocus
                              className="w-full p-3 bg-slate-700 text-white rounded-lg border-2 border-slate-600 focus:border-cyan-500 focus:ring-cyan-500 transition mb-4"
                              placeholder="Type your answer here..."
                            />
                            {feedback && (
                                <div className={`mt-4 p-3 rounded-lg text-center font-bold text-lg flex items-center justify-center gap-2 ${feedback === 'correct' ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                                    {feedback === 'correct' ? <Check /> : <X />}
                                    {feedback === 'correct' ? 'Correct!' : 'Incorrect!'}
                                </div>
                            )}
                            <div className="mt-4 flex gap-4">
                                <button onClick={handleSubmitAnswer} disabled={!!feedback} className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-green-600 hover:bg-green-500 text-white font-bold rounded-lg disabled:bg-slate-600 disabled:cursor-not-allowed">
                                   <Check/> Submit
                                </button>
                                <button onClick={handlePass} disabled={!!feedback} className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-yellow-600 hover:bg-yellow-500 text-white font-bold rounded-lg disabled:bg-slate-600 disabled:cursor-not-allowed">
                                    <Flag/> Pass
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div className="text-center">
                            <p className="text-slate-300 text-lg mb-4 min-h-[56px]">{activeQuestion.question}</p>
                            <div className="h-20 flex flex-col items-center justify-center">
                                {showAiAnswer ? (
                                    <div className="animate-fade-in">
                                        <p className="text-sm text-slate-400">Correct Answer:</p>
                                        <p className="text-2xl font-bold text-green-400">{activeQuestion.answer}</p>
                                    </div>
                                ) : (
                                    <p className="text-lg text-yellow-400 animate-pulse">AI is answering...</p>
                                )}
                            </div>
                        </div>
                    )
                )}
            </Modal>
             {gamePhase === 'CONTACTING' && currentPlayer === 1 && (
                <div className="fixed bottom-0 left-0 right-0 p-4 bg-slate-800/90 backdrop-blur-sm flex justify-center z-40">
                    <button onClick={handlePass} className="px-8 py-3 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-lg shadow-lg">
                        End Turn & Pass to AI
                    </button>
                </div>
            )}
        </div>
    );
};


export type Player = 1 | 2;

export interface CellState {
  id: number;
  letter: string;
  question: string;
  answer: string;
  owner: Player | null;
}

export interface QuizData {
  letter: string;
  question: string;
  answer: string;
}

export type GameState = 'AUTH' | 'SETUP' | 'LOADING' | 'PLAYING' | 'ERROR';

export type GamePhase = 'SELECTING' | 'ANSWERING' | 'CONTACTING' | 'AI_THINKING' | 'AI_ANSWERING' | 'AI_CONTACTING' | 'AI_TURN_OVER' | 'GAME_OVER';

export interface PlayerInfo {
    name: string;
    color: string;
    score: number;
    connectionGoal: string;
}

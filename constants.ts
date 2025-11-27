
import { PlayerInfo } from './types';

export const GRID_SIZE = 5;

export const topics: string[] = [
  "Ancient Egypt",
  "World War II",
  "The Renaissance",
  "Space Exploration",
  "Marine Biology",
  "Physics Nobelists",
  "1990s Pop Culture",
  "Classic Literature",
  "World Capitals",
  "Olympic History",
];

export const PLAYER_INFO: Record<number, PlayerInfo> = {
    1: { name: "You", color: "bg-cyan-500", score: 0, connectionGoal: "Top to Bottom" },
    2: { name: "AI", color: "bg-rose-500", score: 0, connectionGoal: "Left to Right" },
};

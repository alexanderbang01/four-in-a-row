export const ROWS = 6;
export const COLS = 7;

/** 0 = empty, 1 = human player, 2 = bot. */
export type CellValue = 0 | 1 | 2;

export type Player = 1 | 2;

/** board[row][col]; row 0 is the top of the board. */
export type Board = CellValue[][];

export type Difficulty = "easy" | "medium" | "hard";

export interface Coord {
  row: number;
  col: number;
}

export interface Scores {
  player: number;
  bot: number;
  draws: number;
}

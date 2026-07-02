import type { Board, CellValue, Coord } from "./types";
import { COLS, ROWS } from "./types";

/** Horizontal, vertical, and the two diagonals. */
const DIRECTIONS: ReadonlyArray<readonly [number, number]> = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1],
];

export function createBoard(): Board {
  return Array.from({ length: ROWS }, () => new Array<CellValue>(COLS).fill(0));
}

export function cloneBoard(board: Board): Board {
  return board.map((row) => [...row]);
}

/** Row a disc dropped in `col` would land on, or -1 if the column is full. */
export function getDropRow(board: Board, col: number): number {
  for (let r = ROWS - 1; r >= 0; r--) {
    if (board[r][col] === 0) return r;
  }
  return -1;
}

export function getValidColumns(board: Board): number[] {
  const cols: number[] = [];
  for (let c = 0; c < COLS; c++) {
    if (board[0][c] === 0) cols.push(c);
  }
  return cols;
}

export function isBoardFull(board: Board): boolean {
  return board[0].every((v) => v !== 0);
}

function countRun(
  board: Board,
  row: number,
  col: number,
  dr: number,
  dc: number,
  player: CellValue,
): number {
  let n = 0;
  let r = row + dr;
  let c = col + dc;
  while (r >= 0 && r < ROWS && c >= 0 && c < COLS && board[r][c] === player) {
    n++;
    r += dr;
    c += dc;
  }
  return n;
}

/**
 * Whether the disc at (row, col) completes four in a row. Only looks at lines
 * through that cell, so it is cheap enough to call after every move —
 * including inside the bot's search.
 */
export function isWinAt(board: Board, row: number, col: number): boolean {
  const player = board[row][col];
  if (player === 0) return false;
  for (const [dr, dc] of DIRECTIONS) {
    const count =
      1 +
      countRun(board, row, col, dr, dc, player) +
      countRun(board, row, col, -dr, -dc, player);
    if (count >= 4) return true;
  }
  return false;
}

/**
 * The full run of cells (4 or more) through (row, col) if that disc wins the
 * game, otherwise null. Used by the UI to highlight the winning line.
 */
export function getWinningLine(board: Board, row: number, col: number): Coord[] | null {
  const player = board[row][col];
  if (player === 0) return null;
  for (const [dr, dc] of DIRECTIONS) {
    const line: Coord[] = [{ row, col }];
    for (const sign of [1, -1] as const) {
      let r = row + dr * sign;
      let c = col + dc * sign;
      while (r >= 0 && r < ROWS && c >= 0 && c < COLS && board[r][c] === player) {
        line.push({ row: r, col: c });
        r += dr * sign;
        c += dc * sign;
      }
    }
    if (line.length >= 4) return line;
  }
  return null;
}

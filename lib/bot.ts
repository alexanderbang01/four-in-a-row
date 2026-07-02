/**
 * The computer opponent. Pure functions only — no React, no DOM — so the
 * whole thing can be unit-tested or moved into a Web Worker without changes.
 *
 * The human is always player 1, the bot always player 2.
 */
import { cloneBoard, getDropRow, getValidColumns, isWinAt } from "./gameLogic";
import type { Board, CellValue, Difficulty, Player } from "./types";
import { COLS, ROWS } from "./types";

const HUMAN: Player = 1;
const BOT: Player = 2;

/** Large enough to dominate any positional score. */
const WIN_SCORE = 1_000_000;

/** Center-out ordering makes alpha-beta cut far more of the tree. */
const COLUMN_ORDER = [3, 2, 4, 1, 5, 0, 6];

/** Positional pull toward the middle of the board. */
const COLUMN_WEIGHTS = [0, 1, 2, 4, 2, 1, 0];

/**
 * Pick the bot's next column. `board` is not mutated. `rng` is injectable so
 * tests can make the randomized behavior deterministic.
 */
export function getBotMove(
  board: Board,
  difficulty: Difficulty,
  rng: () => number = Math.random,
): number {
  const b = cloneBoard(board);
  const valid = getValidColumns(b);
  if (valid.length === 0) {
    throw new Error("getBotMove called on a full board");
  }

  switch (difficulty) {
    case "easy":
      return easyMove(b, valid, rng);
    case "medium":
      return searchMove(b, 4, false, rng);
    case "hard":
      return searchMove(b, hardDepth(b), true, rng);
  }
}

/**
 * Easy: random moves. Blocks an immediate human win only half the time and
 * never looks for its own wins — it only finds them by accident.
 */
function easyMove(board: Board, valid: number[], rng: () => number): number {
  const humanWins = findImmediateWins(board, HUMAN);
  if (humanWins.length > 0 && rng() < 0.5) {
    return pick(humanWins, rng);
  }
  return pick(valid, rng);
}

/**
 * Hard searches 8 plies and deepens as the board fills up: fewer open
 * columns make the tree cheap, and once 14 or fewer cells remain it simply
 * solves the game to the end.
 */
function hardDepth(board: Board): number {
  let empty = 0;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      if (board[r][c] === 0) empty++;
    }
  }
  if (empty <= 14) return empty;
  if (empty <= 24) return 10;
  return 8;
}

/**
 * Medium and Hard: forced moves first (take a win, block a loss), then
 * minimax over everything else. `thorough` switches between the simple and
 * the full evaluation function.
 */
function searchMove(
  board: Board,
  depth: number,
  thorough: boolean,
  rng: () => number,
): number {
  const ownWins = findImmediateWins(board, BOT);
  if (ownWins.length > 0) return pick(ownWins, rng);

  const mustBlock = findImmediateWins(board, HUMAN);
  if (mustBlock.length > 0) return pick(mustBlock, rng);

  let bestScore = -Infinity;
  let bestCols: number[] = [];
  for (const col of COLUMN_ORDER) {
    const row = getDropRow(board, col);
    if (row < 0) continue;
    board[row][col] = BOT;
    // Keep alpha one point below the current best: moves that tie the best
    // score still come back exact, so the tie-break below stays sound.
    const alpha = bestScore === -Infinity ? -Infinity : bestScore - 1;
    const score = minimax(board, depth - 1, alpha, Infinity, false, thorough);
    board[row][col] = 0;
    if (score > bestScore) {
      bestScore = score;
      bestCols = [col];
    } else if (score === bestScore) {
      bestCols.push(col);
    }
  }
  // Random among equally good moves so the bot doesn't play identical games.
  return pick(bestCols, rng);
}

function minimax(
  b: Board,
  depth: number,
  alpha: number,
  beta: number,
  maximizing: boolean,
  thorough: boolean,
): number {
  if (depth === 0) return evaluate(b, thorough);

  let anyMove = false;
  if (maximizing) {
    let value = -Infinity;
    for (const col of COLUMN_ORDER) {
      const row = getDropRow(b, col);
      if (row < 0) continue;
      anyMove = true;
      b[row][col] = BOT;
      // Wins score higher the fewer plies they take; losses are mirrored.
      const v = isWinAt(b, row, col)
        ? WIN_SCORE + depth
        : minimax(b, depth - 1, alpha, beta, false, thorough);
      b[row][col] = 0;
      if (v > value) value = v;
      if (value > alpha) alpha = value;
      if (alpha >= beta) break;
    }
    return anyMove ? value : 0;
  }

  let value = Infinity;
  for (const col of COLUMN_ORDER) {
    const row = getDropRow(b, col);
    if (row < 0) continue;
    anyMove = true;
    b[row][col] = HUMAN;
    const v = isWinAt(b, row, col)
      ? -(WIN_SCORE + depth)
      : minimax(b, depth - 1, alpha, beta, true, thorough);
    b[row][col] = 0;
    if (v < value) value = v;
    if (value < beta) beta = value;
    if (alpha >= beta) break;
  }
  // No legal moves means the board is full: a draw.
  return anyMove ? value : 0;
}

/**
 * Static evaluation from the bot's point of view. The simple variant
 * (Medium) weighs the center and counts partial lines. The thorough variant
 * (Hard) scores harder and adds immediate-threat counting, so a fork — two
 * winning cells at once, impossible to block — is recognized as nearly won.
 */
function evaluate(board: Board, thorough: boolean): number {
  let score = 0;

  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const v = board[r][c];
      if (v === BOT) score += COLUMN_WEIGHTS[c];
      else if (v === HUMAN) score -= COLUMN_WEIGHTS[c];
    }
  }

  // Every possible 4-in-a-row window on the board (69 total).
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c <= COLS - 4; c++) {
      score += windowScore(board[r][c], board[r][c + 1], board[r][c + 2], board[r][c + 3], thorough);
    }
  }
  for (let c = 0; c < COLS; c++) {
    for (let r = 0; r <= ROWS - 4; r++) {
      score += windowScore(board[r][c], board[r + 1][c], board[r + 2][c], board[r + 3][c], thorough);
    }
  }
  for (let r = 0; r <= ROWS - 4; r++) {
    for (let c = 0; c <= COLS - 4; c++) {
      score += windowScore(board[r][c], board[r + 1][c + 1], board[r + 2][c + 2], board[r + 3][c + 3], thorough);
    }
  }
  for (let r = 3; r < ROWS; r++) {
    for (let c = 0; c <= COLS - 4; c++) {
      score += windowScore(board[r][c], board[r - 1][c + 1], board[r - 2][c + 2], board[r - 3][c + 3], thorough);
    }
  }

  if (thorough) {
    const botThreats = findImmediateWins(board, BOT).length;
    const humanThreats = findImmediateWins(board, HUMAN).length;
    score += botThreats >= 2 ? 900 : botThreats * 120;
    score -= humanThreats >= 2 ? 1000 : humanThreats * 140;
  }

  return score;
}

/** Score one window of four cells. Windows with both colors are dead. */
function windowScore(
  a: CellValue,
  b: CellValue,
  c: CellValue,
  d: CellValue,
  thorough: boolean,
): number {
  let bot = 0;
  let human = 0;
  if (a === BOT) bot++;
  else if (a === HUMAN) human++;
  if (b === BOT) bot++;
  else if (b === HUMAN) human++;
  if (c === BOT) bot++;
  else if (c === HUMAN) human++;
  if (d === BOT) bot++;
  else if (d === HUMAN) human++;

  if (bot > 0 && human > 0) return 0;
  if (bot === 3) return thorough ? 40 : 30;
  if (human === 3) return thorough ? -45 : -30;
  if (bot === 2) return thorough ? 8 : 6;
  if (human === 2) return thorough ? -9 : -6;
  return 0;
}

/**
 * Columns where dropping a disc wins for `player` right now. Temporarily
 * mutates and restores the board, which is why getBotMove works on a clone.
 */
function findImmediateWins(board: Board, player: Player): number[] {
  const cols: number[] = [];
  for (let c = 0; c < COLS; c++) {
    const r = getDropRow(board, c);
    if (r < 0) continue;
    board[r][c] = player;
    if (isWinAt(board, r, c)) cols.push(c);
    board[r][c] = 0;
  }
  return cols;
}

function pick<T>(arr: T[], rng: () => number): T {
  return arr[Math.floor(rng() * arr.length)];
}

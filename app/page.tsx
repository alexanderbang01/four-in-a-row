"use client";

import { useEffect, useReducer, useState } from "react";
import Board from "@/components/Board";
import DifficultySelector from "@/components/DifficultySelector";
import GameStatus from "@/components/GameStatus";
import ScoreBoard from "@/components/ScoreBoard";
import Toggle from "@/components/Toggle";
import { initAudio, isMuted, setMuted } from "@/lib/audio";
import { getBotMove } from "@/lib/bot";
import { cloneBoard, createBoard, getDropRow, getWinningLine, isBoardFull } from "@/lib/gameLogic";
import { playSound } from "@/lib/sounds";
import type { Board as BoardType, Coord, Difficulty, Player, Scores } from "@/lib/types";
import { COLS } from "@/lib/types";

/** Delay before the bot moves: lets the drop animation finish and reads as "thinking". */
const BOT_DELAY_MS = 600;

type Status = "setup" | "playing" | "over";

/** The position before a move was played, so undo can restore it. */
interface Snapshot {
  board: BoardType;
  /** Whose turn it was at that point. */
  current: Player;
}

interface GameState {
  board: BoardType;
  current: Player;
  status: Status;
  /** Only meaningful when status is "over"; null means a draw. */
  winner: Player | null;
  winningCells: Coord[];
  lastMove: { row: number; col: number; player: Player } | null;
  /** One snapshot per move this round, oldest first. */
  history: Snapshot[];
  difficulty: Difficulty;
  botStarts: boolean;
  scores: Scores;
  /** Consecutive rounds won by the player; a loss or draw resets it. */
  streak: number;
}

type Action =
  | { type: "start" }
  | { type: "move"; col: number; player: Player }
  | { type: "undo" }
  | { type: "setDifficulty"; difficulty: Difficulty }
  | { type: "toggleBotStarts" }
  | { type: "resetScores" };

const initialState: GameState = {
  board: createBoard(),
  current: 1,
  status: "setup",
  winner: null,
  winningCells: [],
  lastMove: null,
  history: [],
  difficulty: "medium",
  botStarts: false,
  scores: { player: 0, bot: 0, draws: 0 },
  streak: 0,
};

/** A fresh round: empty board, scores and settings carried over. */
function freshRound(state: GameState): GameState {
  return {
    ...state,
    board: createBoard(),
    current: state.botStarts ? 2 : 1,
    status: "playing",
    winner: null,
    winningCells: [],
    lastMove: null,
    history: [],
  };
}

function reducer(state: GameState, action: Action): GameState {
  switch (action.type) {
    case "start":
      return freshRound(state);

    case "setDifficulty": {
      const next = { ...state, difficulty: action.difficulty };
      // Switching strength mid-round restarts the round; the score stands.
      return state.status === "playing" ? freshRound(next) : next;
    }

    case "toggleBotStarts":
      return { ...state, botStarts: !state.botStarts };

    case "resetScores":
      return { ...state, scores: { player: 0, bot: 0, draws: 0 }, streak: 0 };

    case "undo": {
      if (state.status !== "playing") return state;
      // Rewind to the last position where it was the human's turn — one
      // snapshot back on the bot's turn, two on the human's (their move
      // plus the bot's reply). lastMove is cleared so nothing re-animates.
      for (let i = state.history.length - 1; i >= 0; i--) {
        if (state.history[i].current === 1) {
          return {
            ...state,
            board: state.history[i].board,
            current: 1,
            lastMove: null,
            history: state.history.slice(0, i),
          };
        }
      }
      return state;
    }

    case "move": {
      if (state.status !== "playing" || action.player !== state.current) return state;
      const row = getDropRow(state.board, action.col);
      if (row < 0) return state;

      const board = cloneBoard(state.board);
      board[row][action.col] = state.current;
      const lastMove = { row, col: action.col, player: state.current };
      const history = [...state.history, { board: state.board, current: state.current }];

      const line = getWinningLine(board, row, action.col);
      if (line) {
        const scores = { ...state.scores };
        if (state.current === 1) scores.player += 1;
        else scores.bot += 1;
        return {
          ...state,
          board,
          lastMove,
          history,
          status: "over",
          winner: state.current,
          winningCells: line,
          scores,
          streak: state.current === 1 ? state.streak + 1 : 0,
        };
      }

      if (isBoardFull(board)) {
        return {
          ...state,
          board,
          lastMove,
          history,
          status: "over",
          winner: null,
          winningCells: [],
          scores: { ...state.scores, draws: state.scores.draws + 1 },
          streak: 0,
        };
      }

      return { ...state, board, lastMove, history, current: state.current === 1 ? 2 : 1 };
    }
  }
}

export default function Home() {
  const [state, dispatch] = useReducer(reducer, initialState);
  const [soundOn, setSoundOn] = useState(true);

  const isBotTurn = state.status === "playing" && state.current === 2;
  const canUndo = state.history.some((snap) => snap.current === 1);
  const movesPlayed = state.board.reduce(
    (n, row) => n + row.filter((cell) => cell !== 0).length,
    0,
  );

  // The bot moves on a short timer. The search runs on the main thread —
  // fast enough in practice; lib/bot.ts is pure and worker-ready if needed.
  useEffect(() => {
    if (!isBotTurn) return;
    const { board, difficulty } = state;
    const timer = setTimeout(() => {
      const col = getBotMove(board, difficulty);
      dispatch({ type: "move", col, player: 2 });
    }, BOT_DELAY_MS);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isBotTurn, state.board, state.difficulty]);

  useEffect(() => {
    initAudio();
    setSoundOn(!isMuted());
  }, []);

  // Keys 1–7 drop a disc in that column; the reducer ignores presses when
  // it isn't the human's turn.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const col = Number.parseInt(event.key, 10) - 1;
      if (col >= 0 && col < COLS) dispatch({ type: "move", col, player: 1 });
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (state.lastMove) playSound("drop");
  }, [state.lastMove]);

  useEffect(() => {
    if (state.status !== "over") return;
    playSound(state.winner === 1 ? "win" : state.winner === 2 ? "lose" : "draw");
  }, [state.status, state.winner]);

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    setMuted(!next);
  };

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-2xl flex-col items-center gap-7 px-4 py-10 sm:py-14">
      <header className="text-center">
        <p className="text-[11px] uppercase tracking-[0.25em] text-muted">
          You vs. the machine
        </p>
        <h1 className="mt-2 font-serif text-4xl font-medium sm:text-5xl">
          Connect Four
        </h1>
      </header>

      <ScoreBoard
        scores={state.scores}
        streak={state.streak}
        onReset={() => dispatch({ type: "resetScores" })}
      />

      <Board
        board={state.board}
        interactive={state.status === "playing" && state.current === 1}
        gameOver={state.status === "over"}
        winningCells={state.winningCells}
        lastMove={state.lastMove}
        onDrop={(col) => dispatch({ type: "move", col, player: 1 })}
      />

      {/* Kept in the layout (invisible) outside of play so nothing jumps. */}
      <div
        className={`-mt-4 flex w-full max-w-[540px] items-center justify-between text-xs text-muted ${
          state.status === "playing" ? "" : "invisible"
        }`}
      >
        <span className="tabular-nums">Moves: {movesPlayed}</span>
        <button
          type="button"
          onClick={() => dispatch({ type: "undo" })}
          disabled={!canUndo}
          className="underline-offset-4 transition-colors enabled:hover:text-cream enabled:hover:underline disabled:opacity-40"
        >
          Undo move
        </button>
      </div>

      <GameStatus
        status={state.status}
        current={state.current}
        winner={state.winner}
        onStart={() => dispatch({ type: "start" })}
      />

      <section className="flex w-full max-w-[540px] flex-col gap-5 border-t border-line pt-6">
        <DifficultySelector
          value={state.difficulty}
          onChange={(difficulty) => dispatch({ type: "setDifficulty", difficulty })}
        />

        <Toggle
          label="Bot moves first"
          checked={state.botStarts}
          onChange={() => dispatch({ type: "toggleBotStarts" })}
        />

        <Toggle label="Sound effects" checked={soundOn} onChange={toggleSound} />

        <p className="text-xs leading-relaxed text-muted">
          Changing difficulty restarts the round. &ldquo;Bot moves first&rdquo; takes
          effect from the next round. The score keeps counting.
        </p>
      </section>

      <section className="w-full max-w-[540px] border-t border-line pt-5">
        <details className="group">
          <summary className="flex cursor-pointer list-none items-center justify-between text-[11px] uppercase tracking-[0.2em] text-muted transition-colors hover:text-cream [&::-webkit-details-marker]:hidden">
            How to play
            <span aria-hidden>
              <span className="group-open:hidden">+</span>
              <span className="hidden group-open:inline">&minus;</span>
            </span>
          </summary>
          <ul className="mt-3 flex list-disc flex-col gap-1.5 pl-4 text-xs leading-relaxed text-muted marker:text-line">
            <li>You play the terracotta discs; the bot plays the green ones.</li>
            <li>Click or tap a column to drop a disc — or press keys 1&ndash;7.</li>
            <li>
              Connect four of your discs in a row — across, down, or diagonally —
              before the bot does.
            </li>
            <li>
              &ldquo;Undo move&rdquo; takes back your last disc, along with the
              bot&rsquo;s reply.
            </li>
          </ul>
        </details>
      </section>
    </main>
  );
}

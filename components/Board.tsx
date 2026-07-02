"use client";

import { useState, type CSSProperties } from "react";
import Cell from "./Cell";
import { getDropRow } from "@/lib/gameLogic";
import type { Board as BoardType, Coord, Player } from "@/lib/types";
import { COLS, ROWS } from "@/lib/types";

interface BoardProps {
  board: BoardType;
  /** True while it is the human's turn in a running game. */
  interactive: boolean;
  gameOver: boolean;
  winningCells: Coord[];
  lastMove: { row: number; col: number; player: Player } | null;
  onDrop: (col: number) => void;
}

export default function Board({
  board,
  interactive,
  gameOver,
  winningCells,
  lastMove,
  onDrop,
}: BoardProps) {
  const [hoverCol, setHoverCol] = useState<number | null>(null);

  const isWinningCell = (row: number, col: number) =>
    winningCells.some((cell) => cell.row === row && cell.col === col);

  return (
    <div
      className="w-full max-w-[540px] rounded-md border border-line bg-panel p-2.5 sm:p-3"
      style={{ "--gap": "clamp(5px, 1.4vw, 8px)" } as CSSProperties}
    >
      <div className="flex" style={{ gap: "var(--gap)" }}>
        {Array.from({ length: COLS }, (_, col) => {
          const dropRow = getDropRow(board, col);
          const canPlay = interactive && dropRow >= 0;
          const ghostRow = canPlay && hoverCol === col ? dropRow : -1;
          return (
            <button
              key={col}
              type="button"
              aria-label={`Drop your disc in column ${col + 1}`}
              tabIndex={canPlay ? 0 : -1}
              className={`flex flex-1 flex-col rounded-sm ${canPlay ? "cursor-pointer" : "cursor-default"}`}
              style={{ gap: "var(--gap)" }}
              onClick={() => {
                if (canPlay) {
                  setHoverCol(null);
                  onDrop(col);
                }
              }}
              onMouseEnter={() => setHoverCol(col)}
              onMouseLeave={() => setHoverCol(null)}
              onFocus={() => setHoverCol(col)}
              onBlur={() => setHoverCol((h) => (h === col ? null : h))}
            >
              {Array.from({ length: ROWS }, (_, row) => (
                <Cell
                  key={row}
                  value={board[row][col]}
                  ghost={row === ghostRow}
                  winning={isWinningCell(row, col)}
                  dimmed={
                    gameOver &&
                    winningCells.length > 0 &&
                    board[row][col] !== 0 &&
                    !isWinningCell(row, col)
                  }
                  dropAnimation={
                    lastMove && lastMove.row === row && lastMove.col === col
                      ? { row }
                      : null
                  }
                />
              ))}
            </button>
          );
        })}
      </div>
    </div>
  );
}

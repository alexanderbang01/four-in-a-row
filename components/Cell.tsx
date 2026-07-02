import type { CSSProperties } from "react";
import type { CellValue } from "@/lib/types";

interface CellProps {
  value: CellValue;
  /** Landing preview while the player hovers this column. */
  ghost: boolean;
  /** Part of the winning line — pulses when the game ends. */
  winning: boolean;
  /** Game over and not part of the winning line. */
  dimmed: boolean;
  /** Set only on the most recent move; row drives distance and duration. */
  dropAnimation: { row: number } | null;
}

export default function Cell({ value, ghost, winning, dimmed, dropAnimation }: CellProps) {
  let animClass = "";
  let style: CSSProperties | undefined;

  if (dropAnimation) {
    const fallMs = 240 + dropAnimation.row * 45;
    animClass = winning ? "piece-drop-win" : "piece-drop";
    style = {
      // One cell of fall per row, plus the gap between cells.
      "--fall-from": `calc((100% + var(--gap, 8px)) * ${-(dropAnimation.row + 1)})`,
      // Two durations when the win pulse is stacked on top of the drop.
      animationDuration: winning ? `${fallMs}ms, 1600ms` : `${fallMs}ms`,
    } as CSSProperties;
  } else if (winning) {
    animClass = "piece-win";
  }

  return (
    <div className="relative aspect-square w-full">
      <div className="absolute inset-0 rounded-full bg-hole shadow-[inset_0_2px_5px_rgba(0,0,0,0.55)] ring-1 ring-white/[0.045]" />
      {ghost && (
        <div
          className="absolute inset-0 rounded-full bg-clay/[0.13] ring-2 ring-inset ring-clay/45"
          aria-hidden
        />
      )}
      {value !== 0 && (
        <div
          className={[
            "absolute inset-0 rounded-full transition-opacity duration-500",
            value === 1 ? "bg-clay" : "bg-sea",
            "shadow-[inset_0_2px_5px_rgba(255,255,255,0.14),inset_0_-4px_7px_rgba(0,0,0,0.3)]",
            winning ? "ring-2 ring-cream/80" : "",
            dimmed ? "opacity-35" : "",
            animClass,
          ]
            .filter(Boolean)
            .join(" ")}
          style={style}
        />
      )}
    </div>
  );
}

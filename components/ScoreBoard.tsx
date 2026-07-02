import { Fragment } from "react";
import type { Scores } from "@/lib/types";

interface ScoreBoardProps {
  scores: Scores;
  /** Consecutive rounds won by the player; shown once it reaches two. */
  streak: number;
  onReset: () => void;
}

export default function ScoreBoard({ scores, streak, onReset }: ScoreBoardProps) {
  const entries = [
    { label: "You", value: scores.player, dot: "bg-clay" },
    { label: "Draws", value: scores.draws, dot: null },
    { label: "Bot", value: scores.bot, dot: "bg-sea" },
  ];

  const hasScores = scores.player + scores.bot + scores.draws > 0;

  return (
    <div className="flex flex-col items-center gap-2.5">
      <div className="flex items-stretch">
        {entries.map((entry, i) => (
          <Fragment key={entry.label}>
            {i > 0 && <div className="w-px bg-line" aria-hidden />}
            <div className="flex w-24 flex-col items-center gap-1.5 sm:w-28">
              <span className="font-serif text-3xl leading-none tabular-nums">
                {entry.value}
              </span>
              <span className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.22em] text-muted">
                {entry.dot && (
                  <span className={`h-1.5 w-1.5 rounded-full ${entry.dot}`} aria-hidden />
                )}
                {entry.label}
              </span>
            </div>
          </Fragment>
        ))}
      </div>

      {hasScores && (
        <div className="flex items-center gap-4 text-[10px] uppercase tracking-[0.22em]">
          {streak >= 2 && <span className="text-clay">{streak}-win streak</span>}
          <button
            type="button"
            onClick={onReset}
            className="text-muted underline-offset-4 transition-colors hover:text-cream hover:underline"
          >
            Reset score
          </button>
        </div>
      )}
    </div>
  );
}

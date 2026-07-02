import type { Player } from "@/lib/types";

interface GameStatusProps {
  status: "setup" | "playing" | "over";
  current: Player;
  /** Set when status is "over"; null means the round was a draw. */
  winner: Player | null;
  onStart: () => void;
}

const buttonClass =
  "rounded-sm border border-cream/70 px-5 py-2 text-sm font-medium text-cream transition-colors hover:bg-cream hover:text-ink";

export default function GameStatus({ status, current, winner, onStart }: GameStatusProps) {
  return (
    <div
      className="flex min-h-24 w-full flex-col items-center justify-start gap-4"
      aria-live="polite"
    >
      {status === "setup" && (
        <>
          <p className="text-sm text-muted">First to connect four in a row wins.</p>
          <button type="button" className={buttonClass} onClick={onStart}>
            Start game
          </button>
        </>
      )}

      {status === "playing" &&
        (current === 1 ? (
          <p className="flex items-center gap-2.5 text-sm">
            <span className="h-2.5 w-2.5 rounded-full bg-clay" aria-hidden />
            Your turn — pick a column
          </p>
        ) : (
          <p className="flex items-center gap-2.5 text-sm text-muted">
            <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-sea" aria-hidden />
            The bot is thinking…
          </p>
        ))}

      {status === "over" && (
        <>
          <p className="font-serif text-2xl">
            {winner === 1
              ? "You win this round."
              : winner === 2
                ? "The machine takes this one."
                : "A draw. Dead even."}
          </p>
          <button type="button" className={buttonClass} onClick={onStart}>
            Play again
          </button>
        </>
      )}
    </div>
  );
}

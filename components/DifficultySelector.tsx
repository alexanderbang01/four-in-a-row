"use client";

import type { Difficulty } from "@/lib/types";

const OPTIONS: { value: Difficulty; label: string; blurb: string }[] = [
  {
    value: "easy",
    label: "Easy",
    blurb: "Plays on instinct and overlooks threats. A warm-up.",
  },
  {
    value: "medium",
    label: "Medium",
    blurb: "Sound fundamentals. Careless moves get punished.",
  },
  {
    value: "hard",
    label: "Hard",
    blurb: "Searches deep and sets traps. Bring your best game.",
  },
];

interface DifficultySelectorProps {
  value: Difficulty;
  onChange: (difficulty: Difficulty) => void;
}

export default function DifficultySelector({ value, onChange }: DifficultySelectorProps) {
  const active = OPTIONS.find((o) => o.value === value)!;

  return (
    <div className="w-full">
      <span className="text-[11px] uppercase tracking-[0.2em] text-muted">
        Difficulty
      </span>
      <div className="mt-2 flex" role="radiogroup" aria-label="Bot difficulty">
        {OPTIONS.map((option, i) => (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={value === option.value}
            onClick={() => onChange(option.value)}
            className={[
              "flex-1 rounded-sm border border-line py-2 text-sm transition-colors",
              i > 0 ? "-ml-px" : "",
              value === option.value
                ? "relative z-10 border-cream/60 bg-cream font-medium text-ink"
                : "text-muted hover:text-cream",
            ]
              .filter(Boolean)
              .join(" ")}
          >
            {option.label}
          </button>
        ))}
      </div>
      <p className="mt-2 min-h-4 text-xs text-muted">{active.blurb}</p>
    </div>
  );
}

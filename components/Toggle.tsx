"use client";

import { useId } from "react";

interface ToggleProps {
  label: string;
  checked: boolean;
  onChange: () => void;
}

/** A labeled on/off switch row, styled like the rest of the settings. */
export default function Toggle({ label, checked, onChange }: ToggleProps) {
  const labelId = useId();

  return (
    <div className="flex items-center justify-between">
      <span id={labelId} className="text-sm">
        {label}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={labelId}
        onClick={onChange}
        className={`relative h-5 w-9 rounded-full border transition-colors ${
          checked ? "border-sea bg-sea/30" : "border-line bg-transparent"
        }`}
      >
        <span
          className={`absolute top-0.5 h-3.5 w-3.5 rounded-full transition-all ${
            checked ? "left-[18px] bg-sea" : "left-0.5 bg-muted"
          }`}
        />
      </button>
    </div>
  );
}

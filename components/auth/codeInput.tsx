"use client";
import { useState } from "react";

export const CODE_LENGTH = 6;

/**
 * A box per digit, drawn under one real input, so pasting and the phone's code
 * suggestion keep working.
 */
export default function CodeInput({ value, onChange, label }: { value: string; onChange: (value: string) => void; label: string }) {
  const [focused, setFocused] = useState(false);
  /** The box the next digit goes in; the last one once they're all filled. */
  const active = Math.min(value.length, CODE_LENGTH - 1);

  return (
    <div className="relative">
      <div aria-hidden className="grid grid-cols-6 gap-2">
        {Array.from({ length: CODE_LENGTH }, (_, index) => (
          <div key={index} className={`flex h-12 items-center justify-center rounded-xl border bg-white/5 text-lg font-medium tabular-nums text-white transition-colors ${focused && index === active ? "border-white/60" : "border-white/10"}`}>
            {value[index]}
          </div>
        ))}
      </div>
      <input
        type="text"
        inputMode="numeric"
        autoComplete="one-time-code"
        aria-label={label}
        value={value}
        required
        autoFocus
        pattern={`[0-9]{${CODE_LENGTH.toString()}}`}
        // No maxLength: it would cut a pasted "123 456" short before the space is removed.
        onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, CODE_LENGTH))}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        className="absolute inset-0 h-full w-full cursor-text opacity-0"
      />
    </div>
  );
}

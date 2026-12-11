"use client";

import React, { useId, useState } from "react";
import { Plus, X } from "lucide-react";

const IGNORED_EMPTY_TOKENS = new Set(["none", "nil", "n/a", "na", "no", "nothing", "-"]);

interface TagChipFieldProps {
  label: string;
  hint: string;
  values: string[];
  presets: readonly string[];
  placeholder?: string;
  onChange: (next: string[]) => void;
}

export function TagChipField({
  label,
  hint,
  values,
  presets,
  placeholder = "Add custom item & press Enter",
  onChange,
}: TagChipFieldProps) {
  const [draft, setDraft] = useState("");
  const inputId = useId();
  const hintId = useId();

  const presetSet = new Set(presets.map((p) => p.toLowerCase()));

  const addToken = (raw: string) => {
    const clean = raw.trim().toLowerCase();
    if (!clean || IGNORED_EMPTY_TOKENS.has(clean)) {
      setDraft("");
      return;
    }
    if (!values.some((v) => v.toLowerCase() === clean)) {
      onChange([...values, clean]);
    }
    setDraft("");
  };

  const toggleToken = (token: string) => {
    const clean = token.trim().toLowerCase();
    if (values.some((v) => v.toLowerCase() === clean)) {
      onChange(values.filter((v) => v.toLowerCase() !== clean));
    } else {
      onChange([...values, clean]);
    }
  };

  const customValues = values.filter((v) => !presetSet.has(v.toLowerCase()));

  return (
    <div className="space-y-3">
      <div>
        <label htmlFor={inputId} className="block text-[13px] font-semibold text-ink">
          {label}
        </label>
        <p id={hintId} className="mt-0.5 text-xs text-ink-secondary">
          {hint}
        </p>
      </div>

      {(presets.length > 0 || customValues.length > 0) && (
        <div className="flex flex-wrap gap-2">
          {presets.map((p) => {
            const normalized = p.toLowerCase();
            const active = values.some((v) => v.toLowerCase() === normalized);
            return (
              <button
                key={p}
                type="button"
                aria-pressed={active}
                onClick={() => toggleToken(p)}
                className="clinical-chip"
              >
                {p.replaceAll("_", " ")}
              </button>
            );
          })}

          {customValues.map((custom) => (
            <span
              key={custom}
              className="inline-flex min-h-11 items-center gap-1 rounded-full border border-primary-soft-border bg-primary-soft pl-3.5 pr-0.5 text-xs font-semibold text-primary-soft-fg"
            >
              <span className="py-1">{custom}</span>
              <button
                type="button"
                onClick={() => onChange(values.filter((v) => v !== custom))}
                className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-primary-soft-fg transition-[background-color,color,transform] duration-150 hover:bg-danger-soft hover:text-danger-text"
                aria-label={`Remove ${custom}`}
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </span>
          ))}
        </div>
      )}

      <div className="flex gap-2">
        <input
          id={inputId}
          type="text"
          aria-describedby={hintId}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={() => {
            if (draft.trim()) addToken(draft);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addToken(draft);
            }
          }}
          placeholder={placeholder}
          className="clinical-input flex-1 text-xs sm:text-sm"
        />
        <button
          type="button"
          onClick={() => addToken(draft)}
          className="clinical-btn clinical-btn-secondary shrink-0 px-4 text-xs"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add
        </button>
      </div>
    </div>
  );
}

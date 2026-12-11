"use client";

import React from "react";

interface ClinicalSwitchProps {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  labelId?: string;
  accent?: "primary" | "emerald" | "danger";
}

export function ClinicalSwitch({
  checked,
  onChange,
  label,
  labelId,
  accent = "primary",
}: ClinicalSwitchProps) {
  const activeTrackClass =
    accent === "danger"
      ? "bg-danger border-danger"
      : accent === "emerald"
      ? "bg-accent border-accent"
      : "bg-primary border-primary";

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-labelledby={labelId}
      aria-label={labelId ? undefined : label}
      onClick={() => onChange(!checked)}
      className="inline-flex min-h-11 min-w-12 shrink-0 cursor-pointer items-center justify-center rounded-full px-1 py-2"
    >
      <span
        aria-hidden="true"
        className={`relative inline-flex h-[28px] w-[48px] items-center rounded-full border transition-[background-color,border-color] duration-150 ${
          checked ? activeTrackClass : "border-line-control bg-surface-muted"
        }`}
      >
        <span
          className={`inline-block h-[22px] w-[22px] rounded-full bg-primary-fg shadow-xs transition-transform duration-150 ${
            checked ? "translate-x-[22px]" : "translate-x-[2px]"
          }`}
        />
      </span>
    </button>
  );
}

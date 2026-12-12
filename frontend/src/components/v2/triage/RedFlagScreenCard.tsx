"use client";

import React, { useId } from "react";
import { ShieldAlert } from "lucide-react";
import type { CaseContextInput } from "@/lib/api";
import { RED_FLAGS } from "@/lib/constants";
import { ClinicalSwitch } from "./ClinicalSwitch";

interface RedFlagScreenCardProps {
  redFlags: CaseContextInput["red_flags"];
  onToggleRedFlag: (key: keyof CaseContextInput["red_flags"], value: boolean) => void;
}

export function RedFlagScreenCard({
  redFlags,
  onToggleRedFlag,
}: RedFlagScreenCardProps) {
  const headingId = useId();
  const activeRedFlags = Object.values(redFlags).filter(Boolean).length;

  return (
    <section aria-labelledby={headingId} className="clinical-bento p-5 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-well border border-danger-soft-border bg-danger-soft text-danger-text">
            <ShieldAlert className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 id={headingId} className="text-[17px] font-bold tracking-tight text-ink">
              Urgent Red-Flag Screen
            </h2>
            <p className="mt-0.5 text-[13px] text-ink-secondary">
              Toggle any warning sign below to trigger immediate escalation.
            </p>
          </div>
        </div>

        <span
          className={`clinical-badge tabular-nums ${
            activeRedFlags > 0 ? "clinical-badge-solid-danger" : "clinical-badge-neutral"
          }`}
        >
          {activeRedFlags} active
        </span>
      </div>

      <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
        {RED_FLAGS.map((rf) => {
          const on = redFlags[rf.key];
          const labelId = `redflag-${rf.key}`;
          return (
            <div
              key={rf.key}
              className={`flex items-center justify-between gap-3 rounded-well border px-4 py-2 transition-[background-color,border-color] duration-150 ${
                on
                  ? "border-danger-soft-border bg-danger-soft"
                  : "border-line bg-surface-subtle"
              }`}
            >
              <span
                id={labelId}
                className={`text-[13px] font-medium ${
                  on ? "text-danger-soft-fg" : "text-ink"
                }`}
              >
                {rf.label}
              </span>
              <ClinicalSwitch
                labelId={labelId}
                label={rf.label}
                checked={on}
                accent="danger"
                onChange={(v) => onToggleRedFlag(rf.key, v)}
              />
            </div>
          );
        })}
      </div>
    </section>
  );
}

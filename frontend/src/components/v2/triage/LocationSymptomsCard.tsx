"use client";

import React, { useId } from "react";
import { MapPin } from "lucide-react";
import type { CaseContextInput } from "@/lib/api";
import { ANATOMICAL_SITES } from "@/lib/constants";
import { ClinicalSwitch } from "./ClinicalSwitch";

interface LocationSymptomsCardProps {
  caseCtx: CaseContextInput;
  onUpdateCase: (patch: Partial<CaseContextInput>) => void;
}

function severityLabel(val: number): string {
  if (val === 0) return "None";
  if (val <= 3) return "Mild";
  if (val <= 6) return "Moderate";
  return "Severe";
}

export function LocationSymptomsCard({
  caseCtx,
  onUpdateCase,
}: LocationSymptomsCardProps) {
  const headingId = useId();
  const scalingLabelId = useId();
  const barrierLabelId = useId();

  return (
    <section aria-labelledby={headingId} className="clinical-card space-y-6 p-5 sm:p-7">
      <div className="flex items-start gap-3.5">
        <div className="upload-slot flex h-10 w-10 shrink-0 items-center justify-center rounded-well">
          <MapPin className="h-5 w-5" aria-hidden="true" />
        </div>
        <div>
          <h2 id={headingId} className="text-[17px] font-bold tracking-tight text-ink">
            Location & Symptoms
          </h2>
          <p className="mt-0.5 text-[13px] text-ink-secondary">
            Body site controls topical steroid potency and vehicle safety automatically.
          </p>
        </div>
      </div>

      <div role="group" aria-label="Affected body area" className="flex flex-wrap gap-2">
        {ANATOMICAL_SITES.map((s) => {
          const active = caseCtx.anatomical_site === s.value;
          return (
            <button
              key={s.value}
              type="button"
              aria-pressed={active}
              onClick={() => onUpdateCase({ anatomical_site: s.value })}
              className="clinical-chip"
            >
              {s.label}
            </button>
          );
        })}
      </div>

      <div className="grid gap-5 border-t border-line pt-5 sm:grid-cols-3">
        <div>
          <label
            htmlFor="intake-duration-days"
            className="block text-xs font-semibold text-ink-secondary"
          >
            Duration (days)
          </label>
          <input
            id="intake-duration-days"
            type="number"
            min={1}
            max={3650}
            value={caseCtx.duration_days}
            onChange={(e) =>
              onUpdateCase({ duration_days: Math.max(1, Number(e.target.value) || 1) })
            }
            className="clinical-input mt-2 font-mono text-[15px] font-semibold tabular-nums"
          />
        </div>

        <div>
          <div className="flex items-center justify-between gap-2 text-xs">
            <label htmlFor="intake-itch-score" className="font-semibold text-ink-secondary">
              Itch
            </label>
            <span className="clinical-badge clinical-badge-info font-mono text-[11px] tabular-nums">
              {caseCtx.itch_score}/10 · {severityLabel(caseCtx.itch_score)}
            </span>
          </div>
          <div className="mt-2 flex min-h-11 items-center">
            <input
              id="intake-itch-score"
              type="range"
              min={0}
              max={10}
              value={caseCtx.itch_score}
              onChange={(e) => onUpdateCase({ itch_score: Number(e.target.value) })}
              className="clinical-slider w-full"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between gap-2 text-xs">
            <label htmlFor="intake-pain-score" className="font-semibold text-ink-secondary">
              Pain / Burning
            </label>
            <span className="clinical-badge clinical-badge-warning font-mono text-[11px] tabular-nums">
              {caseCtx.pain_burning_score}/10 · {severityLabel(caseCtx.pain_burning_score)}
            </span>
          </div>
          <div className="mt-2 flex min-h-11 items-center">
            <input
              id="intake-pain-score"
              type="range"
              min={0}
              max={10}
              value={caseCtx.pain_burning_score}
              onChange={(e) => onUpdateCase({ pain_burning_score: Number(e.target.value) })}
              className="clinical-slider w-full"
            />
          </div>
        </div>
      </div>

      <div className="clinical-well divide-y divide-line px-4">
        <div className="flex items-center justify-between gap-4 py-3">
          <div>
            <p id={scalingLabelId} className="text-[13px] font-semibold text-ink">
              Visible scaling, flaking, or crusting
            </p>
            <p className="text-xs text-ink-secondary">
              Helps distinguish fungal, eczematous, and papulosquamous patterns.
            </p>
          </div>
          <ClinicalSwitch
            labelId={scalingLabelId}
            label="Visible scaling, flaking, or crusting"
            checked={caseCtx.has_scaling}
            onChange={(has_scaling) => onUpdateCase({ has_scaling })}
            accent="emerald"
          />
        </div>

        <div className="flex items-center justify-between gap-4 py-3">
          <div>
            <p id={barrierLabelId} className="text-[13px] font-semibold text-ink">
              Skin feels raw, cracked, or stinging
            </p>
            <p className="text-xs text-ink-secondary">
              Automatically blocks harsh actives & prioritizes barrier repair.
            </p>
          </div>
          <ClinicalSwitch
            labelId={barrierLabelId}
            label="Skin feels raw, cracked, or stinging"
            checked={caseCtx.compromised_barrier}
            onChange={(compromised_barrier) => onUpdateCase({ compromised_barrier })}
            accent="primary"
          />
        </div>
      </div>
    </section>
  );
}

"use client";

import React from "react";
import { Check } from "lucide-react";
import type { HealthResponse, PatientProfileInput } from "@/lib/api";
import { MONK_SWATCHES } from "@/lib/constants";
import type { TriageStep } from "./types";

interface TriageStepperProps {
  step: TriageStep;
  hasTriageResult: boolean;
  hasAssessmentResult: boolean;
  profile: PatientProfileInput;
  health?: HealthResponse | null;
  backendOffline?: boolean;
  onSelectStep: (step: TriageStep) => void;
}

const FITZ_ROMAN = ["", "I", "II", "III", "IV", "V", "VI"];

export function TriageStepper({
  step,
  hasTriageResult,
  hasAssessmentResult,
  profile,
  onSelectStep,
}: TriageStepperProps) {
  const steps = [
    { id: 1 as TriageStep, label: "1. Photos & Area", enabled: true },
    { id: 2 as TriageStep, label: "2. Context", enabled: hasTriageResult },
    { id: 3 as TriageStep, label: "3. Summary", enabled: hasAssessmentResult },
  ];

  const monkHex = MONK_SWATCHES.find((s) => s.tone === profile.monk_skin_tone)?.hex;
  const safetyNoteCount =
    profile.drug_allergies.length +
    profile.ongoing_oral_meds.length +
    profile.systemic_conditions.length +
    profile.current_routine_actives.length;

  return (
    <section
      aria-label="Assessment overview and progress"
      className="clinical-hero-panel space-y-4 p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-[28px] font-bold leading-tight tracking-[-0.025em] text-ink sm:text-[32px]">
            {step === 1 && "Skin Assessment"}
            {step === 2 && "Recent Context"}
            {step === 3 && "Care Summary"}
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            {step === 1 && "Add clear daylight photos and select the affected skin area."}
            {step === 2 && "Select any recent exposures or habits that match your skin concern."}
            {step === 3 && "Personalized skin guidance, precautions, and affordable generic options."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex min-h-9 items-center gap-2 rounded-full border border-line bg-surface-subtle px-3 py-1 text-xs font-semibold text-ink tabular-nums">
            <span
              aria-hidden="true"
              className="inline-block h-3.5 w-3.5 shrink-0 rounded-full border border-line-control"
              style={{ backgroundColor: monkHex ?? "transparent" }}
            />
            Skin Tone {profile.monk_skin_tone} · Type{" "}
            {FITZ_ROMAN[profile.fitzpatrick_tone] || profile.fitzpatrick_tone}
          </span>

          <span className="inline-flex min-h-9 items-center rounded-full border border-line bg-surface-subtle px-3 py-1 text-xs font-medium text-ink-secondary tabular-nums">
            {profile.age} yrs · {safetyNoteCount} health note{safetyNoteCount === 1 ? "" : "s"}
          </span>
        </div>
      </div>

      <div className="no-print grid grid-cols-3 gap-2.5 border-t border-line pt-3">
        {steps.map((item) => {
          const active = step === item.id;
          const done =
            (item.id === 1 && hasTriageResult) || (item.id === 2 && hasAssessmentResult);
          return (
            <button
              key={item.id}
              type="button"
              disabled={!item.enabled}
              aria-current={active ? "step" : undefined}
              onClick={() => item.enabled && onSelectStep(item.id)}
              className={`flex min-h-11 flex-col justify-center gap-1.5 rounded-input px-1.5 py-1 text-left transition-opacity duration-150 ${
                item.enabled ? "cursor-pointer" : "cursor-not-allowed opacity-50"
              }`}
            >
              <div
                className={`h-1.5 w-full rounded-full transition-colors duration-150 ${
                  active ? "bg-primary" : done ? "bg-accent" : "bg-surface-muted"
                }`}
              />
              <span
                className={`inline-flex items-center gap-1 text-xs font-semibold ${
                  active ? "text-primary-text" : "text-ink-secondary"
                }`}
              >
                {done && !active && (
                  <Check className="h-3.5 w-3.5 text-success-text" aria-hidden="true" />
                )}
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

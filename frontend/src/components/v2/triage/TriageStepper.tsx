"use client";

import React from "react";
import { Check } from "lucide-react";
import type { TriageStep } from "./types";

interface TriageStepperProps {
  step: TriageStep;
  hasTriageResult: boolean;
  hasAssessmentResult: boolean;
  onSelectStep: (step: TriageStep) => void;
}

export function TriageStepper({
  step,
  hasTriageResult,
  hasAssessmentResult,
  onSelectStep,
}: TriageStepperProps) {
  const steps = [
    { id: 1 as TriageStep, label: "1. Intake", enabled: true },
    { id: 2 as TriageStep, label: "2. Triggers", enabled: hasTriageResult },
    { id: 3 as TriageStep, label: "3. Report", enabled: hasAssessmentResult },
  ];

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-[28px] font-bold leading-tight tracking-[-0.025em] text-ink sm:text-[32px]">
          {step === 1 && "Skin Assessment"}
          {step === 2 && "Triggers & Review"}
          {step === 3 && "Clinical Summary"}
        </h1>
        <p className="mt-1 text-sm text-ink-secondary">
          {step === 1 &&
            "Calibrated for Indian skin tones · 12-gate safety stack · Jan Aushadhi generics."}
          {step === 2 &&
            "Tap only the exact exposures that apply to refine Stage-1 probabilities."}
          {step === 3 &&
            "Safety-verified differential, precautions, and affordable generic matches."}
        </p>
      </div>

      <div className="no-print grid grid-cols-3 gap-2.5">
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
    </div>
  );
}

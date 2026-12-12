"use client";

import React from "react";
import { ArrowLeft, ArrowRight, Loader2, RotateCcw } from "lucide-react";
import type { TriageStep } from "./types";

interface TriageActionDockProps {
  step: TriageStep;
  photoCount: number;
  siteLabel: string;
  monkTone: number;
  staleIntake: boolean;
  loadingStage1: boolean;
  loadingStage2: boolean;
  onRunStage1: () => void;
  onRunStage2: () => void;
  onBackToStep: (step: TriageStep) => void;
  onResetAssessment: () => void;
}

export function TriageActionDock({
  step,
  photoCount,
  siteLabel,
  monkTone,
  staleIntake,
  loadingStage1,
  loadingStage2,
  onRunStage1,
  onRunStage2,
  onBackToStep,
  onResetAssessment,
}: TriageActionDockProps) {
  if (step === 3) {
    return (
      <div className="no-print clinical-bento mt-6 flex flex-wrap items-center justify-between gap-3 p-4 sm:px-6">
        <button
          type="button"
          onClick={() => onBackToStep(2)}
          className="clinical-btn clinical-btn-secondary px-4 text-xs"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Adjust Triggers
        </button>
        <button
          type="button"
          onClick={onResetAssessment}
          className="clinical-btn clinical-btn-primary px-5 text-xs"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          New Assessment
        </button>
      </div>
    );
  }

  /* On desktop (>= lg), primary actions live inside the sticky LiveTelemetryRail */
  return (
    <div className="no-print fixed inset-x-0 bottom-0 z-[var(--z-sticky)] border-t border-line bg-surface/92 px-4 py-3 backdrop-blur-md lg:hidden">
      <div className="mx-auto flex max-w-[780px] items-center justify-between gap-3">
        {step === 1 && (
          <>
            <div className="hidden text-xs text-ink-secondary sm:block">
              <span className="font-semibold text-ink tabular-nums">
                {photoCount} photo{photoCount === 1 ? "" : "s"}
              </span>
              {" · "}
              {siteLabel}
              {" · "}
              <span className="tabular-nums">Monk {monkTone}</span>
              {staleIntake && (
                <span className="ml-2 font-semibold text-warning-text">· Updated</span>
              )}
            </div>
            <button
              type="button"
              disabled={loadingStage1}
              onClick={onRunStage1}
              className="clinical-btn clinical-btn-cta ml-auto w-full sm:w-auto"
            >
              {loadingStage1 ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Analyzing...
                </>
              ) : (
                <>
                  {staleIntake ? "Re-Analyze Assessment" : "Continue to Triggers"}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </>
              )}
            </button>
          </>
        )}

        {step === 2 && (
          <>
            <button
              type="button"
              onClick={() => onBackToStep(1)}
              className="clinical-btn clinical-btn-secondary px-4 text-xs"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back
            </button>
            <button
              type="button"
              disabled={loadingStage2}
              onClick={onRunStage2}
              className="clinical-btn clinical-btn-cta"
            >
              {loadingStage2 ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Generating Report...
                </>
              ) : (
                <>
                  Generate Clinical Report
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </>
              )}
            </button>
          </>
        )}
      </div>
    </div>
  );
}

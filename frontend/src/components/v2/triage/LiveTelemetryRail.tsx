"use client";

import React from "react";
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Circle,
  Loader2,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import type { CaseContextInput, PatientProfileInput } from "@/lib/api";
import { ANATOMICAL_SITES } from "@/lib/constants";
import type { TriageStep } from "./types";

interface LiveTelemetryRailProps {
  step: TriageStep;
  photoCount: number;
  caseCtx: CaseContextInput;
  profile: PatientProfileInput;
  staleIntake: boolean;
  loadingStage1: boolean;
  loadingStage2: boolean;
  onRunStage1: () => void;
  onRunStage2: () => void;
  onBackToStep1: () => void;
}

const DELICATE_SITES = new Set(["face", "groin", "underarms"]);
const ULTRA_DELICATE_SITES = new Set(["eyelids", "lips_mucosa"]);
const HAIR_SITES = new Set(["scalp", "beard"]);

export function LiveTelemetryRail({
  step,
  photoCount,
  caseCtx,
  profile,
  staleIntake,
  loadingStage1,
  loadingStage2,
  onRunStage1,
  onRunStage2,
  onBackToStep1,
}: LiveTelemetryRailProps) {
  const activeRedFlags = Object.values(caseCtx.red_flags).filter(Boolean).length;
  const siteLabel =
    ANATOMICAL_SITES.find((s) => s.value === caseCtx.anatomical_site)?.label ||
    caseCtx.anatomical_site;

  const hasPhoto = photoCount > 0;
  const hasSite = Boolean(caseCtx.anatomical_site);
  const redFlagsScreened = true;
  const profileCalibrated = Boolean(profile.monk_skin_tone && profile.fitzpatrick_tone);

  const checklist = [
    {
      label: hasPhoto
        ? `${photoCount} photo${photoCount > 1 ? "s" : ""} added`
        : "Add a close-up photo",
      done: hasPhoto,
    },
    {
      label: `Area: ${siteLabel}`,
      done: hasSite,
    },
    {
      label:
        activeRedFlags > 0
          ? `${activeRedFlags} urgent sign${activeRedFlags > 1 ? "s" : ""} noted`
          : "Urgent symptom check complete",
      done: redFlagsScreened,
      warning: activeRedFlags > 0,
    },
    {
      label: `Skin tone set (Tone ${profile.monk_skin_tone})`,
      done: profileCalibrated,
    },
  ];

  const completedCount = checklist.filter((c) => c.done).length;
  const ringRadius = 24;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - completedCount / checklist.length);

  const siteProtection = (() => {
    const s = caseCtx.anatomical_site;
    if (ULTRA_DELICATE_SITES.has(s)) {
      return {
        tone: "danger" as const,
        label: `Delicate skin protection (${siteLabel}): Avoids steroids and harsh creams.`,
      };
    }
    if (DELICATE_SITES.has(s)) {
      const foldNote = s === "groin" || s === "underarms" ? " and fold irritants" : "";
      return {
        tone: "warning" as const,
        label: `Delicate skin protection (${siteLabel}): Avoids strong steroids${foldNote}.`,
      };
    }
    if (HAIR_SITES.has(s)) {
      return {
        tone: "info" as const,
        label: `Hair-area care (${siteLabel}): Uses shampoos, lotions, foams, or solutions.`,
      };
    }
    return {
      tone: "success" as const,
      label: `Area protection (${siteLabel}): Standard care options active.`,
    };
  })();

  const activeSafetyCount =
    profile.drug_allergies.length +
    profile.ongoing_oral_meds.length +
    profile.current_routine_actives.length;

  return (
    <div className="clinical-telemetry-rail space-y-5 p-5">
      {/* Readiness Ring + Checklist */}
      <div className="flex items-center gap-4 border-b border-line pb-4">
        <div className="relative flex h-16 w-16 shrink-0 items-center justify-center">
          <svg viewBox="0 0 60 60" className="h-16 w-16 -rotate-90" aria-hidden="true">
            <circle
              cx="30"
              cy="30"
              r={ringRadius}
              fill="none"
              stroke="var(--s-surface-muted)"
              strokeWidth="5"
            />
            <circle
              cx="30"
              cy="30"
              r={ringRadius}
              fill="none"
              stroke={hasPhoto ? "var(--s-accent)" : "var(--s-primary)"}
              strokeWidth="5"
              strokeLinecap="round"
              strokeDasharray={ringCircumference}
              strokeDashoffset={ringOffset}
              className="transition-[stroke-dashoffset,stroke] duration-300 ease-[var(--ease-out)]"
            />
          </svg>
          <span className="absolute font-mono text-xs font-bold text-ink tabular-nums">
            {completedCount}/{checklist.length}
          </span>
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <Activity className="h-4 w-4 text-primary-text" aria-hidden="true" />
            <h2 className="text-[15px] font-bold tracking-tight text-ink">
              Assessment Summary
            </h2>
          </div>
          <p className="mt-0.5 text-xs text-ink-secondary">
            {step === 2
              ? `${caseCtx.active_triggers.length} factor${caseCtx.active_triggers.length === 1 ? "" : "s"} selected`
              : hasPhoto
              ? "Ready to continue"
              : "Add a close-up photo to continue"}
          </p>
        </div>
      </div>

      <ul className="space-y-2" aria-label="Assessment checklist">
        {checklist.map((item) => (
          <li key={item.label} className="flex items-center gap-2.5 text-xs">
            {item.warning ? (
              <ShieldAlert className="h-4 w-4 shrink-0 text-danger-text" aria-hidden="true" />
            ) : item.done ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-success-text" aria-hidden="true" />
            ) : (
              <Circle className="h-4 w-4 shrink-0 text-ink-muted" aria-hidden="true" />
            )}
            <span
              className={
                item.warning
                  ? "font-semibold text-danger-text"
                  : item.done
                  ? "font-medium text-ink"
                  : "text-ink-muted"
              }
            >
              {item.label}
            </span>
          </li>
        ))}
      </ul>

      {/* Live Symptom Readout */}
      <div className="space-y-2.5 border-t border-line pt-4">
        <p className="text-xs font-semibold text-ink-secondary">Symptom Readout</p>

        <div className="grid grid-cols-3 gap-2">
          <div className="clinical-kpi-card px-2.5 py-2">
            <p className="text-[11px] font-medium text-ink-muted">Itch</p>
            <p className="mt-0.5 font-mono text-sm font-bold text-ink tabular-nums">
              {caseCtx.itch_score}/10
            </p>
          </div>
          <div className="clinical-kpi-card clinical-kpi-card-warning px-2.5 py-2">
            <p className="text-[11px] font-medium text-ink-muted">Pain</p>
            <p className="mt-0.5 font-mono text-sm font-bold text-ink tabular-nums">
              {caseCtx.pain_burning_score}/10
            </p>
          </div>
          <div className="clinical-kpi-card clinical-kpi-card-success px-2.5 py-2">
            <p className="text-[11px] font-medium text-ink-muted">Duration</p>
            <p className="mt-0.5 font-mono text-sm font-bold text-ink tabular-nums">
              {caseCtx.duration_days}d
            </p>
          </div>
        </div>

        <div className="space-y-2 pt-1">
          <div>
            <div className="mb-1 flex justify-between text-[11px] text-ink-secondary">
              <span>Itch level</span>
              <span className="font-mono tabular-nums">{caseCtx.itch_score} / 10</span>
            </div>
            <div className="clinical-meter-track">
              <div
                className={`clinical-meter-fill ${
                  caseCtx.itch_score >= 7 ? "clinical-meter-fill-warning" : ""
                }`}
                style={{ width: `${Math.max(4, caseCtx.itch_score * 10)}%` }}
              />
            </div>
          </div>
          <div>
            <div className="mb-1 flex justify-between text-[11px] text-ink-secondary">
              <span>Pain / burning</span>
              <span className="font-mono tabular-nums">{caseCtx.pain_burning_score} / 10</span>
            </div>
            <div className="clinical-meter-track">
              <div
                className={`clinical-meter-fill ${
                  caseCtx.pain_burning_score >= 7
                    ? "clinical-meter-fill-danger"
                    : "clinical-meter-fill-warning"
                }`}
                style={{ width: `${Math.max(4, caseCtx.pain_burning_score * 10)}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Active Protections (plain human labels) */}
      <div className="space-y-2 border-t border-line pt-4">
        <p className="text-xs font-semibold text-ink-secondary">Active Protections</p>

        <div
          className={
            siteProtection.tone === "danger"
              ? "clinical-alert clinical-alert-danger py-2.5"
              : siteProtection.tone === "warning"
              ? "clinical-alert clinical-alert-warning py-2.5"
              : siteProtection.tone === "info"
              ? "clinical-alert clinical-alert-info py-2.5"
              : "clinical-alert clinical-alert-success py-2.5"
          }
        >
          {siteProtection.label}
        </div>

        {activeRedFlags > 0 ? (
          <div className="clinical-alert clinical-alert-danger flex items-start gap-2 py-2.5 font-medium">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Urgent symptom check: {activeRedFlags} warning sign{activeRedFlags > 1 ? "s" : ""} noted — recommends prompt in-person medical care.
            </span>
          </div>
        ) : (
          <div className="clinical-well flex items-center gap-2 px-3 py-2 text-xs text-ink-secondary">
            <ShieldCheck className="h-4 w-4 shrink-0 text-success-text" aria-hidden="true" />
            <span>Urgent symptom check: No warning signs selected</span>
          </div>
        )}

        {profile.biological_sex === "female" && (profile.is_pregnant || profile.is_lactating) && (
          <div className="clinical-alert clinical-alert-warning py-2.5">
            Pregnancy & nursing precautions: Filters out unsafe medications.
          </div>
        )}

        {caseCtx.compromised_barrier && (
          <div className="clinical-alert clinical-alert-warning py-2.5">
            Skin barrier care: Pauses harsh acids and retinoids.
          </div>
        )}

        <div className="clinical-well flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs text-ink-secondary">
          <span>Allergy & medication check ({activeSafetyCount})</span>
          <span className="font-mono font-semibold text-ink tabular-nums">
            Weight-based dosing ({profile.weight_kg} kg)
          </span>
        </div>
      </div>

      {/* Desktop Primary Action inside Sticky Rail */}
      <div className="hidden border-t border-line pt-4 lg:block">
        {step === 1 && (
          <div className="space-y-2.5">
            {staleIntake && (
              <p className="text-xs font-semibold text-warning-text">
                Details changed — continue to refresh your summary.
              </p>
            )}
            <button
              type="button"
              disabled={loadingStage1}
              onClick={onRunStage1}
              className="clinical-btn clinical-btn-cta w-full"
            >
              {loadingStage1 ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Analyzing...
                </>
              ) : (
                <>
                  {staleIntake ? "Update Context" : "Continue to Context"}
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </>
              )}
            </button>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-2.5">
            <button
              type="button"
              disabled={loadingStage2}
              onClick={onRunStage2}
              className="clinical-btn clinical-btn-cta w-full"
            >
              {loadingStage2 ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Preparing Summary...
                </>
              ) : (
                <>
                  View Summary
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onBackToStep1}
              className="clinical-btn clinical-btn-secondary w-full text-xs"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to Photos & Area
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

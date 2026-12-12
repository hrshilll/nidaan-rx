"use client";

import React, { useId } from "react";
import { ChevronDown, ChevronUp, SlidersHorizontal } from "lucide-react";
import type { PatientProfileInput } from "@/lib/api";
import { PRESETS } from "@/lib/constants";
import { TagChipField } from "../TagChipField";

interface SafetyHistoryAccordionProps {
  profile: PatientProfileInput;
  open: boolean;
  safetyExtrasCount: number;
  onToggle: () => void;
  onUpdateProfile: (patch: Partial<PatientProfileInput>) => void;
}

export function SafetyHistoryAccordion({
  profile,
  open,
  safetyExtrasCount,
  onToggle,
  onUpdateProfile,
}: SafetyHistoryAccordionProps) {
  const panelId = useId();
  const headingId = useId();

  return (
    <section aria-labelledby={headingId} className="clinical-bento overflow-hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={onToggle}
        className="flex min-h-[72px] w-full cursor-pointer items-center justify-between gap-3 p-5 text-left transition-colors duration-150 hover:bg-surface-subtle sm:px-7"
      >
        <div className="flex items-center gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-well border border-success-soft-border bg-success-soft text-success-text">
            <SlidersHorizontal className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 id={headingId} className="text-[16px] font-bold text-ink">
              Allergies, Oral Meds & Skincare Actives
            </h2>
            <p className="mt-0.5 text-xs text-ink-secondary">
              {safetyExtrasCount === 0
                ? "Optional — expand only if you have allergies, oral meds, or active skincare"
                : `${safetyExtrasCount} item${safetyExtrasCount > 1 ? "s" : ""} active for safety gates`}
            </p>
          </div>
        </div>
        {open ? (
          <ChevronUp className="h-5 w-5 shrink-0 text-ink-muted" aria-hidden="true" />
        ) : (
          <ChevronDown className="h-5 w-5 shrink-0 text-ink-muted" aria-hidden="true" />
        )}
      </button>

      {open && (
        <div id={panelId} className="space-y-5 border-t border-line p-5 sm:px-7">
          <TagChipField
            label="Drug Allergies"
            hint="Blocks matching salts & cross-reactive classes (Gate 7)."
            values={profile.drug_allergies}
            presets={PRESETS.drugAllergies}
            onChange={(drug_allergies) => onUpdateProfile({ drug_allergies })}
          />
          <TagChipField
            label="Ongoing Oral Medicines"
            hint="Screens for drug-drug interactions (Gate 11)."
            values={profile.ongoing_oral_meds}
            presets={PRESETS.oralMeds}
            onChange={(ongoing_oral_meds) => onUpdateProfile({ ongoing_oral_meds })}
          />
          <TagChipField
            label="Long-Term Conditions"
            hint="Screens renal, hepatic, diabetic, or endocrine contraindications."
            values={profile.systemic_conditions}
            presets={PRESETS.systemic}
            onChange={(systemic_conditions) => onUpdateProfile({ systemic_conditions })}
          />
          <TagChipField
            label="Current Skincare Actives"
            hint="Prevents duplicate actives or over-exfoliation (Gate 7 & 12)."
            values={profile.current_routine_actives}
            presets={PRESETS.routineActives}
            onChange={(current_routine_actives) => onUpdateProfile({ current_routine_actives })}
          />
        </div>
      )}
    </section>
  );
}

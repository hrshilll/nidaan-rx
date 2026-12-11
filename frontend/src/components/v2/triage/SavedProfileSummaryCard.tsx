"use client";

import React, { useId, useState } from "react";
import { Pencil, Save, User, UserCheck } from "lucide-react";
import type { PatientProfileInput, SleepPattern, StressLevel } from "@/lib/api";
import { CLIMATE_TAGS, MONK_SWATCHES } from "@/lib/constants";
import { SkinTonePicker } from "../SkinTonePicker";
import { ClinicalSwitch } from "./ClinicalSwitch";

interface SavedProfileSummaryCardProps {
  profile: PatientProfileInput;
  hasUser: boolean;
  profileDirtyForSync: boolean;
  syncingProfile: boolean;
  onUpdateProfile: (patch: Partial<PatientProfileInput>) => void;
  onToggleClimate: (tag: string) => void;
  onQuickSyncProfile: () => void;
}

const FITZ_ROMAN = ["", "I", "II", "III", "IV", "V", "VI"];

const SLEEP_OPTIONS: { value: SleepPattern; label: string }[] = [
  { value: "regular", label: "Regular" },
  { value: "late_sleeper", label: "Late night" },
  { value: "night_shift", label: "Night shift" },
  { value: "irregular", label: "Irregular" },
];

export function SavedProfileSummaryCard({
  profile,
  hasUser,
  profileDirtyForSync,
  syncingProfile,
  onUpdateProfile,
  onToggleClimate,
  onQuickSyncProfile,
}: SavedProfileSummaryCardProps) {
  const [expanded, setExpanded] = useState(false);
  const headingId = useId();
  const editorId = useId();
  const sexGroupId = useId();
  const sleepGroupId = useId();
  const stressGroupId = useId();
  const climateGroupId = useId();
  const pregnantLabelId = useId();
  const lactatingLabelId = useId();

  const monkSwatch = MONK_SWATCHES.find((s) => s.tone === profile.monk_skin_tone);
  const sexLabel =
    profile.biological_sex === "male"
      ? "Male"
      : profile.biological_sex === "female"
      ? "Female"
      : "Other";
  const stressLabel =
    profile.stress_level === "moderate"
      ? "Moderate"
      : profile.stress_level === "high"
      ? "High"
      : "Low";
  const climateSummary =
    profile.climate_tags.length === 0
      ? "None selected"
      : profile.climate_tags
          .slice(0, 2)
          .map((val) => CLIMATE_TAGS.find((t) => t.value === val)?.label || val.replaceAll("_", " "))
          .join(", ") +
        (profile.climate_tags.length > 2 ? ` +${profile.climate_tags.length - 2}` : "");

  return (
    <section aria-labelledby={headingId} className="space-y-4">
      <div className="clinical-card p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3.5">
            <div className="upload-slot flex h-10 w-10 shrink-0 items-center justify-center rounded-well">
              <User className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 id={headingId} className="text-[17px] font-bold tracking-tight text-ink">
                  Patient Baseline & Skin Tone
                </h2>
                {hasUser && (
                  <span
                    className={`clinical-badge ${
                      profileDirtyForSync ? "clinical-badge-info" : "clinical-badge-success"
                    }`}
                  >
                    <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    {profileDirtyForSync ? "Adjusted for visit" : "Profile loaded"}
                  </span>
                )}
              </div>
              <p className="mt-0.5 text-[13px] text-ink-secondary">
                {hasUser
                  ? "Pre-filled from your health profile — adjust only if anything changed today."
                  : "Used for skin-tone calibration, weight dosing, and climate context."}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {hasUser && profileDirtyForSync && (
              <button
                type="button"
                disabled={syncingProfile}
                onClick={onQuickSyncProfile}
                className="clinical-btn clinical-btn-primary px-3.5 text-xs"
              >
                <Save className="h-3.5 w-3.5" aria-hidden="true" />
                {syncingProfile ? "Saving..." : "Update saved profile"}
              </button>
            )}
            <button
              type="button"
              aria-expanded={expanded}
              aria-controls={editorId}
              onClick={() => setExpanded((prev) => !prev)}
              className="clinical-btn clinical-btn-outline px-3.5 text-xs"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              {expanded ? "Done editing" : "Edit profile"}
            </button>
          </div>
        </div>

        {/* Compact Summary Grid (secondary well surface) */}
        <div className="clinical-well mt-4 grid grid-cols-2 gap-3 p-3.5 sm:grid-cols-4 sm:p-4">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-ink-muted">Demographics</p>
            <p className="mt-0.5 truncate text-[13px] font-semibold text-ink tabular-nums">
              {profile.age} yrs · {profile.weight_kg} kg · {sexLabel}
            </p>
            {profile.biological_sex === "female" &&
              (profile.is_pregnant || profile.is_lactating) && (
                <p className="mt-1 inline-flex items-center rounded-full bg-warning-soft px-2 py-0.5 text-[11px] font-semibold text-warning-soft-fg">
                  {profile.is_pregnant && profile.is_lactating
                    ? "Pregnant & Lactating"
                    : profile.is_pregnant
                    ? "Pregnant"
                    : "Lactating"}
                </p>
              )}
          </div>

          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-ink-muted">Skin Calibration</p>
            <p className="mt-0.5 flex items-center gap-1.5 truncate text-[13px] font-semibold text-ink tabular-nums">
              <span
                aria-hidden="true"
                className="inline-block h-3.5 w-3.5 shrink-0 rounded-full border border-line-control"
                style={{ backgroundColor: monkSwatch?.hex ?? "transparent" }}
              />
              <span>
                Monk {profile.monk_skin_tone} · Fitz{" "}
                {FITZ_ROMAN[profile.fitzpatrick_tone] || profile.fitzpatrick_tone}
              </span>
            </p>
          </div>

          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-ink-muted">Sleep & Stress</p>
            <p className="mt-0.5 truncate text-[13px] font-semibold text-ink tabular-nums">
              {profile.sleep_hours}h sleep · {stressLabel}
            </p>
          </div>

          <div className="min-w-0">
            <p className="text-[11px] font-semibold text-ink-muted">Local Climate</p>
            <p className="mt-0.5 truncate text-[13px] font-semibold text-ink">{climateSummary}</p>
          </div>
        </div>
      </div>

      {/* Expanded In-Visit Profile & Skin Tone Editor */}
      {expanded && (
        <div id={editorId} className="space-y-4">
          <SkinTonePicker
            monkTone={profile.monk_skin_tone}
            fitzpatrickTone={profile.fitzpatrick_tone}
            onChangeMonk={(tone) => onUpdateProfile({ monk_skin_tone: tone })}
            onChangeFitzpatrick={(tone) => onUpdateProfile({ fitzpatrick_tone: tone })}
          />

          <div className="clinical-card space-y-6 p-5 sm:p-7">
            <div>
              <h3 className="text-[15px] font-bold tracking-tight text-ink">
                Demographics, Sleep & Environment
              </h3>
              <p className="mt-0.5 text-[13px] text-ink-secondary">
                Changes apply to today&apos;s triage and can optionally update your saved profile.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-12">
              <div className="sm:col-span-3">
                <label
                  htmlFor="intake-age"
                  className="block text-xs font-semibold text-ink-secondary"
                >
                  Age (years)
                </label>
                <input
                  id="intake-age"
                  type="number"
                  min={1}
                  max={110}
                  value={profile.age}
                  onChange={(e) =>
                    onUpdateProfile({ age: Math.max(1, Number(e.target.value) || 1) })
                  }
                  className="clinical-input mt-1.5 font-mono text-[15px] font-semibold tabular-nums"
                />
              </div>

              <div className="sm:col-span-3">
                <label
                  htmlFor="intake-weight"
                  className="block text-xs font-semibold text-ink-secondary"
                >
                  Weight (kg)
                </label>
                <input
                  id="intake-weight"
                  type="number"
                  min={2}
                  max={250}
                  step="0.5"
                  value={profile.weight_kg}
                  onChange={(e) =>
                    onUpdateProfile({ weight_kg: Math.max(2, Number(e.target.value) || 2) })
                  }
                  className="clinical-input mt-1.5 font-mono text-[15px] font-semibold tabular-nums"
                />
              </div>

              <div className="sm:col-span-6">
                <p id={sexGroupId} className="block text-xs font-semibold text-ink-secondary">
                  Biological Sex
                </p>
                <div
                  role="group"
                  aria-labelledby={sexGroupId}
                  className="clinical-well mt-1.5 grid grid-cols-3 gap-1 rounded-input p-1"
                >
                  {(["male", "female", "other"] as const).map((sex) => {
                    const active = profile.biological_sex === sex;
                    return (
                      <button
                        key={sex}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          onUpdateProfile({
                            biological_sex: sex,
                            ...(sex !== "female" ? { is_pregnant: false, is_lactating: false } : {}),
                          })
                        }
                        className={`min-h-11 cursor-pointer rounded-control text-xs font-semibold capitalize transition-[background-color,color,box-shadow] duration-150 ${
                          active
                            ? "bg-surface text-ink shadow-xs"
                            : "text-ink-secondary hover:text-ink"
                        }`}
                      >
                        {sex}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {profile.biological_sex === "female" && (
              <div className="clinical-alert clinical-alert-warning divide-y divide-warning-soft-border px-4 py-0">
                <div className="flex items-center justify-between gap-4 py-2.5">
                  <span id={pregnantLabelId} className="text-[13px] font-medium text-warning-soft-fg">
                    Currently pregnant
                  </span>
                  <ClinicalSwitch
                    labelId={pregnantLabelId}
                    label="Currently pregnant"
                    checked={profile.is_pregnant}
                    onChange={(is_pregnant) => onUpdateProfile({ is_pregnant })}
                  />
                </div>
                <div className="flex items-center justify-between gap-4 py-2.5">
                  <span
                    id={lactatingLabelId}
                    className="text-[13px] font-medium text-warning-soft-fg"
                  >
                    Currently breastfeeding / lactating
                  </span>
                  <ClinicalSwitch
                    labelId={lactatingLabelId}
                    label="Currently breastfeeding or lactating"
                    checked={profile.is_lactating}
                    onChange={(is_lactating) => onUpdateProfile({ is_lactating })}
                  />
                </div>
              </div>
            )}

            <div className="grid gap-4 border-t border-line pt-5 sm:grid-cols-12">
              <div className="sm:col-span-3">
                <label
                  htmlFor="intake-sleep-hours"
                  className="block text-xs font-semibold text-ink-secondary"
                >
                  Sleep (hrs)
                </label>
                <input
                  id="intake-sleep-hours"
                  type="number"
                  min={2}
                  max={14}
                  step="0.5"
                  value={profile.sleep_hours}
                  onChange={(e) =>
                    onUpdateProfile({ sleep_hours: Number(e.target.value) || 7 })
                  }
                  className="clinical-input mt-1.5 font-mono text-sm font-semibold tabular-nums"
                />
              </div>

              <div className="sm:col-span-5">
                <p id={sleepGroupId} className="block text-xs font-semibold text-ink-secondary">
                  Sleep Pattern
                </p>
                <div
                  role="group"
                  aria-labelledby={sleepGroupId}
                  className="mt-1.5 grid grid-cols-2 gap-1.5"
                >
                  {SLEEP_OPTIONS.map((opt) => {
                    const active = profile.sleep_pattern === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onUpdateProfile({ sleep_pattern: opt.value })}
                        className={`min-h-11 cursor-pointer rounded-input px-2.5 text-xs font-semibold transition-[background-color,color] duration-150 ${
                          active
                            ? "bg-primary text-primary-fg shadow-xs"
                            : "bg-surface-muted text-ink-secondary hover:bg-surface-hover hover:text-ink"
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="sm:col-span-4">
                <p id={stressGroupId} className="block text-xs font-semibold text-ink-secondary">
                  Stress Level
                </p>
                <div
                  role="group"
                  aria-labelledby={stressGroupId}
                  className="clinical-well mt-1.5 grid grid-cols-3 gap-1 rounded-input p-1"
                >
                  {(["low", "moderate", "high"] as StressLevel[]).map((lvl) => {
                    const active = profile.stress_level === lvl;
                    return (
                      <button
                        key={lvl}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onUpdateProfile({ stress_level: lvl })}
                        className={`min-h-11 cursor-pointer rounded-control text-xs font-semibold capitalize transition-[background-color,color,box-shadow] duration-150 ${
                          active
                            ? "bg-surface text-ink shadow-xs"
                            : "text-ink-secondary hover:text-ink"
                        }`}
                      >
                        {lvl === "moderate" ? "Med" : lvl}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="border-t border-line pt-5">
              <p id={climateGroupId} className="text-xs font-semibold text-ink-secondary">
                Local Climate & Water Conditions
              </p>
              <div
                role="group"
                aria-labelledby={climateGroupId}
                className="mt-2.5 flex flex-wrap gap-2"
              >
                {CLIMATE_TAGS.map((tag) => {
                  const active = profile.climate_tags.includes(tag.value);
                  return (
                    <button
                      key={tag.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onToggleClimate(tag.value)}
                      className="clinical-chip"
                    >
                      {tag.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

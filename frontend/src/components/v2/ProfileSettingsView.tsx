"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Activity,
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  LogOut,
  Save,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  User,
} from "lucide-react";
import {
  saveUserProfile,
  type AuthUser,
  type PatientProfileInput,
  type SleepPattern,
  type StressLevel,
} from "@/lib/api";
import { CLIMATE_TAGS, MONK_SWATCHES } from "@/lib/constants";
import { SkinTonePicker } from "./SkinTonePicker";
import { TagChipField } from "./TagChipField";

interface ProfileSettingsViewProps {
  user: AuthUser;
  profile: PatientProfileInput;
  weightUpdatedAt: string | null;
  isOnboarding?: boolean;
  onProfileSaved: (nextProfile: PatientProfileInput, nextWeightUpdatedAt: string) => void;
  onSignOut: () => void;
}

interface ProfileDraft {
  age: string;
  weight_kg: string;
  biological_sex: "male" | "female" | "other" | null;
  is_pregnant: boolean;
  is_lactating: boolean;
  sleep_hours: string;
  sleep_pattern: SleepPattern | null;
  stress_level: StressLevel | null;
  monk_skin_tone: number | null;
  fitzpatrick_tone: number | null;
  climate_tags: string[];
  drug_allergies: string[];
  ongoing_oral_meds: string[];
  systemic_conditions: string[];
  current_routine_actives: string[];
}

type ProfileFieldErrorKey =
  | "age"
  | "weight_kg"
  | "biological_sex"
  | "sleep_hours"
  | "sleep_pattern"
  | "stress_level"
  | "skin_tone";

const SLEEP_OPTIONS: { value: SleepPattern; label: string }[] = [
  { value: "regular", label: "Regular" },
  { value: "late_sleeper", label: "Late night" },
  { value: "night_shift", label: "Night shift" },
  { value: "irregular", label: "Irregular" },
];

const FITZ_ROMAN = ["", "I", "II", "III", "IV", "V", "VI"];

function ProfileSwitch({
  id,
  label,
  description,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  const descId = `${id}-desc`;
  return (
    <div className="clinical-well flex items-center justify-between gap-4 px-4 py-2.5">
      <div className="min-w-0">
        <label
          htmlFor={id}
          className="block cursor-pointer text-[13px] font-semibold text-ink"
        >
          {label}
        </label>
        <p id={descId} className="mt-0.5 text-xs text-ink-muted">
          {description}
        </p>
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-describedby={descId}
        onClick={() => onChange(!checked)}
        className="inline-flex h-11 w-[56px] shrink-0 cursor-pointer items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <span
          aria-hidden="true"
          className={`relative inline-flex h-7 w-12 items-center rounded-full border transition-[background-color,border-color] duration-[var(--duration-fast)] ease-[var(--ease-out)] ${
            checked
              ? "border-primary bg-primary"
              : "border-line-control bg-surface-muted"
          }`}
        >
          <span
            className={`inline-block h-5 w-5 rounded-full border bg-primary-fg shadow-xs transition-transform duration-[var(--duration-fast)] ease-[var(--ease-out)] ${
              checked
                ? "translate-x-[23px] border-transparent"
                : "translate-x-[3px] border-line-control"
            }`}
          />
        </span>
      </button>
    </div>
  );
}

function makeDraft(profile: PatientProfileInput, blank: boolean): ProfileDraft {
  if (blank) {
    return {
      age: "",
      weight_kg: "",
      biological_sex: null,
      is_pregnant: false,
      is_lactating: false,
      sleep_hours: "",
      sleep_pattern: null,
      stress_level: null,
      monk_skin_tone: null,
      fitzpatrick_tone: null,
      climate_tags: [],
      drug_allergies: [],
      ongoing_oral_meds: [],
      systemic_conditions: [],
      current_routine_actives: [],
    };
  }
  return {
    age: String(profile.age ?? ""),
    weight_kg: String(profile.weight_kg ?? ""),
    biological_sex: profile.biological_sex ?? null,
    is_pregnant: Boolean(profile.is_pregnant),
    is_lactating: Boolean(profile.is_lactating),
    sleep_hours: String(profile.sleep_hours ?? ""),
    sleep_pattern: profile.sleep_pattern ?? null,
    stress_level: profile.stress_level ?? null,
    monk_skin_tone: profile.monk_skin_tone ?? null,
    fitzpatrick_tone: profile.fitzpatrick_tone ?? null,
    climate_tags: profile.climate_tags ?? [],
    drug_allergies: profile.drug_allergies ?? [],
    ongoing_oral_meds: profile.ongoing_oral_meds ?? [],
    systemic_conditions: profile.systemic_conditions ?? [],
    current_routine_actives: profile.current_routine_actives ?? [],
  };
}

export function ProfileSettingsView({
  user,
  profile,
  weightUpdatedAt,
  isOnboarding = false,
  onProfileSaved,
  onSignOut,
}: ProfileSettingsViewProps) {
  const [draft, setDraft] = useState<ProfileDraft>(() => makeDraft(profile, isOnboarding));
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<ProfileFieldErrorKey, string>>
  >({});

  const statusRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setDraft(makeDraft(profile, isOnboarding));
    setFieldErrors({});
  }, [profile, isOnboarding]);

  const patch = (p: Partial<ProfileDraft>, clearKeys?: ProfileFieldErrorKey[]) => {
    setDraft((prev) => ({ ...prev, ...p }));
    setSavedBanner(false);
    setError(null);
    if (clearKeys?.length) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        for (const k of clearKeys) delete next[k];
        return next;
      });
    } else {
      setFieldErrors({});
    }
  };

  const toggleClimate = (tag: string) => {
    const exists = draft.climate_tags.includes(tag);
    patch({
      climate_tags: exists
        ? draft.climate_tags.filter((t) => t !== tag)
        : [...draft.climate_tags, tag],
    });
  };

  const handleSave = async () => {
    setError(null);
    setSavedBanner(false);
    setFieldErrors({});

    const ageNum = Number(draft.age);
    const weightNum = Number(draft.weight_kg);
    const sleepNum = Number(draft.sleep_hours);

    const nextErrors: Partial<Record<ProfileFieldErrorKey, string>> = {};
    let firstSummary: string | null = null;
    let focusElementId: string | null = null;

    if (!draft.age.trim() || !Number.isInteger(ageNum) || ageNum < 1 || ageNum > 120) {
      nextErrors.age = "Enter a whole number between 1 and 120.";
      firstSummary ??= "Please enter a valid whole-number age between 1 and 120 years.";
      focusElementId ??= "profile-age";
    }
    if (!draft.weight_kg.trim() || Number.isNaN(weightNum) || weightNum < 2.5 || weightNum > 300) {
      nextErrors.weight_kg = "Enter a weight between 2.5 and 300 kg.";
      firstSummary ??= "Please enter a valid weight between 2.5 and 300 kg.";
      focusElementId ??= "profile-weight";
    }
    if (!draft.biological_sex) {
      nextErrors.biological_sex = "Please select your biological sex.";
      firstSummary ??= "Please select your biological sex.";
    }
    if (draft.monk_skin_tone === null || draft.fitzpatrick_tone === null) {
      nextErrors.skin_tone = "Please select your skin tone and sun reaction.";
      firstSummary ??= "Please select your skin tone and sun reaction.";
    }
    if (!draft.sleep_hours.trim() || Number.isNaN(sleepNum) || sleepNum < 1 || sleepNum > 24) {
      nextErrors.sleep_hours = "Enter sleep hours between 1 and 24.";
      firstSummary ??= "Please enter average sleep hours between 1 and 24.";
      focusElementId ??= "profile-sleep-hours";
    }
    if (!draft.sleep_pattern) {
      nextErrors.sleep_pattern = "Please select your sleep pattern.";
      firstSummary ??= "Please select your sleep pattern.";
    }
    if (!draft.stress_level) {
      nextErrors.stress_level = "Please select your stress level.";
      firstSummary ??= "Please select your stress level.";
    }

    if (firstSummary) {
      setFieldErrors(nextErrors);
      setError(firstSummary);
      window.requestAnimationFrame(() => {
        if (focusElementId) {
          const el = document.getElementById(focusElementId);
          if (el instanceof HTMLElement) {
            el.focus();
            return;
          }
        }
        statusRef.current?.focus();
      });
      return;
    }

    const payload: PatientProfileInput = {
      age: ageNum,
      weight_kg: weightNum,
      biological_sex: draft.biological_sex!,
      is_pregnant: draft.biological_sex === "female" ? draft.is_pregnant : false,
      is_lactating: draft.biological_sex === "female" ? draft.is_lactating : false,
      sleep_hours: sleepNum,
      sleep_pattern: draft.sleep_pattern!,
      stress_level: draft.stress_level!,
      monk_skin_tone: draft.monk_skin_tone!,
      fitzpatrick_tone: draft.fitzpatrick_tone!,
      climate_tags: draft.climate_tags,
      drug_allergies: draft.drug_allergies,
      ongoing_oral_meds: draft.ongoing_oral_meds,
      systemic_conditions: draft.systemic_conditions,
      current_routine_actives: draft.current_routine_actives,
    };

    setSaving(true);
    try {
      const res = await saveUserProfile(payload);
      onProfileSaved(res.profile, res.weight_updated_at);
      setSavedBanner(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save profile.");
      window.requestAnimationFrame(() => statusRef.current?.focus());
    } finally {
      setSaving(false);
    }
  };

  const formattedWeightDate =
    !isOnboarding && weightUpdatedAt
      ? new Date(weightUpdatedAt).toLocaleDateString("en-IN", {
          day: "numeric",
          month: "short",
          year: "numeric",
        })
      : null;

  // Live baseline summary state for the Active Safety Profile rail
  const parsedAge = draft.age.trim() ? Number(draft.age) : NaN;
  const ageReady = Number.isInteger(parsedAge) && parsedAge >= 1 && parsedAge <= 120;
  const parsedWeight = draft.weight_kg.trim() ? Number(draft.weight_kg) : NaN;
  const weightReady = !Number.isNaN(parsedWeight) && parsedWeight >= 2.5 && parsedWeight <= 300;
  const parsedSleep = draft.sleep_hours.trim() ? Number(draft.sleep_hours) : NaN;
  const sleepReady = !Number.isNaN(parsedSleep) && parsedSleep >= 1 && parsedSleep <= 24;

  const sexReady = draft.biological_sex !== null;
  const toneReady = draft.monk_skin_tone !== null && draft.fitzpatrick_tone !== null;
  const habitsReady = sleepReady && draft.sleep_pattern !== null && draft.stress_level !== null;

  const sectionChecks = [
    ageReady && weightReady,
    sexReady,
    toneReady,
    habitsReady,
  ];
  const readySections = sectionChecks.filter(Boolean).length;
  const barWidthPct = Math.max(Math.round((readySections / sectionChecks.length) * 100), 8);

  const selectedSwatch = draft.monk_skin_tone
    ? MONK_SWATCHES.find((sw) => sw.tone === draft.monk_skin_tone) ?? null
    : null;

  const reproductiveGuardActive =
    draft.biological_sex === "female" && (draft.is_pregnant || draft.is_lactating);
  const pediatricRuleActive = ageReady && parsedAge < 18;
  const allergyCount = draft.drug_allergies.length;
  const activeCount = draft.current_routine_actives.length;
  const oralMedCount = draft.ongoing_oral_meds.length;
  const systemicCount = draft.systemic_conditions.length;
  const conflictItemsCount = allergyCount + oralMedCount + activeCount;

  return (
    <div className="clinical-studio-container space-y-6">
      {isOnboarding && (
        <div className="clinical-alert clinical-alert-info flex items-start gap-3">
          <Sparkles
            className="mt-0.5 h-4 w-4 shrink-0 text-primary-text"
            aria-hidden="true"
          />
          <div>
            <p className="text-[13px] font-semibold">
              Step 2 of 2 · Complete your baseline health profile
            </p>
            <p className="mt-0.5 text-xs leading-relaxed">
              Welcome, {user.full_name.split(" ")[0]}! Enter your age, weight, skin tone, and health details once so Nidaan-Rx can personalize every skin assessment and safety check accurately.
            </p>
          </div>
        </div>
      )}

      {/* Wide Studio Header Banner */}
      <header className="clinical-hero-panel p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 sm:items-center">
            <div
              aria-hidden="true"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-well bg-primary text-base font-bold text-primary-fg shadow-xs"
            >
              {user.full_name.trim().slice(0, 2).toUpperCase() || "NR"}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-heading text-[26px] font-bold leading-[1.2] tracking-[-0.025em] text-ink sm:text-[30px]">
                  {isOnboarding ? "Set Up Your Health Profile" : "Health Profile"}
                </h1>
                {formattedWeightDate && (
                  <span className="clinical-badge clinical-badge-info">
                    <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Weight updated {formattedWeightDate}</span>
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm text-ink-secondary">
                {user.full_name} · {user.username ? `@${user.username} · ` : ""}
                {user.email}
              </p>
              <p className="mt-0.5 text-xs text-ink-muted">
                {isOnboarding
                  ? "Required once after sign up — no preset values are filled in."
                  : "Saved once and automatically applied to every new skin assessment."}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={`clinical-badge tabular-nums ${
                readySections === sectionChecks.length
                  ? "clinical-badge-success"
                  : "clinical-badge-warning"
              }`}
            >
              {readySections === sectionChecks.length
                ? "Baseline Complete"
                : `${readySections} of ${sectionChecks.length} completed`}
            </span>
            <button
              type="button"
              onClick={onSignOut}
              className="clinical-btn clinical-btn-danger-soft text-xs"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Asymmetric 12-Col Split Studio */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left: Structured Clinical Bento Form Sections */}
        <div className="space-y-6 lg:col-span-8">
          {/* Section 1: Identity & Vitals */}
          <section
            aria-labelledby="profile-identity-heading"
            className="clinical-bento space-y-5 p-6 sm:p-7"
          >
            <div className="flex items-center gap-3">
              <div className="upload-slot flex h-10 w-10 shrink-0 items-center justify-center rounded-well">
                <User className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2
                  id="profile-identity-heading"
                  className="font-heading text-[17px] font-bold leading-[1.35] tracking-[-0.015em] text-ink"
                >
                  Identity & Vitals
                </h2>
                <p className="text-xs text-ink-secondary">
                  Used for weight-based dosing checks and age-appropriate care.
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-12">
              <div className="sm:col-span-3">
                <label
                  htmlFor="profile-age"
                  className="block text-xs font-semibold text-ink-secondary"
                >
                  Age (1–120 yrs) *
                </label>
                <input
                  id="profile-age"
                  type="number"
                  required
                  min={1}
                  max={120}
                  step={1}
                  placeholder="e.g. 24"
                  value={draft.age}
                  onChange={(e) => patch({ age: e.target.value }, ["age"])}
                  aria-invalid={Boolean(fieldErrors.age)}
                  aria-describedby="profile-age-feedback"
                  className={`clinical-input mt-1.5 font-mono font-semibold tabular-nums ${
                    fieldErrors.age ? "border-danger" : ""
                  }`}
                />
                <p
                  id="profile-age-feedback"
                  className={`mt-1.5 min-h-[18px] text-xs ${
                    fieldErrors.age ? "font-medium text-danger-text" : "text-ink-muted"
                  }`}
                >
                  {fieldErrors.age ?? "Whole years, 1–120"}
                </p>
              </div>

              <div className="sm:col-span-3">
                <label
                  htmlFor="profile-weight"
                  className="block text-xs font-semibold text-ink-secondary"
                >
                  Weight (2.5–300 kg) *
                </label>
                <input
                  id="profile-weight"
                  type="number"
                  required
                  min={2.5}
                  max={300}
                  step="0.5"
                  placeholder="e.g. 62"
                  value={draft.weight_kg}
                  onChange={(e) => patch({ weight_kg: e.target.value }, ["weight_kg"])}
                  aria-invalid={Boolean(fieldErrors.weight_kg)}
                  aria-describedby="profile-weight-feedback"
                  className={`clinical-input mt-1.5 font-mono font-semibold tabular-nums ${
                    fieldErrors.weight_kg ? "border-danger" : ""
                  }`}
                />
                <p
                  id="profile-weight-feedback"
                  className={`mt-1.5 min-h-[18px] text-xs ${
                    fieldErrors.weight_kg ? "font-medium text-danger-text" : "text-ink-muted"
                  }`}
                >
                  {fieldErrors.weight_kg ?? "Used for dosing safety"}
                </p>
              </div>

              <fieldset className="min-w-0 sm:col-span-6">
                <legend className="block text-xs font-semibold text-ink-secondary">
                  Biological Sex *
                </legend>
                <div
                  aria-describedby={
                    fieldErrors.biological_sex ? "profile-sex-error" : undefined
                  }
                  className="clinical-segment mt-1.5 grid w-full grid-cols-3"
                >
                  {(["male", "female", "other"] as const).map((sex) => {
                    const active = draft.biological_sex === sex;
                    return (
                      <button
                        key={sex}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          patch(
                            {
                              biological_sex: sex,
                              ...(sex !== "female"
                                ? { is_pregnant: false, is_lactating: false }
                                : {}),
                            },
                            ["biological_sex"]
                          )
                        }
                        className={`clinical-segment-item w-full capitalize ${
                          active ? "is-active" : ""
                        }`}
                      >
                        {sex}
                      </button>
                    );
                  })}
                </div>
                <p
                  id="profile-sex-error"
                  className={`mt-1.5 min-h-[18px] text-xs ${
                    fieldErrors.biological_sex
                      ? "font-medium text-danger-text"
                      : "text-ink-muted"
                  }`}
                >
                  {fieldErrors.biological_sex ?? "Includes pregnancy & nursing safeguards"}
                </p>
              </fieldset>
            </div>

            {draft.biological_sex === "female" && (
              <div className="grid gap-3 sm:grid-cols-2">
                <ProfileSwitch
                  id="profile-pregnant"
                  label="Currently pregnant"
                  description="Avoids retinoids and treatments unsafe during pregnancy."
                  checked={draft.is_pregnant}
                  onChange={(is_pregnant) => patch({ is_pregnant })}
                />
                <ProfileSwitch
                  id="profile-lactating"
                  label="Currently breastfeeding"
                  description="Filters medicines that should be avoided while nursing."
                  checked={draft.is_lactating}
                  onChange={(is_lactating) => patch({ is_lactating })}
                />
              </div>
            )}
          </section>

          {/* Section 2: Skin & Fitzpatrick Baseline */}
          <div
            id="profile-skin-baseline"
            aria-describedby={fieldErrors.skin_tone ? "profile-form-status" : undefined}
          >
            <SkinTonePicker
              monkTone={draft.monk_skin_tone}
              fitzpatrickTone={draft.fitzpatrick_tone}
              onChangeMonk={(monk_skin_tone) => patch({ monk_skin_tone }, ["skin_tone"])}
              onChangeFitzpatrick={(fitzpatrick_tone) =>
                patch({ fitzpatrick_tone }, ["skin_tone"])
              }
            />
          </div>

          {/* Section 3: Clinical Safety Flags */}
          <section
            aria-labelledby="profile-safety-heading"
            className="clinical-bento space-y-5 p-6 sm:p-7"
          >
            <div className="flex items-center gap-3">
              <div className="upload-slot flex h-10 w-10 shrink-0 items-center justify-center rounded-well">
                <ShieldAlert className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2
                  id="profile-safety-heading"
                  className="font-heading text-[17px] font-bold leading-[1.35] tracking-[-0.015em] text-ink"
                >
                  Clinical Safety Flags
                </h2>
                <p className="text-xs text-ink-secondary">
                  Optional — automatically screens for drug allergies, medicine interactions, and active skincare ingredients.
                </p>
              </div>
            </div>

            <TagChipField
              label="Drug Allergies"
              hint="Blocks matching medicines and related drug classes."
              values={draft.drug_allergies}
              presets={[]}
              placeholder="Type allergy & press Enter (leave blank if none)"
              onChange={(drug_allergies) => patch({ drug_allergies })}
            />
            <TagChipField
              label="Ongoing Oral Medicines"
              hint="Checked for medicine-to-medicine interactions."
              values={draft.ongoing_oral_meds}
              presets={[]}
              placeholder="Type oral medicine & press Enter (leave blank if none)"
              onChange={(ongoing_oral_meds) => patch({ ongoing_oral_meds })}
            />
            <TagChipField
              label="Long-Term Conditions"
              hint="e.g., diabetes, thyroid, kidney or liver disease."
              values={draft.systemic_conditions}
              presets={[]}
              placeholder="Type condition & press Enter (leave blank if none)"
              onChange={(systemic_conditions) => patch({ systemic_conditions })}
            />
            <TagChipField
              label="Current Skincare Actives"
              hint="Prevents duplicate actives or harsh barrier irritation."
              values={draft.current_routine_actives}
              presets={[]}
              placeholder="Type active ingredient & press Enter (leave blank if none)"
              onChange={(current_routine_actives) => patch({ current_routine_actives })}
            />
          </section>

          {/* Section 4: Environment & Habits */}
          <section
            aria-labelledby="profile-habits-heading"
            className="clinical-bento space-y-5 p-6 sm:p-7"
          >
            <div className="flex items-center gap-3">
              <div className="upload-slot flex h-10 w-10 shrink-0 items-center justify-center rounded-well">
                <Activity className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <h2
                  id="profile-habits-heading"
                  className="font-heading text-[17px] font-bold leading-[1.35] tracking-[-0.015em] text-ink"
                >
                  Environment & Habits
                </h2>
                <p className="text-xs text-ink-secondary">
                  Helps account for sleep schedule, stress, and local climate or water.
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-12">
              <div className="sm:col-span-3">
                <label
                  htmlFor="profile-sleep-hours"
                  className="block text-xs font-semibold text-ink-secondary"
                >
                  Sleep (1–24 hrs) *
                </label>
                <input
                  id="profile-sleep-hours"
                  type="number"
                  required
                  min={1}
                  max={24}
                  step="0.5"
                  placeholder="e.g. 7"
                  value={draft.sleep_hours}
                  onChange={(e) => patch({ sleep_hours: e.target.value }, ["sleep_hours"])}
                  aria-invalid={Boolean(fieldErrors.sleep_hours)}
                  aria-describedby="profile-sleep-feedback"
                  className={`clinical-input mt-1.5 font-mono font-semibold tabular-nums ${
                    fieldErrors.sleep_hours ? "border-danger" : ""
                  }`}
                />
                <p
                  id="profile-sleep-feedback"
                  className={`mt-1.5 min-h-[18px] text-xs ${
                    fieldErrors.sleep_hours ? "font-medium text-danger-text" : "text-ink-muted"
                  }`}
                >
                  {fieldErrors.sleep_hours ?? "Average hrs per night"}
                </p>
              </div>

              <fieldset className="min-w-0 sm:col-span-5">
                <legend className="block text-xs font-semibold text-ink-secondary">
                  Sleep Pattern *
                </legend>
                <div
                  aria-describedby={
                    fieldErrors.sleep_pattern ? "profile-sleep-pattern-error" : undefined
                  }
                  className="clinical-segment mt-1.5 grid w-full grid-cols-2"
                >
                  {SLEEP_OPTIONS.map((opt) => {
                    const active = draft.sleep_pattern === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        aria-pressed={active}
                        onClick={() => patch({ sleep_pattern: opt.value }, ["sleep_pattern"])}
                        className={`clinical-segment-item w-full ${
                          active ? "is-active" : ""
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
                <p
                  id="profile-sleep-pattern-error"
                  className={`mt-1.5 min-h-[18px] text-xs ${
                    fieldErrors.sleep_pattern
                      ? "font-medium text-danger-text"
                      : "text-ink-muted"
                  }`}
                >
                  {fieldErrors.sleep_pattern ?? "Typical bedtime schedule"}
                </p>
              </fieldset>

              <fieldset className="min-w-0 sm:col-span-4">
                <legend className="block text-xs font-semibold text-ink-secondary">
                  Stress Level *
                </legend>
                <div
                  aria-describedby={
                    fieldErrors.stress_level ? "profile-stress-error" : undefined
                  }
                  className="clinical-segment mt-1.5 grid w-full grid-cols-3"
                >
                  {(["low", "moderate", "high"] as StressLevel[]).map((lvl) => {
                    const active = draft.stress_level === lvl;
                    return (
                      <button
                        key={lvl}
                        type="button"
                        aria-label={lvl === "moderate" ? "Moderate stress" : `${lvl} stress`}
                        aria-pressed={active}
                        onClick={() => patch({ stress_level: lvl }, ["stress_level"])}
                        className={`clinical-segment-item w-full capitalize ${
                          active ? "is-active" : ""
                        }`}
                      >
                        {lvl === "moderate" ? "Med" : lvl}
                      </button>
                    );
                  })}
                </div>
                <p
                  id="profile-stress-error"
                  className={`mt-1.5 min-h-[18px] text-xs ${
                    fieldErrors.stress_level
                      ? "font-medium text-danger-text"
                      : "text-ink-muted"
                  }`}
                >
                  {fieldErrors.stress_level ?? "Recent 2-week stress"}
                </p>
              </fieldset>
            </div>

            <fieldset className="min-w-0 border-t border-line pt-5">
              <legend className="text-xs font-semibold text-ink-secondary">
                Local Climate & Water (optional)
              </legend>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {CLIMATE_TAGS.map((tag) => {
                  const active = draft.climate_tags.includes(tag.value);
                  return (
                    <button
                      key={tag.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => toggleClimate(tag.value)}
                      className={`clinical-chip ${active ? "is-active" : ""}`}
                    >
                      {tag.label}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          </section>
        </div>

        {/* Right: Sticky Active Safety Profile Rail */}
        <aside
          aria-labelledby="safety-vault-preview-heading"
          className="clinical-telemetry-rail space-y-4 p-5 sm:p-6 lg:sticky lg:top-24 lg:col-span-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2
                id="safety-vault-preview-heading"
                className="font-heading text-[17px] font-bold leading-[1.3] tracking-[-0.015em] text-ink"
              >
                Active Safety Profile
              </h2>
              <p className="mt-0.5 text-xs text-ink-secondary">
                Protections active for your assessments
              </p>
            </div>
            <span
              className={`clinical-badge tabular-nums ${
                readySections === sectionChecks.length
                  ? "clinical-badge-success"
                  : "clinical-badge-info"
              }`}
            >
              {readySections === sectionChecks.length
                ? "Baseline Complete"
                : `${readySections} of ${sectionChecks.length}`}
            </span>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-ink-secondary">Profile setup progress</span>
              <span className="font-mono font-semibold text-ink tabular-nums">
                {readySections} of {sectionChecks.length} completed
              </span>
            </div>
            <div className="clinical-meter-track">
              <div
                className={`clinical-meter-fill ${
                  readySections === sectionChecks.length ? "clinical-meter-fill-success" : ""
                }`}
                style={{ width: `${barWidthPct}%` }}
              />
            </div>
          </div>

          {/* Clean Baseline Summary Tiles */}
          <div className="grid grid-cols-2 gap-2.5">
            <div
              className={`clinical-kpi-card ${
                weightReady ? "clinical-kpi-card-success" : "clinical-kpi-card-warning"
              }`}
            >
              <p className="text-xs font-medium text-ink-muted">Dosing Weight</p>
              <p className="mt-1 font-mono text-base font-bold text-ink tabular-nums">
                {weightReady ? `${parsedWeight} kg` : "Not set"}
              </p>
              <p className="mt-0.5 text-xs text-ink-secondary">
                {pediatricRuleActive
                  ? "Pediatric limits"
                  : ageReady
                  ? "Adult dosing range"
                  : "Add age & weight"}
              </p>
            </div>

            <div
              className={`clinical-kpi-card ${
                toneReady ? "clinical-kpi-card-success" : "clinical-kpi-card-warning"
              }`}
            >
              <p className="text-xs font-medium text-ink-muted">Skin Baseline</p>
              <div className="mt-1 flex items-center gap-1.5">
                {selectedSwatch && (
                  <span
                    aria-hidden="true"
                    style={{ backgroundColor: selectedSwatch.hex }}
                    className="inline-block h-3.5 w-3.5 shrink-0 rounded-full border border-line-strong"
                  />
                )}
                <p className="truncate font-mono text-base font-bold text-ink tabular-nums">
                  {toneReady ? `Tone ${draft.monk_skin_tone}` : "Not set"}
                </p>
              </div>
              <p className="mt-0.5 text-xs text-ink-secondary">
                {toneReady
                  ? `Sun Type ${FITZ_ROMAN[draft.fitzpatrick_tone ?? 4]}`
                  : "Choose skin tone"}
              </p>
            </div>
          </div>

          {/* Plain-Language Protections Summary */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-ink-secondary">
              Active Safeguards
            </p>

            <div className="clinical-well space-y-1.5 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-ink">
                  Pregnancy & nursing precautions
                </span>
                <span
                  className={`clinical-badge ${
                    reproductiveGuardActive
                      ? "clinical-badge-warning"
                      : systemicCount > 0
                      ? "clinical-badge-info"
                      : "clinical-badge-neutral"
                  }`}
                >
                  {reproductiveGuardActive
                    ? draft.is_pregnant && draft.is_lactating
                      ? "Both Active"
                      : draft.is_pregnant
                      ? "Pregnant"
                      : "Nursing"
                    : systemicCount > 0
                    ? `${systemicCount} condition${systemicCount === 1 ? "" : "s"}`
                    : "Ready"}
                </span>
              </div>
              <p className="text-xs leading-snug text-ink-muted">
                {reproductiveGuardActive
                  ? "Screens out retinoids and treatments unsafe during pregnancy or nursing."
                  : systemicCount > 0
                  ? `Checking care options against ${draft.systemic_conditions.slice(0, 2).join(", ")}.`
                  : "Applies pregnancy, nursing, and health condition precautions automatically."}
              </p>
            </div>

            <div className="clinical-well space-y-1.5 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-ink">
                  Weight-based dosing
                </span>
                <span
                  className={`clinical-badge tabular-nums ${
                    weightReady ? "clinical-badge-success" : "clinical-badge-neutral"
                  }`}
                >
                  {weightReady ? `${parsedWeight} kg` : "Needed"}
                </span>
              </div>
              <p className="text-xs leading-snug text-ink-muted">
                {weightReady
                  ? pediatricRuleActive
                    ? `Applies pediatric age and ${parsedWeight} kg dosing limits.`
                    : `Applies safe adult dosing limits for ${parsedWeight} kg.`
                  : "Add your weight to enable personalized dosing checks."}
              </p>
            </div>

            <div className="clinical-well space-y-1.5 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-ink">
                  Medication interaction checks
                </span>
                <span
                  className={`clinical-badge tabular-nums ${
                    allergyCount > 0
                      ? "clinical-badge-danger"
                      : conflictItemsCount > 0
                      ? "clinical-badge-warning"
                      : "clinical-badge-success"
                  }`}
                >
                  {conflictItemsCount > 0
                    ? `${conflictItemsCount} Listed`
                    : "No Conflicts"}
                </span>
              </div>
              <p className="text-xs leading-snug text-ink-muted">
                {allergyCount > 0 || oralMedCount > 0
                  ? `Screening ${allergyCount} allerg${allergyCount === 1 ? "y" : "ies"} and ${oralMedCount} oral medicine${oralMedCount === 1 ? "" : "s"}${
                      activeCount > 0
                        ? `, plus ${activeCount} skincare active${activeCount === 1 ? "" : "s"}`
                        : ""
                    }.`
                  : activeCount > 0
                  ? `Checking ${activeCount} current skincare active${activeCount === 1 ? "" : "s"} to avoid irritation.`
                  : "Add any allergies, oral medicines, or actives to check for conflicts."}
              </p>
            </div>

            <div className="clinical-well space-y-1.5 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-ink">
                  Skin tone calibration
                </span>
                <span
                  className={`clinical-badge ${
                    toneReady && habitsReady
                      ? "clinical-badge-info"
                      : "clinical-badge-neutral"
                  }`}
                >
                  {toneReady ? `Tone ${draft.monk_skin_tone}` : "Needed"}
                </span>
              </div>
              <p className="text-xs leading-snug text-ink-muted">
                {toneReady
                  ? `Calibrated for Monk tone ${draft.monk_skin_tone}${
                      draft.climate_tags.length > 0
                        ? ` with ${draft.climate_tags.length} climate factor${draft.climate_tags.length === 1 ? "" : "s"}`
                        : ""
                    }.`
                  : "Select your skin tone and sun reaction for accurate visual care."}
              </p>
            </div>
          </div>

          {/* Primary Save CTA & Non-Shifting Status Region inside the Sticky Rail */}
          <div className="space-y-3 border-t border-line pt-4">
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="clinical-btn clinical-btn-primary w-full"
            >
              {saving ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : isOnboarding ? (
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Save className="h-4 w-4" aria-hidden="true" />
              )}
              <span>
                {saving
                  ? "Saving..."
                  : isOnboarding
                  ? "Save & Continue to Assessment"
                  : "Save Health Profile"}
              </span>
            </button>

            <div
              id="profile-form-status"
              ref={statusRef}
              tabIndex={-1}
              role={error ? "alert" : "status"}
              aria-live={error ? "assertive" : "polite"}
              className="min-h-[56px] focus-visible:outline-2 focus-visible:outline-ring"
            >
              {error ? (
                <div className="clinical-alert clinical-alert-danger flex items-start gap-2.5 text-xs font-medium">
                  <AlertCircle
                    className="mt-0.5 h-4 w-4 shrink-0 text-danger-text"
                    aria-hidden="true"
                  />
                  <span>{error}</span>
                </div>
              ) : savedBanner ? (
                <div className="clinical-alert clinical-alert-success flex items-center gap-2.5 text-xs font-semibold">
                  <CheckCircle2
                    className="h-4 w-4 shrink-0 text-success-text"
                    aria-hidden="true"
                  />
                  <span>
                    Profile saved — your next skin assessment is automatically pre-filled.
                  </span>
                </div>
              ) : (
                <div className="clinical-well flex min-h-[52px] items-center px-3.5 py-2.5 text-xs text-ink-muted">
                  Changes save to your account and auto-fill every future skin assessment.
                </div>
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}

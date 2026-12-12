"use client";

import React, { useId } from "react";
import { Info, MapPin, ShieldAlert, ShieldCheck } from "lucide-react";
import type { AnatomicalSite, CaseContextInput } from "@/lib/api";
import { ANATOMICAL_SITES } from "@/lib/constants";
import { ClinicalSwitch } from "./ClinicalSwitch";

interface LocationSymptomsCardProps {
  caseCtx: CaseContextInput;
  onUpdateCase: (patch: Partial<CaseContextInput>) => void;
}

const SITE_GROUPS: Array<{ title: string; values: AnatomicalSite[] }> = [
  {
    title: "Head & Facial",
    values: ["face", "eyelids", "lips_mucosa", "scalp", "beard"],
  },
  {
    title: "Torso & Skin Folds",
    values: ["trunk", "underarms", "groin"],
  },
  {
    title: "Limbs, Nails & Widespread",
    values: ["arms_legs", "hands_feet", "nails", "generalized"],
  },
];

const SITE_LABEL_MAP = new Map<AnatomicalSite, string>(
  ANATOMICAL_SITES.map((s) => [s.value, s.label])
);

function severityLabel(val: number): string {
  if (val === 0) return "None";
  if (val <= 3) return "Mild";
  if (val <= 6) return "Moderate";
  return "Severe";
}

function getSiteRuleNotice(site: AnatomicalSite): {
  tone: "danger" | "warning" | "info" | "neutral";
  title: string;
  body: string;
} {
  const label = SITE_LABEL_MAP.get(site) ?? site;
  if (site === "eyelids" || site === "lips_mucosa") {
    return {
      tone: "danger",
      title: `Gate 10 Ultra-Delicate Guard (${label})`,
      body: "Blocks all topical steroids and non-ophthalmic creams/gels to protect ocular and mucosal tissue.",
    };
  }
  if (site === "face" || site === "groin" || site === "underarms") {
    const foldText =
      site === "groin" || site === "underarms"
        ? " and blocks harsh irritants in occluded skin folds"
        : "";
    return {
      tone: "warning",
      title: `Gate 10 Delicate-Skin Guard (${label})`,
      body: `Blocks moderate, potent, and super-potent steroids${foldText} to prevent skin thinning.`,
    };
  }
  if (site === "scalp" || site === "beard") {
    return {
      tone: "info",
      title: `Gate 10 Hair-Bearing Vehicle Rule (${label})`,
      body: "Filters recommendations to hair-compatible vehicles (shampoo, lotion, foam, gel, or solution).",
    };
  }
  return {
    tone: "neutral",
    title: `Gate 10 Site Clearance (${label})`,
    body:
      site === "generalized"
        ? "Widespread involvement flagged — topical potency ceilings and systemic dermatology escalation checked."
        : "Standard site potency and formulation safety rules apply for this body region.",
  };
}

export function LocationSymptomsCard({
  caseCtx,
  onUpdateCase,
}: LocationSymptomsCardProps) {
  const headingId = useId();
  const scalingLabelId = useId();
  const barrierLabelId = useId();

  const activeSite = caseCtx.anatomical_site;
  const isGeneralized = activeSite === "generalized";
  const siteRule = getSiteRuleNotice(activeSite);

  const handleSvgKeyDown = (
    e: React.KeyboardEvent<SVGGElement>,
    site: AnatomicalSite
  ) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onUpdateCase({ anatomical_site: site });
    }
  };

  const zoneActive = (site: AnatomicalSite) => isGeneralized || activeSite === site;

  return (
    <section aria-labelledby={headingId} className="clinical-bento space-y-6 p-5 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3.5">
          <div className="upload-slot flex h-10 w-10 shrink-0 items-center justify-center rounded-well">
            <MapPin className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 id={headingId} className="text-[17px] font-bold tracking-tight text-ink">
              Anatomical Site & Symptoms
            </h2>
            <p className="mt-0.5 text-[13px] text-ink-secondary">
              Tap the body map or a grouped zone to arm Gate-10 steroid potency & vehicle safeguards.
            </p>
          </div>
        </div>

        <span className="clinical-badge clinical-badge-info">
          Selected: {SITE_LABEL_MAP.get(activeSite) ?? activeSite}
        </span>
      </div>

      {/* Interactive SVG Silhouette + Grouped 12-Site Selector */}
      <div className="grid gap-5 sm:grid-cols-12 sm:items-start">
        <div className="clinical-well flex flex-col items-center p-2.5 sm:col-span-6">
          <svg
            viewBox="0 0 280 320"
            role="img"
            aria-label="Interactive anatomical body region selector"
            className="h-auto w-full max-w-[276px] select-none"
          >
            {/* Non-interactive anatomical silhouette backdrop */}
            <g className="body-zone-silhouette">
              <ellipse cx="80" cy="36" rx="20" ry="24" />
              <path d="M72 58 L88 58 L90 70 L70 70 Z" />
              <path d="M52 72 Q80 66 108 72 L124 158 L112 162 L102 104 L98 182 L84 182 L82 254 L60 254 L62 182 L48 104 L38 162 L26 158 Z" />
            </g>

            {/* Face (Head region) */}
            <g
              role="button"
              tabIndex={0}
              aria-pressed={activeSite === "face"}
              aria-label="Select Face"
              onClick={() => onUpdateCase({ anatomical_site: "face" })}
              onKeyDown={(e) => handleSvgKeyDown(e, "face")}
              className="body-zone-path"
              data-active={zoneActive("face") ? "true" : undefined}
            >
              <rect x="53" y="10" width="54" height="54" rx="10" fill="transparent" stroke="none" />
              <ellipse cx="80" cy="38" rx="14" ry="17" />
            </g>

            {/* Underarms (Axillae) */}
            <g
              role="button"
              tabIndex={0}
              aria-pressed={activeSite === "underarms"}
              aria-label="Select Underarms"
              onClick={() => onUpdateCase({ anatomical_site: "underarms" })}
              onKeyDown={(e) => handleSvgKeyDown(e, "underarms")}
              className="body-zone-path"
              data-active={zoneActive("underarms") ? "true" : undefined}
            >
              <rect x="2" y="54" width="52" height="52" rx="8" fill="transparent" stroke="none" />
              <ellipse cx="52" cy="88" rx="7" ry="10" />
              <ellipse cx="108" cy="88" rx="7" ry="10" />
              <line x1="26" y1="71" x2="46" y2="85" strokeDasharray="2 2" />
              <text
                x="6"
                y="67"
                fontSize="9.5"
                fontWeight="600"
                fill="currentColor"
                stroke="none"
                className="fill-[var(--s-ink-secondary)]"
              >
                Axilla
              </text>
            </g>

            {/* Trunk (Chest & Back) */}
            <g
              role="button"
              tabIndex={0}
              aria-pressed={activeSite === "trunk"}
              aria-label="Select Chest or back"
              onClick={() => onUpdateCase({ anatomical_site: "trunk" })}
              onKeyDown={(e) => handleSvgKeyDown(e, "trunk")}
              className="body-zone-path"
              data-active={zoneActive("trunk") ? "true" : undefined}
            >
              <rect x="54" y="72" width="52" height="72" rx="8" fill="transparent" stroke="none" />
              <path d="M60 76 L100 76 L96 140 L64 140 Z" />
            </g>

            {/* Groin */}
            <g
              role="button"
              tabIndex={0}
              aria-pressed={activeSite === "groin"}
              aria-label="Select Groin"
              onClick={() => onUpdateCase({ anatomical_site: "groin" })}
              onKeyDown={(e) => handleSvgKeyDown(e, "groin")}
              className="body-zone-path"
              data-active={zoneActive("groin") ? "true" : undefined}
            >
              <rect x="54" y="148" width="52" height="52" rx="8" fill="transparent" stroke="none" />
              <path d="M63 146 L97 146 L86 180 L74 180 Z" />
            </g>

            {/* Arms & Legs */}
            <g
              role="button"
              tabIndex={0}
              aria-pressed={activeSite === "arms_legs"}
              aria-label="Select Arms or legs"
              onClick={() => onUpdateCase({ anatomical_site: "arms_legs" })}
              onKeyDown={(e) => handleSvgKeyDown(e, "arms_legs")}
              className="body-zone-path"
              data-active={zoneActive("arms_legs") ? "true" : undefined}
            >
              <rect x="44" y="202" width="72" height="56" rx="8" fill="transparent" stroke="none" />
              <path d="M38 96 L46 98 L38 156 L29 154 Z" />
              <path d="M114 98 L122 96 L131 154 L122 156 Z" />
              <path d="M60 192 L76 192 L75 250 L62 250 Z" />
              <path d="M84 192 L100 192 L98 250 L85 250 Z" />
            </g>

            {/* Hands & Feet */}
            <g
              role="button"
              tabIndex={0}
              aria-pressed={activeSite === "hands_feet"}
              aria-label="Select Hands or feet"
              onClick={() => onUpdateCase({ anatomical_site: "hands_feet" })}
              onKeyDown={(e) => handleSvgKeyDown(e, "hands_feet")}
              className="body-zone-path"
              data-active={zoneActive("hands_feet") ? "true" : undefined}
            >
              <rect x="38" y="260" width="84" height="52" rx="8" fill="transparent" stroke="none" />
              <rect x="24" y="162" width="14" height="18" rx="5" />
              <rect x="122" y="162" width="14" height="18" rx="5" />
              <rect x="57" y="262" width="18" height="28" rx="6" />
              <rect x="85" y="262" width="18" height="28" rx="6" />
            </g>

            {/* Right Precision Callout Zones (>= 52px tall each -> >= 44px rendered) */}
            <g
              role="button"
              tabIndex={0}
              aria-pressed={activeSite === "scalp"}
              aria-label="Select Scalp"
              onClick={() => onUpdateCase({ anatomical_site: "scalp" })}
              onKeyDown={(e) => handleSvgKeyDown(e, "scalp")}
              className="body-zone-path"
              data-active={zoneActive("scalp") ? "true" : undefined}
            >
              <rect x="166" y="8" width="106" height="52" rx="10" />
              <path d="M180 34 Q190 22 200 34" fill="none" />
              <text
                x="208"
                y="38"
                fontSize="11"
                fontWeight="600"
                stroke="none"
                className="fill-[var(--s-ink)]"
              >
                Scalp
              </text>
            </g>

            <g
              role="button"
              tabIndex={0}
              aria-pressed={activeSite === "eyelids"}
              aria-label="Select Eyelids"
              onClick={() => onUpdateCase({ anatomical_site: "eyelids" })}
              onKeyDown={(e) => handleSvgKeyDown(e, "eyelids")}
              className="body-zone-path"
              data-active={zoneActive("eyelids") ? "true" : undefined}
            >
              <rect x="166" y="68" width="106" height="52" rx="10" />
              <path d="M178 94 Q190 85 202 94 Q190 102 178 94 Z" fill="none" />
              <text
                x="208"
                y="98"
                fontSize="11"
                fontWeight="600"
                stroke="none"
                className="fill-[var(--s-ink)]"
              >
                Eyelids
              </text>
            </g>

            <g
              role="button"
              tabIndex={0}
              aria-pressed={activeSite === "lips_mucosa"}
              aria-label="Select Lips or mouth lining"
              onClick={() => onUpdateCase({ anatomical_site: "lips_mucosa" })}
              onKeyDown={(e) => handleSvgKeyDown(e, "lips_mucosa")}
              className="body-zone-path"
              data-active={zoneActive("lips_mucosa") ? "true" : undefined}
            >
              <rect x="166" y="128" width="106" height="52" rx="10" />
              <path d="M178 154 Q184 148 190 152 Q196 148 202 154 Q190 161 178 154 Z" fill="none" />
              <text
                x="208"
                y="158"
                fontSize="11"
                fontWeight="600"
                stroke="none"
                className="fill-[var(--s-ink)]"
              >
                Lips / Oral
              </text>
            </g>

            <g
              role="button"
              tabIndex={0}
              aria-pressed={activeSite === "beard"}
              aria-label="Select Beard area"
              onClick={() => onUpdateCase({ anatomical_site: "beard" })}
              onKeyDown={(e) => handleSvgKeyDown(e, "beard")}
              className="body-zone-path"
              data-active={zoneActive("beard") ? "true" : undefined}
            >
              <rect x="166" y="188" width="106" height="52" rx="10" />
              <path d="M180 206 Q182 220 190 222 Q198 220 200 206" fill="none" />
              <text
                x="208"
                y="218"
                fontSize="11"
                fontWeight="600"
                stroke="none"
                className="fill-[var(--s-ink)]"
              >
                Beard
              </text>
            </g>

            <g
              role="button"
              tabIndex={0}
              aria-pressed={activeSite === "nails"}
              aria-label="Select Nails"
              onClick={() => onUpdateCase({ anatomical_site: "nails" })}
              onKeyDown={(e) => handleSvgKeyDown(e, "nails")}
              className="body-zone-path"
              data-active={zoneActive("nails") ? "true" : undefined}
            >
              <rect x="166" y="248" width="106" height="52" rx="10" />
              <rect x="182" y="263" width="14" height="20" rx="5" fill="none" />
              <rect x="185" y="266" width="8" height="9" rx="3" fill="none" />
              <text
                x="208"
                y="278"
                fontSize="11"
                fontWeight="600"
                stroke="none"
                className="fill-[var(--s-ink)]"
              >
                Nails
              </text>
            </g>
          </svg>

          <button
            type="button"
            aria-pressed={isGeneralized}
            onClick={() => onUpdateCase({ anatomical_site: "generalized" })}
            className="clinical-chip mt-2 w-full"
          >
            Widespread / Multiple Body Areas
          </button>
        </div>

        {/* Grouped Zone Chips (100% keyboard & enum coverage for all 12 AnatomicalSite values) */}
        <div className="space-y-4 sm:col-span-6">
          {SITE_GROUPS.map((group) => (
            <div key={group.title} className="space-y-2">
              <p className="text-xs font-semibold text-ink-secondary">{group.title}</p>
              <div role="group" aria-label={group.title} className="flex flex-wrap gap-2">
                {group.values.map((val) => {
                  const active = activeSite === val;
                  return (
                    <button
                      key={val}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onUpdateCase({ anatomical_site: val })}
                      className="clinical-chip"
                    >
                      {SITE_LABEL_MAP.get(val) ?? val}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Live Gate-10 Site-Rule Banner */}
      <div
        role="status"
        className={
          siteRule.tone === "danger"
            ? "clinical-alert clinical-alert-danger flex items-start gap-2.5"
            : siteRule.tone === "warning"
            ? "clinical-alert clinical-alert-warning flex items-start gap-2.5"
            : siteRule.tone === "info"
            ? "clinical-alert clinical-alert-info flex items-start gap-2.5"
            : "clinical-well flex items-start gap-2.5 px-4 py-3 text-xs text-ink-secondary"
        }
      >
        {siteRule.tone === "danger" || siteRule.tone === "warning" ? (
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        ) : siteRule.tone === "info" ? (
          <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        ) : (
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-success-text" aria-hidden="true" />
        )}
        <div>
          <p className="font-semibold">{siteRule.title}</p>
          <p className="mt-0.5">{siteRule.body}</p>
        </div>
      </div>

      {/* Duration & Symptom Intensity Sliders */}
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

      {/* Scaling & Compromised Barrier Switches */}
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

"use client";

import React, { useId, useState } from "react";
import {
  AlertOctagon,
  AlertTriangle,
  BadgeCheck,
  CheckCircle2,
  ChevronDown,
  Download,
  Info,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  Stethoscope,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import {
  downloadCasePdf,
  type ClinicalAssessmentResponse,
  type EvaluatedTreatmentCard,
  type GateEvent,
} from "@/lib/api";

interface ClinicalReportViewProps {
  assessment: ClinicalAssessmentResponse;
  caseId?: string | null;
  backbone?: string;
  patientAge?: number;
}

function SafetyStatusBadge({ action }: { action: GateEvent["action"] }) {
  if (action === "HARD_STOP" || action === "BLOCK") {
    return (
      <span className="clinical-badge clinical-badge-danger whitespace-nowrap text-[11px]">
        <ShieldAlert className="h-3 w-3 shrink-0" aria-hidden="true" />
        <span>Blocked</span>
      </span>
    );
  }
  if (action === "MODIFY" || action === "WARN") {
    return (
      <span className="clinical-badge clinical-badge-warning whitespace-nowrap text-[11px]">
        <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
        <span>Caution</span>
      </span>
    );
  }
  return (
    <span className="clinical-badge clinical-badge-success whitespace-nowrap text-[11px]">
      <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>Passed</span>
    </span>
  );
}

function confidenceLabel(prob: number): string {
  if (prob >= 0.7) return "Strong match";
  if (prob >= 0.4) return "Likely match";
  return "Possible match";
}

function formatTriggerLabel(t: Record<string, unknown>): string {
  if (typeof t.label === "string" && t.label.trim()) return t.label.trim();
  if (typeof t.trigger_id === "string" && t.trigger_id.trim()) {
    return t.trigger_id.replaceAll("_", " ");
  }
  return "";
}

function TreatmentSection({
  title,
  subtitle,
  cards,
  tone,
}: {
  title: string;
  subtitle: string;
  cards: EvaluatedTreatmentCard[];
  tone: "green" | "blue";
}) {
  if (!cards || cards.length === 0) return null;

  const bestSavings = cards.reduce((best, card) => {
    for (const m of card.pmbjp_matches) {
      if (m.estimated_savings_pct != null && m.estimated_savings_pct > best) {
        best = m.estimated_savings_pct;
      }
    }
    return best;
  }, 0);

  return (
    <section className="clinical-bento p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-[17px] font-bold tracking-[-0.015em] text-ink">{title}</h2>
          <p className="mt-0.5 text-[13px] text-ink-secondary">{subtitle}</p>
        </div>
        {bestSavings > 0 && (
          <div className="clinical-kpi-card clinical-kpi-card-success flex items-center gap-2 py-2 px-3">
            <BadgeCheck className="h-4 w-4 shrink-0 text-success-text" aria-hidden="true" />
            <span className="text-xs font-semibold text-success-soft-fg tabular-nums">
              Save up to {Math.round(bestSavings)}% with Jan Aushadhi
            </span>
          </div>
        )}
      </div>

      <div className="space-y-4">
        {cards.map((card) => (
          <div key={card.option.option_id} className="clinical-well p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-2.5">
              <div className="min-w-0">
                <h3 className="text-[15px] font-bold tracking-[-0.01em] text-ink">
                  {card.option.display_name}
                </h3>
                <p className="mt-0.5 text-xs text-ink-secondary">
                  <span className="font-semibold text-primary-text">{card.option.vehicle}</span>
                  {" · "}
                  {card.option.posology}
                </p>
              </div>
              <span
                className={`clinical-badge shrink-0 ${
                  tone === "green" ? "clinical-badge-success" : "clinical-badge-info"
                }`}
              >
                {card.regulatory_label}
              </span>
            </div>

            {card.option.notes && (
              <p className="mt-2.5 max-w-[72ch] text-[13px] leading-relaxed text-ink-secondary">
                {card.option.notes}
              </p>
            )}

            {card.dosage_note && (
              <div className="clinical-alert clinical-alert-warning mt-3 flex items-start gap-2.5">
                <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{card.dosage_note}</span>
              </div>
            )}

            {card.inline_badges.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {card.inline_badges.map((b, i) => (
                  <span
                    key={i}
                    className="clinical-badge clinical-badge-neutral bg-surface text-ink"
                  >
                    {b}
                  </span>
                ))}
              </div>
            )}

            {card.pmbjp_matches.length > 0 && (
              <div className="mt-4 rounded-well border border-success-soft-border bg-success-soft p-4">
                <div className="mb-3 flex items-center gap-1.5 text-xs font-bold text-success-soft-fg">
                  <BadgeCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Jan Aushadhi generic alternatives</span>
                </div>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {card.pmbjp_matches.map((m, idx) => (
                    <div
                      key={`${m.generic_code ?? m.product_name}-${idx}`}
                      className="rounded-input border border-success-soft-border bg-surface p-3.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-[13px] font-semibold text-ink">
                          {m.product_name}
                        </span>
                        {m.mrp_inr != null && (
                          <span className="shrink-0 font-mono text-sm font-bold text-success-text tabular-nums">
                            ₹{m.mrp_inr.toFixed(0)}
                          </span>
                        )}
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs text-ink-secondary">
                        <span>{m.vehicle}</span>
                        {m.commercial_avg_inr != null && (
                          <span className="font-mono text-ink-muted line-through tabular-nums">
                            ₹{m.commercial_avg_inr.toFixed(0)}
                          </span>
                        )}
                        {m.estimated_savings_pct != null && m.estimated_savings_pct > 0 && (
                          <span className="clinical-badge clinical-badge-solid-success text-[11px] tabular-nums">
                            Save {Math.round(m.estimated_savings_pct)}%
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

export function ClinicalReportView({
  assessment,
  caseId,
  patientAge,
}: ClinicalReportViewProps) {
  const [auditOpen, setAuditOpen] = useState(false);
  const [selectedTrigger, setSelectedTrigger] = useState<string | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [showMinorMatches, setShowMinorMatches] = useState(false);

  const auditPanelId = useId();
  const minorListId = useId();

  const primaryMatches = assessment.top_matches.filter(
    (m, idx) => idx === 0 || m.posterior_prob >= 0.02
  );
  const lowProbMatches = assessment.top_matches.filter(
    (m, idx) => idx > 0 && m.posterior_prob < 0.02
  );
  const visibleMatches = showMinorMatches ? assessment.top_matches : primaryMatches;

  const topMatch = assessment.top_matches[0] ?? null;
  const topPct = topMatch ? Math.min(100, Math.max(0, topMatch.posterior_prob * 100)) : 0;

  const ringRadius = 42;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - topPct / 100);

  const triggered = assessment.safety_audit_log.filter((g) => g.triggered);
  const blockedChecks = triggered.filter(
    (g) => g.action === "BLOCK" || g.action === "HARD_STOP"
  );
  const cautionChecks = triggered.filter(
    (g) => g.action === "MODIFY" || g.action === "WARN"
  );
  const passedCount =
    assessment.safety_audit_log.length - blockedChecks.length - cautionChecks.length;
  const flaggedChecks = [...blockedChecks, ...cautionChecks];

  const isPediatric = patientAge != null && patientAge < 18;

  return (
    <div className="@container space-y-6">
      {/* Mandatory Clinical Disclaimer */}
      <div className="clinical-alert clinical-alert-info flex items-start gap-2.5">
        <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <p className="text-[13px] leading-relaxed">{assessment.disclaimer_banner}</p>
      </div>

      {/* Urgent Hard-Stop Banner */}
      {assessment.escalation_hard_stop && (
        <div role="alert" className="clinical-alert-hardstop">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-well bg-danger text-danger-fg">
              <AlertOctagon className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 className="text-[15px] font-bold text-danger-soft-fg">
                Urgent In-Person Dermatologist Evaluation Advised
              </h2>
              <p className="mt-1 max-w-[72ch] text-[13px] leading-relaxed text-danger-soft-fg">
                {assessment.escalation_reason ||
                  "Warning signs were detected. Self-treatment is suppressed—please consult a doctor promptly."}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Non-Hard-Stop Longitudinal Escalation Notice */}
      {!assessment.escalation_hard_stop && assessment.escalation_reason && (
        <div
          role="alert"
          className="rounded-card border-2 border-warning bg-warning-soft p-5 text-warning-soft-fg shadow-[var(--shadow-xs)]"
        >
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-well bg-warning text-warning-fg">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 className="text-[15px] font-bold text-warning-soft-fg">
                Follow-Up Doctor Review Advised
              </h2>
              <p className="mt-1 max-w-[72ch] text-[13px] leading-relaxed text-warning-soft-fg">
                {assessment.escalation_reason}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Guardian / Weight Verification Notices */}
      {(assessment.minor_guardian_notice || (assessment.weight_refresh_prompt && isPediatric)) && (
        <div className="grid gap-3 sm:grid-cols-2">
          {assessment.minor_guardian_notice && (
            <div className="clinical-alert clinical-alert-warning flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <p>
                <strong className="font-semibold">Guardian oversight: </strong>
                {assessment.minor_guardian_notice}
              </p>
            </div>
          )}
          {assessment.weight_refresh_prompt && isPediatric && (
            <div className="clinical-alert clinical-alert-warning flex items-start gap-2.5">
              <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <p>
                <strong className="font-semibold">Pediatric weight check: </strong>
                Confirm the weight was measured within the last 90 days before dosing.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Calm Apple Verdict Hero */}
      <section className="clinical-hero-panel p-5 sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4 sm:gap-5 min-w-0">
            {/* Clean Confidence Ring */}
            <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
              <svg
                viewBox="0 0 104 104"
                className="h-full w-full -rotate-90"
                aria-hidden="true"
              >
                <circle
                  cx="52"
                  cy="52"
                  r={ringRadius}
                  fill="none"
                  stroke="var(--s-line-strong)"
                  strokeWidth="7"
                />
                <circle
                  cx="52"
                  cy="52"
                  r={ringRadius}
                  fill="none"
                  stroke={
                    assessment.escalation_hard_stop
                      ? "var(--s-danger-text)"
                      : "var(--s-primary-text)"
                  }
                  strokeWidth="7"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  className="transition-[stroke-dashoffset] duration-500 ease-[var(--ease-out)]"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-mono text-xl font-bold text-ink tabular-nums">
                  {Math.round(topPct)}%
                </span>
                <span className="text-[11px] font-medium text-ink-secondary">Match</span>
              </div>
            </div>

            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                {assessment.escalation_hard_stop ? (
                  <span className="clinical-badge clinical-badge-solid-danger text-[11px]">
                    <AlertOctagon className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span>Urgent doctor review</span>
                  </span>
                ) : (
                  <span className="clinical-badge clinical-badge-info text-[11px]">
                    {topMatch ? confidenceLabel(topMatch.posterior_prob) : "Assessment ready"}
                  </span>
                )}
                {caseId && (
                  <span className="clinical-badge clinical-badge-neutral font-mono text-[11px]">
                    {caseId}
                  </span>
                )}
              </div>

              <h2 className="text-xl sm:text-2xl font-bold tracking-[-0.02em] text-ink break-words">
                {topMatch ? topMatch.display_name : "Assessment Summary"}
              </h2>

              {topMatch && (
                <p className="text-xs capitalize text-ink-secondary">
                  {topMatch.tier1_family.replaceAll("_", " ")}
                </p>
              )}
            </div>
          </div>

          {caseId && (
            <div className="flex shrink-0 flex-col items-stretch sm:items-end gap-2">
              <button
                type="button"
                disabled={downloadingPdf}
                onClick={async () => {
                  setPdfError(null);
                  setDownloadingPdf(true);
                  try {
                    await downloadCasePdf(caseId);
                  } catch (err) {
                    setPdfError(
                      err instanceof Error ? err.message : "Could not download PDF."
                    );
                  } finally {
                    setDownloadingPdf(false);
                  }
                }}
                className="no-print clinical-btn clinical-btn-cta w-full sm:w-auto"
              >
                {downloadingPdf ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Download className="h-4 w-4" aria-hidden="true" />
                )}
                <span>{downloadingPdf ? "Building PDF..." : "Download Summary PDF"}</span>
              </button>
            </div>
          )}
        </div>

        {pdfError && (
          <div
            role="alert"
            className="clinical-alert clinical-alert-danger mt-4 flex items-center gap-2"
          >
            <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{pdfError}</span>
          </div>
        )}
      </section>

      {/* Asymmetric 12-Col Clinical Dossier Bento */}
      <div className="grid gap-6 @4xl:grid-cols-12 @4xl:items-start">
        {/* Primary Column: Likely Matches + Treatments + Lifestyle */}
        <div className="space-y-6 @4xl:col-span-7">
          {/* Likely Matches */}
          <section className="clinical-bento p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-[17px] font-bold tracking-[-0.015em] text-ink">
                  Likely Matches
                </h2>
                <p className="mt-0.5 text-[13px] text-ink-secondary">
                  Ranked by your photos and symptom context.
                </p>
              </div>
              {selectedTrigger && (
                <button
                  type="button"
                  onClick={() => setSelectedTrigger(null)}
                  className="clinical-btn clinical-btn-outline min-h-11 px-3 text-xs"
                >
                  <span>Clear filter: {selectedTrigger}</span>
                </button>
              )}
            </div>

            <div id={minorListId} className="mt-5 space-y-3">
              {visibleMatches.map((m, idx) => {
                const delta = (m.posterior_prob - m.prior_prob) * 100;
                const priorPct = Math.min(100, Math.max(0, m.prior_prob * 100));
                const posteriorPct = Math.min(100, Math.max(0, m.posterior_prob * 100));
                const triggers = (m.contributing_triggers || [])
                  .map(formatTriggerLabel)
                  .filter(Boolean);
                const matchesSelectedTrigger =
                  selectedTrigger != null && triggers.includes(selectedTrigger);

                return (
                  <div
                    key={m.condition_id}
                    className={`p-4 sm:p-5 transition-[border-color,box-shadow] duration-[160ms] ease-[var(--ease-out)] ${
                      idx === 0 ? "clinical-card-highlight" : "clinical-well"
                    } ${matchesSelectedTrigger ? "ring-2 ring-ring" : ""}`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-[15px] font-bold tracking-[-0.01em] text-ink">
                            {m.display_name}
                          </h3>
                          {idx === 0 && (
                            <span className="clinical-badge clinical-badge-solid-primary text-[11px]">
                              <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                              <span>Top match</span>
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs capitalize text-ink-secondary">
                          {m.tier1_family.replaceAll("_", " ")}
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <span className="font-mono text-lg font-bold text-primary-text tabular-nums">
                          {Math.round(posteriorPct)}%
                        </span>
                        {Math.abs(delta) >= 2 && (
                          <span
                            className={`clinical-badge text-[11px] ${
                              delta > 0 ? "clinical-badge-success" : "clinical-badge-warning"
                            }`}
                          >
                            {delta > 0 ? (
                              <TrendingUp className="h-3 w-3 shrink-0" aria-hidden="true" />
                            ) : (
                              <TrendingDown className="h-3 w-3 shrink-0" aria-hidden="true" />
                            )}
                            <span>{delta > 0 ? "Higher with symptoms" : "Lower with symptoms"}</span>
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Initial photo vs With your symptoms */}
                    <div className="mt-3.5 space-y-2">
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[11px] text-ink-muted tabular-nums">
                          <span>Initial photo</span>
                          <span className="font-mono">{Math.round(priorPct)}%</span>
                        </div>
                        <div className="clinical-meter-track h-1.5">
                          <div
                            className="clinical-meter-fill bg-ink-muted/65"
                            style={{ width: `${priorPct}%` }}
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-xs font-semibold text-ink tabular-nums">
                          <span>With your symptoms</span>
                          <span className="font-mono text-primary-text">
                            {Math.round(posteriorPct)}%
                          </span>
                        </div>
                        <div
                          role="progressbar"
                          aria-valuenow={Math.round(posteriorPct)}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-label={`${m.display_name} match likelihood with your symptoms`}
                          className="clinical-meter-track"
                        >
                          <div
                            className="clinical-meter-fill"
                            style={{ width: `${posteriorPct}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    {triggers.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {triggers.map((tr, i) => {
                          const isSelected = selectedTrigger === tr;
                          return (
                            <button
                              key={i}
                              type="button"
                              aria-pressed={isSelected}
                              onClick={() => setSelectedTrigger(isSelected ? null : tr)}
                              className={`clinical-chip px-3 text-xs ${
                                isSelected ? "is-active" : "bg-surface text-ink border-line"
                              }`}
                            >
                              {tr}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {lowProbMatches.length > 0 && (
              <button
                type="button"
                aria-expanded={showMinorMatches}
                aria-controls={minorListId}
                onClick={() => setShowMinorMatches(!showMinorMatches)}
                className="no-print clinical-btn clinical-btn-ghost mt-3 px-3 text-xs text-primary-text"
              >
                {showMinorMatches
                  ? "Hide less likely matches"
                  : `Show ${lowProbMatches.length} less likely match${
                      lowProbMatches.length > 1 ? "es" : ""
                    }`}
              </button>
            )}
          </section>

          {/* Treatments */}
          <TreatmentSection
            title="Over-the-Counter & Supportive Care"
            subtitle="Safety-checked options matched to your skin area, age, and health profile."
            cards={assessment.tier1_otc_care}
            tone="green"
          />

          <TreatmentSection
            title="Dermatologist Discussion Options"
            subtitle="Prescription treatments to review with a doctor—never self-prescribe."
            cards={assessment.tier2_dermatologist_prep}
            tone="blue"
          />

          {assessment.tier1_otc_care.length === 0 &&
            assessment.tier2_dermatologist_prep.length === 0 && (
              <div className="clinical-bento p-8 text-center">
                <Stethoscope className="mx-auto h-7 w-7 text-primary-text" aria-hidden="true" />
                <h2 className="mt-2.5 text-[15px] font-bold text-ink">
                  In-Person Dermatologist Evaluation Required
                </h2>
                <p className="mt-1 text-[13px] text-ink-secondary">
                  Self-care recommendations were withheld based on your safety screening.
                </p>
              </div>
            )}

          {/* Lifestyle Plan */}
          {assessment.lifestyle_action_plan.length > 0 && (
            <section className="clinical-bento p-5 sm:p-6">
              <h2 className="text-[17px] font-bold tracking-[-0.015em] text-ink">
                Daily Skin & Environment Plan
              </h2>
              <ul className="mt-3.5 space-y-2.5 text-[13px] leading-relaxed text-ink-secondary">
                {assessment.lifestyle_action_plan.map((item, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-success-text"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        {/* Right Safety Rail: Do-Not-Apply + Plain-English Safety Checks */}
        <aside className="space-y-6 @4xl:col-span-5 @4xl:sticky @4xl:top-24">
          {/* Do-Not-Apply Precautions */}
          {assessment.do_not_apply_warnings.length > 0 && (
            <section className="clinical-alert clinical-alert-danger rounded-well p-5">
              <h2 className="flex items-center gap-2 text-[15px] font-bold text-danger-soft-fg">
                <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>What to avoid</span>
              </h2>
              <ul className="mt-3 space-y-2 text-[13px] leading-relaxed text-danger-soft-fg">
                {assessment.do_not_apply_warnings.map((w, i) => (
                  <li key={i} className="flex items-start gap-2.5">
                    <span
                      aria-hidden="true"
                      className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-danger-text"
                    />
                    <span>{w}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Plain-English Safety Checks Summary + Expandable Details */}
          <section className="clinical-bento overflow-hidden">
            <div className="p-5 space-y-4">
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-well border ${
                    blockedChecks.length > 0
                      ? "border-danger-soft-border bg-danger-soft text-danger-text"
                      : "border-success-soft-border bg-success-soft text-success-text"
                  }`}
                >
                  {blockedChecks.length > 0 ? (
                    <ShieldAlert className="h-5 w-5" aria-hidden="true" />
                  ) : (
                    <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                  )}
                </div>
                <div className="min-w-0">
                  <h2 className="text-[16px] font-bold text-ink">Safety Checks</h2>
                  <p className="text-xs text-ink-secondary tabular-nums">
                    {passedCount} passed · {cautionChecks.length}{" "}
                    {cautionChecks.length === 1 ? "caution" : "cautions"} ·{" "}
                    {blockedChecks.length} blocked
                  </p>
                </div>
              </div>

              {/* Plain-English Safety Summary List */}
              {flaggedChecks.length > 0 ? (
                <ul className="space-y-2">
                  {flaggedChecks.map((g, idx) => (
                    <li
                      key={`${g.gate_id}-${idx}`}
                      className="clinical-well flex items-start justify-between gap-2.5 px-3.5 py-2.5 text-xs"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <p className="font-semibold text-ink">{g.gate_name}</p>
                        <p className="text-ink-secondary leading-relaxed">{g.message}</p>
                      </div>
                      <SafetyStatusBadge action={g.action} />
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="clinical-alert clinical-alert-success flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>All {passedCount} routine safety checks passed with no restrictions.</span>
                </div>
              )}
            </div>

            <button
              type="button"
              aria-expanded={auditOpen}
              aria-controls={auditPanelId}
              onClick={() => setAuditOpen(!auditOpen)}
              className="flex min-h-12 w-full cursor-pointer items-center justify-between gap-3 border-t border-line bg-surface-subtle px-5 py-3 text-left text-xs font-bold text-ink transition-[background-color] duration-[160ms] ease-[var(--ease-out)] hover:bg-surface-hover"
            >
              <span>
                {auditOpen
                  ? "Hide safety check details"
                  : `View all ${assessment.safety_audit_log.length} safety checks`}
              </span>
              <ChevronDown
                aria-hidden="true"
                className={`h-4 w-4 shrink-0 text-ink-muted transition-transform duration-[220ms] ease-[var(--ease-out)] ${
                  auditOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {auditOpen && (
              <div
                id={auditPanelId}
                className="divide-y divide-line border-t border-line px-5 pb-4"
              >
                {assessment.safety_audit_log.map((g, idx) => (
                  <div key={`${g.gate_id}-${idx}`} className="py-3 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-ink">{g.gate_name}</span>
                      <SafetyStatusBadge action={g.action} />
                    </div>
                    <p className="mt-1 max-w-[72ch] leading-relaxed text-ink-secondary">
                      {g.message}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}

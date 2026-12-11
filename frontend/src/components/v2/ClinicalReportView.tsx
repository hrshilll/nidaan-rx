"use client";

import React, { useId, useState } from "react";
import {
  AlertOctagon,
  AlertTriangle,
  ArrowRight,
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

function GateActionBadge({ action }: { action: GateEvent["action"] }) {
  if (action === "HARD_STOP" || action === "BLOCK") {
    return (
      <span className="clinical-badge clinical-badge-danger text-[11px]">
        <ShieldAlert className="h-3 w-3 shrink-0" aria-hidden="true" />
        {action === "HARD_STOP" ? "Hard stop" : "Blocked"}
      </span>
    );
  }
  if (action === "MODIFY" || action === "WARN") {
    return (
      <span className="clinical-badge clinical-badge-warning text-[11px]">
        <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
        {action === "MODIFY" ? "Modified" : "Warning"}
      </span>
    );
  }
  return (
    <span className="clinical-badge clinical-badge-success text-[11px]">
      <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
      Passed
    </span>
  );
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
  tone: "green" | "cyan";
}) {
  if (!cards || cards.length === 0) return null;

  return (
    <section className="clinical-card p-6 sm:p-7 space-y-4">
      <div>
        <h2 className="text-[17px] font-bold tracking-[-0.015em] text-ink">{title}</h2>
        <p className="mt-0.5 text-[13px] text-ink-secondary">{subtitle}</p>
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
                  <span>Jan Aushadhi (PMBJP) verified equivalents</span>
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
                        {m.generic_code && (
                          <span className="font-mono text-[11px] text-ink-muted">
                            #{m.generic_code}
                          </span>
                        )}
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
  backbone,
  patientAge,
}: ClinicalReportViewProps) {
  const [auditOpen, setAuditOpen] = useState(false);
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

  const triggered = assessment.safety_audit_log.filter((g) => g.triggered);
  const blockedCount = triggered.filter(
    (g) => g.action === "BLOCK" || g.action === "HARD_STOP"
  ).length;
  const modifiedCount = triggered.filter(
    (g) => g.action === "MODIFY" || g.action === "WARN"
  ).length;

  const isPediatric = patientAge != null && patientAge < 18;

  return (
    <div className="space-y-6">
      {/* Mandatory Clinical Disclaimer (always rendered at top of clinical reading hierarchy) */}
      <div className="clinical-alert clinical-alert-info flex items-start gap-2.5">
        <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <p className="text-[13px] leading-relaxed">
          {assessment.disclaimer_banner}
          {backbone ? (
            <span className="ml-1.5 font-mono text-xs text-primary-soft-fg/90">
              · Backbone: {backbone}
            </span>
          ) : null}
        </p>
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
                  "Red-flag clinical signs or high-risk features were detected. Self-treatment is suppressed—please consult a doctor promptly."}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Gate 8 Longitudinal Escalation Banner (Non-Hard-Stop Escalation) */}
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
                Longitudinal Escalation Notice (Gate 8)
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

      {/* Differential Assessment Card */}
      <section className="clinical-card p-6 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-[17px] font-bold tracking-[-0.015em] text-ink">
              Differential Assessment
            </h2>
            <p className="mt-0.5 text-[13px] text-ink-secondary">
              Bayesian posterior probabilities refined with your selected clinical triggers.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {caseId && (
              <span className="clinical-badge clinical-badge-neutral font-mono text-xs">
                {caseId}
              </span>
            )}
            {caseId && (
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
                className="no-print clinical-btn clinical-btn-cta"
              >
                {downloadingPdf ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Download className="h-4 w-4" aria-hidden="true" />
                )}
                <span>{downloadingPdf ? "Building PDF..." : "Download Summary PDF"}</span>
              </button>
            )}
          </div>
        </div>

        {pdfError && (
          <div
            role="alert"
            className="clinical-alert clinical-alert-danger mt-3 flex items-center gap-2"
          >
            <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{pdfError}</span>
          </div>
        )}

        <div id={minorListId} className="mt-5 space-y-3">
          {visibleMatches.map((m, idx) => {
            const delta = (m.posterior_prob - m.prior_prob) * 100;
            const posteriorPct = Math.min(100, Math.max(0, m.posterior_prob * 100));
            const triggers = (m.contributing_triggers || [])
              .map((t) =>
                typeof t.label === "string"
                  ? t.label
                  : typeof t.trigger_id === "string"
                  ? t.trigger_id.replaceAll("_", " ")
                  : ""
              )
              .filter(Boolean);

            return (
              <div
                key={m.condition_id}
                className={`p-4 sm:p-5 ${
                  idx === 0 ? "clinical-card-highlight" : "clinical-well"
                }`}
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
                          Top match
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs capitalize text-ink-secondary">
                      {m.tier1_family.replaceAll("_", " ")}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono text-lg font-bold text-primary-text tabular-nums">
                    {(m.posterior_prob * 100).toFixed(1)}%
                  </span>
                </div>

                <div
                  role="progressbar"
                  aria-valuenow={Math.round(posteriorPct)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`${m.display_name} posterior probability`}
                  className="mt-3 h-2.5 w-full overflow-hidden rounded-full border border-line bg-surface-muted"
                >
                  <div
                    className={`h-full rounded-full transition-[width] duration-300 ease-[var(--ease-out)] ${
                      idx === 0 ? "bg-primary-text" : "bg-primary-text/75"
                    }`}
                    style={{ width: `${posteriorPct}%` }}
                  />
                </div>

                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-secondary tabular-nums">
                  <span className="inline-flex items-center gap-1.5 font-mono">
                    Stage-1 {(m.prior_prob * 100).toFixed(1)}%
                    <ArrowRight className="h-3 w-3 text-ink-muted" aria-hidden="true" />
                    Refined {(m.posterior_prob * 100).toFixed(1)}%
                  </span>
                  {Math.abs(delta) >= 0.2 && (
                    <span
                      className={`clinical-badge font-mono text-[11px] tabular-nums ${
                        delta > 0 ? "clinical-badge-success" : "clinical-badge-warning"
                      }`}
                    >
                      {delta > 0 ? (
                        <TrendingUp className="h-3 w-3 shrink-0" aria-hidden="true" />
                      ) : (
                        <TrendingDown className="h-3 w-3 shrink-0" aria-hidden="true" />
                      )}
                      {delta > 0 ? `+${delta.toFixed(1)}%` : `${delta.toFixed(1)}%`} shift
                    </span>
                  )}
                </div>

                {triggers.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {triggers.map((tr, i) => (
                      <span
                        key={i}
                        className="clinical-badge clinical-badge-neutral bg-surface text-ink"
                      >
                        {tr}
                      </span>
                    ))}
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
              ? "Hide low-probability differentials"
              : `Show ${lowProbMatches.length} low-probability differential${
                  lowProbMatches.length > 1 ? "s" : ""
                } (<2%)`}
          </button>
        )}
      </section>

      {/* Do-Not-Apply Precautions */}
      {assessment.do_not_apply_warnings.length > 0 && (
        <section className="clinical-alert clinical-alert-danger rounded-card p-6">
          <h2 className="flex items-center gap-2 text-[15px] font-bold text-danger-soft-fg">
            <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Do-not-apply precautions</span>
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

      {/* Treatments */}
      <TreatmentSection
        title="Tier-1 OTC & Supportive Care"
        subtitle="Safety-checked over-the-counter options tailored to site, barrier, and profile."
        cards={assessment.tier1_otc_care}
        tone="green"
      />

      <TreatmentSection
        title="Tier-2 Dermatologist Discussion Options"
        subtitle="Prescription therapies to review with a registered dermatologist—never self-prescribe."
        cards={assessment.tier2_dermatologist_prep}
        tone="cyan"
      />

      {assessment.tier1_otc_care.length === 0 &&
        assessment.tier2_dermatologist_prep.length === 0 && (
          <div className="clinical-card p-8 text-center">
            <Stethoscope className="mx-auto h-7 w-7 text-primary-text" aria-hidden="true" />
            <h2 className="mt-2.5 text-[15px] font-bold text-ink">
              In-Person Dermatologist Evaluation Required
            </h2>
            <p className="mt-1 text-[13px] text-ink-secondary">
              Treatment options were intentionally withheld by the clinical safety gates.
            </p>
          </div>
        )}

      {/* Lifestyle Plan */}
      {assessment.lifestyle_action_plan.length > 0 && (
        <section className="clinical-card p-6 sm:p-7">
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

      {/* Collapsible 12-Gate Safety Audit */}
      <section className="clinical-card overflow-hidden">
        <button
          type="button"
          aria-expanded={auditOpen}
          aria-controls={auditPanelId}
          onClick={() => setAuditOpen(!auditOpen)}
          className="flex min-h-14 w-full cursor-pointer items-center justify-between gap-3 px-5 py-4 sm:px-7 text-left transition-[background-color] duration-[160ms] ease-[var(--ease-out)] hover:bg-surface-subtle"
        >
          <div className="flex items-center gap-3.5">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-well border ${
                blockedCount > 0
                  ? "border-danger-soft-border bg-danger-soft text-danger-text"
                  : "border-success-soft-border bg-success-soft text-success-text"
              }`}
            >
              {blockedCount > 0 ? (
                <ShieldAlert className="h-5 w-5" aria-hidden="true" />
              ) : (
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              )}
            </div>
            <div>
              <h2 className="text-[15px] font-bold text-ink">
                12-Gate Clinical Safety Audit
              </h2>
              <p className="text-xs text-ink-secondary tabular-nums">
                {assessment.safety_audit_log.length} checks · {blockedCount} blocked ·{" "}
                {modifiedCount} modified/warned
              </p>
            </div>
          </div>
          <ChevronDown
            aria-hidden="true"
            className={`h-5 w-5 shrink-0 text-ink-muted transition-transform duration-[220ms] ease-[var(--ease-out)] ${
              auditOpen ? "rotate-180" : ""
            }`}
          />
        </button>

        {auditOpen && (
          <div
            id={auditPanelId}
            className="divide-y divide-line border-t border-line px-5 pb-4 sm:px-7"
          >
            {assessment.safety_audit_log.map((g, idx) => (
              <div key={`${g.gate_id}-${idx}`} className="py-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-ink">
                    {g.gate_id} · {g.gate_name}
                  </span>
                  <GateActionBadge action={g.action} />
                </div>
                <p className="mt-1 max-w-[72ch] leading-relaxed text-ink-secondary">
                  {g.message}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

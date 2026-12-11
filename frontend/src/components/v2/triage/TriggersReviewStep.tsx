"use client";

import React, { useId } from "react";
import { Activity, HeartPulse } from "lucide-react";
import type { CaseContextInput, TriageStageResponse } from "@/lib/api";

interface TriggersReviewStepProps {
  triageRes: TriageStageResponse;
  caseCtx: CaseContextInput;
  onEditPhotos: () => void;
  onToggleTrigger: (triggerId: string) => void;
  onChangeOtherNote: (note: string) => void;
}

export function TriggersReviewStep({
  triageRes,
  caseCtx,
  onEditPhotos,
  onToggleTrigger,
  onChangeOtherNote,
}: TriggersReviewStepProps) {
  const visualHeadingId = useId();
  const triggerHeadingId = useId();
  const otherNoteId = useId();

  return (
    <div className="space-y-6">
      <section aria-labelledby={visualHeadingId} className="clinical-card p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3.5">
            <div className="upload-slot flex h-10 w-10 shrink-0 items-center justify-center rounded-well">
              <HeartPulse className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id={visualHeadingId} className="text-[17px] font-bold tracking-tight text-ink">
                Initial Visual & Context Triage
              </h2>
              <p className="mt-0.5 font-mono text-xs text-ink-secondary tabular-nums">
                {triageRes.backbone} · {triageRes.latency_ms.toFixed(0)} ms · OOD{" "}
                {triageRes.stage1_output.ood_score.toFixed(2)}
              </p>
            </div>
          </div>

          <span
            className={`clinical-badge ${
              triageRes.stage1_output.is_ood ? "clinical-badge-warning" : "clinical-badge-success"
            }`}
          >
            {triageRes.stage1_output.is_ood ? "Out-of-Distribution" : "In-Distribution"}
          </span>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {Object.entries(triageRes.stage1_output.condition_probs)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 4)
            .map(([condId, prob], idx) => (
              <div
                key={condId}
                className={`p-4 ${idx === 0 ? "clinical-card-highlight" : "clinical-well"}`}
              >
                <div className="flex items-center justify-between gap-2 text-[13px]">
                  <span className="font-semibold capitalize text-ink">
                    {condId.replaceAll("_", " ")}
                  </span>
                  <span className="font-mono font-bold text-primary-text tabular-nums">
                    {(prob * 100).toFixed(1)}%
                  </span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-surface-muted">
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: `${Math.min(100, prob * 100)}%` }}
                  />
                </div>
              </div>
            ))}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-xs text-ink-secondary">
          <span className="inline-flex items-center gap-1.5 tabular-nums">
            <Activity className="h-3.5 w-3.5 text-primary-text" aria-hidden="true" />
            MIL weights:{" "}
            {triageRes.view_attention_weights.map((w) => `${(w * 100).toFixed(0)}%`).join(" · ")}
          </span>
          <button
            type="button"
            onClick={onEditPhotos}
            className="clinical-btn clinical-btn-ghost px-3 text-xs text-primary-text"
          >
            Edit photos
          </button>
        </div>
      </section>

      <section aria-labelledby={triggerHeadingId} className="clinical-card space-y-5 p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 id={triggerHeadingId} className="text-[17px] font-bold tracking-tight text-ink">
              Possible Contributing Triggers
            </h2>
            <p className="mt-0.5 text-[13px] text-ink-secondary">
              Select only the exact factors that apply to you.
            </p>
          </div>
          <span className="clinical-badge clinical-badge-info tabular-nums">
            {caseCtx.active_triggers.length} selected
          </span>
        </div>

        <div className="space-y-4">
          {triageRes.dynamic_trigger_buckets.map((bucket) => (
            <div key={bucket.bucket_id} className="clinical-well space-y-3 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-[13px] font-bold text-ink">{bucket.title}</h3>
                {bucket.india_critical && (
                  <span className="clinical-badge clinical-badge-warning text-[11px]">
                    India Context
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {bucket.triggers.map((tr) => {
                  const active = caseCtx.active_triggers.includes(tr.trigger_id);
                  return (
                    <button
                      key={tr.trigger_id}
                      type="button"
                      title={tr.description}
                      aria-pressed={active}
                      onClick={() => onToggleTrigger(tr.trigger_id)}
                      className="clinical-chip h-auto py-2 text-left leading-snug"
                    >
                      {tr.label}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <div>
          <label
            htmlFor={otherNoteId}
            className="block text-xs font-semibold text-ink-secondary"
          >
            Other recent cream, trigger, or note (Optional)
          </label>
          <input
            id={otherNoteId}
            type="text"
            value={caseCtx.other_trigger_note}
            onChange={(e) => onChangeOtherNote(e.target.value)}
            placeholder="e.g., Used an OTC steroid cream for 10 days..."
            className="clinical-input mt-2 text-xs sm:text-sm"
          />
        </div>
      </section>
    </div>
  );
}

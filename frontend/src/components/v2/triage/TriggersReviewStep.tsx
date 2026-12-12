"use client";

import React, { useId } from "react";
import { HeartPulse } from "lucide-react";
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

  const topMatches = Object.entries(triageRes.stage1_output.condition_probs)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4);

  return (
    <div className="space-y-6">
      <section aria-labelledby={visualHeadingId} className="clinical-bento p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3.5">
            <div className="upload-slot flex h-10 w-10 shrink-0 items-center justify-center rounded-well">
              <HeartPulse className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id={visualHeadingId} className="text-[17px] font-bold tracking-tight text-ink">
                Initial Visual Patterns
              </h2>
              <p className="mt-0.5 text-[13px] text-ink-secondary">
                Early skin patterns observed from your photos and symptoms before adding triggers.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onEditPhotos}
            className="clinical-btn clinical-btn-ghost px-3 text-xs text-primary-text"
          >
            Edit photos
          </button>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {topMatches.map(([condId, prob], idx) => (
            <div
              key={condId}
              className={`p-4 ${idx === 0 ? "clinical-card-highlight" : "clinical-well"}`}
            >
              <div className="flex items-center justify-between gap-2 text-[13px]">
                <span className="font-semibold capitalize text-ink">
                  {condId.replaceAll("_", " ")}
                </span>
                {idx === 0 && (
                  <span className="clinical-badge clinical-badge-info text-[11px]">
                    Closest visual match
                  </span>
                )}
              </div>
              <div className="clinical-meter-track mt-2.5">
                <div
                  className="clinical-meter-fill"
                  style={{ width: `${Math.max(8, Math.min(100, prob * 100))}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section aria-labelledby={triggerHeadingId} className="clinical-bento space-y-5 p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 id={triggerHeadingId} className="text-[17px] font-bold tracking-tight text-ink">
              Contributing Factors
            </h2>
            <p className="mt-0.5 text-[13px] text-ink-secondary">
              Select any recent exposures or habits that apply to you.
            </p>
          </div>
          <span className="clinical-badge clinical-badge-info tabular-nums">
            {caseCtx.active_triggers.length} selected
          </span>
        </div>

        <div className="space-y-4">
          {triageRes.dynamic_trigger_buckets.map((bucket) => (
            <div key={bucket.bucket_id} className="clinical-well space-y-3 p-4">
              <h3 className="text-[13px] font-bold text-ink">{bucket.title}</h3>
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

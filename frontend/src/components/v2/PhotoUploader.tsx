"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Loader2,
  Plus,
  RefreshCw,
  ShieldCheck,
  X,
} from "lucide-react";
import { fetchImagePreviewUrl, type QualityReport } from "@/lib/api";
import { SLOT_META } from "@/lib/constants";

interface PhotoUploaderProps {
  slots: Array<File | null>;
  onChange: (next: Array<File | null>) => void;
  enforceQualityGate: boolean;
  onToggleQualityGate: (v: boolean) => void;
  qualityReports?: QualityReport[];
  attentionWeights?: number[];
}

function needsServerPreview(file: File): boolean {
  const name = file.name.toLowerCase();
  const type = (file.type || "").toLowerCase();
  if (/\.(heic|heif|tif|tiff|bmp|dng|cr2|nef|avif)$/i.test(name)) return true;
  if (type && !["image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif"].includes(type)) {
    return true;
  }
  return false;
}

function extractQualityCues(report: QualityReport | undefined): string[] {
  if (!report) return [];
  const raw = report.retake_cues ?? report.issues;
  if (!Array.isArray(raw)) return [];
  return raw.map((item) => String(item).trim()).filter(Boolean);
}

export function PhotoUploader({
  slots,
  onChange,
  enforceQualityGate,
  onToggleQualityGate,
  qualityReports,
  attentionWeights,
}: PhotoUploaderProps) {
  const headingId = useId();
  const [previews, setPreviews] = useState<Array<string | null>>([null, null, null]);
  const [converting, setConverting] = useState<Array<boolean>>([false, false, false]);
  const [previewErr, setPreviewErr] = useState<Array<string | null>>([null, null, null]);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const inputsRef = useRef<Array<HTMLInputElement | null>>([null, null, null]);
  const fallbackUrlsRef = useRef<string[]>([]);

  useEffect(() => {
    let cancelled = false;
    const createdUrls: string[] = [];

    const resolveAll = async () => {
      const nextUrls: Array<string | null> = [null, null, null];
      const nextConv = [false, false, false];
      const nextErr: Array<string | null> = [null, null, null];

      slots.forEach((f, idx) => {
        if (!f) return;
        if (needsServerPreview(f)) {
          nextConv[idx] = true;
        } else {
          const u = URL.createObjectURL(f);
          createdUrls.push(u);
          nextUrls[idx] = u;
        }
      });

      setPreviews([...nextUrls]);
      setConverting([...nextConv]);
      setPreviewErr([...nextErr]);

      await Promise.all(
        slots.map(async (f, idx) => {
          if (!f || !needsServerPreview(f)) return;
          try {
            const converted = await fetchImagePreviewUrl(f);
            if (cancelled) {
              URL.revokeObjectURL(converted);
              return;
            }
            createdUrls.push(converted);
            setPreviews((prev) => {
              const copy = [...prev];
              copy[idx] = converted;
              return copy;
            });
          } catch {
            if (!cancelled) {
              setPreviewErr((prev) => {
                const copy = [...prev];
                copy[idx] = "Preview unavailable (will still analyze)";
                return copy;
              });
            }
          } finally {
            if (!cancelled) {
              setConverting((prev) => {
                const copy = [...prev];
                copy[idx] = false;
                return copy;
              });
            }
          }
        })
      );
    };

    resolveAll();

    return () => {
      cancelled = true;
      createdUrls.forEach((u) => URL.revokeObjectURL(u));
      fallbackUrlsRef.current.forEach((u) => URL.revokeObjectURL(u));
      fallbackUrlsRef.current = [];
    };
  }, [slots]);

  const handleImgDecodeError = async (idx: number) => {
    const f = slots[idx];
    if (!f || converting[idx]) return;
    setConverting((prev) => {
      const copy = [...prev];
      copy[idx] = true;
      return copy;
    });
    try {
      const converted = await fetchImagePreviewUrl(f);
      fallbackUrlsRef.current.push(converted);
      setPreviews((prev) => {
        const copy = [...prev];
        copy[idx] = converted;
        return copy;
      });
    } catch {
      setPreviewErr((prev) => {
        const copy = [...prev];
        copy[idx] = "Preview unavailable";
        return copy;
      });
    } finally {
      setConverting((prev) => {
        const copy = [...prev];
        copy[idx] = false;
        return copy;
      });
    }
  };

  const filledOrderMap = new Map<number, number>();
  let cursor = 0;
  slots.forEach((f, idx) => {
    if (f) {
      filledOrderMap.set(idx, cursor);
      cursor += 1;
    }
  });

  const setSlotFile = (idx: number, file: File | null) => {
    const next = [...slots];
    next[idx] = file;
    onChange(next);
  };

  const handleMultiPick = (startIdx: number, files: FileList | null) => {
    if (!files || files.length === 0) return;
    const picked = Array.from(files).filter(
      (f) =>
        f.type.startsWith("image/") ||
        /\.(heic|heif|jpg|jpeg|png|webp|bmp|tif|tiff|avif|gif)$/i.test(f.name)
    );
    if (picked.length === 0) return;
    const next = [...slots];
    if (picked.length === 1) {
      next[startIdx] = picked[0];
    } else {
      let pIdx = 0;
      for (let i = startIdx; i < 3 && pIdx < picked.length; i++) {
        next[i] = picked[pIdx++];
      }
    }
    onChange(next);
  };

  const filledCount = slots.filter(Boolean).length;

  const qualityIssueCues = Array.from(
    new Set(
      (qualityReports ?? [])
        .filter((r) => r.passed === false)
        .flatMap((r) => extractQualityCues(r))
    )
  );
  const hasQualityWarnings = Boolean(qualityReports?.some((r) => r.passed === false));

  return (
    <section aria-labelledby={headingId} className="clinical-bento p-5 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-3.5">
        <div className="flex items-start gap-3.5">
          <div className="upload-slot flex h-10 w-10 shrink-0 items-center justify-center rounded-well">
            <Camera className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 id={headingId} className="text-[17px] font-bold tracking-tight text-ink">
                Photo Capture Studio
              </h2>
              <span className="clinical-badge clinical-badge-neutral font-mono tabular-nums">
                {filledCount}/3 views
              </span>
            </div>
            <p className="mt-0.5 text-[13px] leading-relaxed text-ink-secondary">
              Frame 1–3 clear daylight views (macro close-up, regional context, 45° angle). Supports JPG, PNG, WebP, and HEIC.
            </p>
          </div>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={enforceQualityGate}
          onClick={() => onToggleQualityGate(!enforceQualityGate)}
          className={`clinical-btn min-h-11 px-3.5 text-xs ${
            enforceQualityGate
              ? "border-success-soft-border bg-success-soft text-success-soft-fg"
              : "clinical-btn-secondary"
          }`}
        >
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          Quality Gate: {enforceQualityGate ? "On" : "Off"}
        </button>
      </div>

      {/* Mobile: 2+1 compact layout (~290px total); Desktop: balanced 3-column viewfinder studio */}
      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
        {SLOT_META.map((meta, idx) => {
          const file = slots[idx];
          const preview = previews[idx];
          const isConv = converting[idx];
          const pErr = previewErr[idx];
          const apiPos = filledOrderMap.get(idx);
          const qReport = apiPos != null ? qualityReports?.[apiPos] : undefined;
          const attn = apiPos != null ? attentionWeights?.[apiPos] : undefined;
          const qPassed = qReport ? qReport.passed !== false : undefined;
          const isPrimarySlot = idx === 0;
          const isDragging = dragIndex === idx;

          return (
            <div
              key={meta.label}
              onDragOver={(e) => {
                e.preventDefault();
                setDragIndex(idx);
              }}
              onDragLeave={() => setDragIndex(null)}
              onDrop={(e) => {
                e.preventDefault();
                setDragIndex(null);
                handleMultiPick(idx, e.dataTransfer.files);
              }}
              className={`clinical-dropzone group relative overflow-hidden ${
                !file ? "viewfinder-corners" : ""
              } ${isPrimarySlot ? "col-span-2 sm:col-span-1" : "col-span-1"} ${
                isDragging ? "is-dragover is-active" : file ? "is-filled" : ""
              }`}
            >
              <input
                ref={(el) => {
                  inputsRef.current[idx] = el;
                }}
                type="file"
                aria-label={`Upload ${meta.label} photograph`}
                accept="image/*,.heic,.heif,.avif,.tif,.tiff,.bmp"
                multiple={idx === 0 && filledCount === 0}
                onChange={(e) => {
                  handleMultiPick(idx, e.target.files);
                  e.target.value = "";
                }}
                className="sr-only"
              />

              {file ? (
                <div className="flex flex-col">
                  <div
                    className={`viewfinder-corners is-filled relative w-full overflow-hidden bg-surface-muted ${
                      isPrimarySlot ? "aspect-[16/10] sm:aspect-[4/3]" : "aspect-[4/3]"
                    }`}
                  >
                    {isConv ? (
                      <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-surface-muted text-ink-secondary">
                        <Loader2
                          className="h-5 w-5 animate-spin text-primary-text"
                          aria-hidden="true"
                        />
                        <span className="text-[11px] font-medium">Converting preview...</span>
                      </div>
                    ) : preview ? (
                      <img
                        src={preview}
                        alt={`${meta.label}: ${file.name}`}
                        onError={() => handleImgDecodeError(idx)}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center bg-surface-muted p-3 text-center text-ink-secondary">
                        <Camera className="h-5 w-5 opacity-70" aria-hidden="true" />
                        <span className="mt-1.5 max-w-full truncate text-[11px] font-medium text-ink">
                          {file.name}
                        </span>
                        {pErr && (
                          <span className="mt-0.5 text-[11px] text-warning-text">{pErr}</span>
                        )}
                      </div>
                    )}

                    <div className="relative z-10 flex items-start justify-between gap-1 bg-gradient-to-b from-black/65 via-black/25 to-transparent p-2">
                      <span className="mt-1 ml-1 max-w-[calc(100%-52px)] truncate rounded-full bg-black/65 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-md">
                        {meta.label}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSlotFile(idx, null)}
                        aria-label={`Remove ${meta.label} photo`}
                        className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-black/65 text-white backdrop-blur-md transition-[background-color,transform] duration-150 hover:bg-danger"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5 px-3 py-1.5">
                    <div className="flex items-center justify-between gap-2">
                      {qPassed === true && (
                        <span className="clinical-badge clinical-badge-success px-2 py-0.5 text-[11px]">
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          Verified
                        </span>
                      )}
                      {qPassed === false && (
                        <span className="clinical-badge clinical-badge-warning px-2 py-0.5 text-[11px]">
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          Retake
                        </span>
                      )}
                      {qPassed === undefined && (
                        <span className="truncate font-mono text-[11px] font-medium text-ink-secondary">
                          {file.name.split(".").pop()?.toUpperCase() || "IMG"} ready
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => inputsRef.current[idx]?.click()}
                        aria-label={`Replace ${meta.label} photo`}
                        className="inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1 rounded-control px-2.5 text-xs font-semibold text-primary-text transition-colors duration-150 hover:bg-surface-hover"
                      >
                        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                        Replace
                      </button>
                    </div>

                    {attn != null && (
                      <div className="space-y-1 pb-1">
                        <div className="flex items-center justify-between text-[11px] text-ink-secondary">
                          <span>MIL attention</span>
                          <span className="font-mono font-semibold text-primary-text tabular-nums">
                            {(attn * 100).toFixed(1)}%
                          </span>
                        </div>
                        <div className="clinical-meter-track h-1.5">
                          <div
                            className="clinical-meter-fill"
                            style={{ width: `${Math.min(100, attn * 100)}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => inputsRef.current[idx]?.click()}
                  className={`flex w-full cursor-pointer flex-col items-center justify-center p-4 text-center ${
                    isPrimarySlot ? "min-h-[144px] sm:aspect-[4/3]" : "min-h-[136px] sm:aspect-[4/3]"
                  }`}
                >
                  <div className="clinical-hover-lift flex h-11 w-11 items-center justify-center rounded-full border border-line bg-surface text-primary-text shadow-xs transition-transform duration-150">
                    <Plus className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <p className="mt-2.5 text-[13px] font-semibold text-ink">
                    {meta.label}
                    {isPrimarySlot && (
                      <span className="ml-1.5 text-[11px] font-semibold text-primary-text">
                        · Required
                      </span>
                    )}
                  </p>
                  <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-ink-secondary">
                    {meta.hint}
                  </p>
                </button>
              )}
            </div>
          );
        })}
      </div>

      {hasQualityWarnings && (
        <div role="status" className="clinical-alert clinical-alert-warning mt-4 flex items-start gap-2.5">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning-text" aria-hidden="true" />
          <div>
            <p className="font-semibold">Photo quality check flagged a view</p>
            <p className="mt-0.5">
              {qualityIssueCues.length > 0
                ? qualityIssueCues.join(" · ")
                : "Retake in steady daylight with the lesion sharp and centered."}
            </p>
          </div>
        </div>
      )}

      {!enforceQualityGate && !hasQualityWarnings && (
        <p className="mt-3 text-xs text-ink-muted">
          Quality gate is off — blurry or dimly lit photos will be analyzed as uploaded.
        </p>
      )}
    </section>
  );
}

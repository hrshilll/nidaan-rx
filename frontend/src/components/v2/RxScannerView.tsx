"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import {
  AlertOctagon,
  AlertTriangle,
  BadgeCheck,
  FileText,
  IndianRupee,
  Loader2,
  Pill,
  ScanLine,
  Search,
  ShieldAlert,
  ShieldCheck,
  Upload,
  X,
} from "lucide-react";
import {
  fetchImagePreviewUrl,
  scanPrescriptionImage,
  searchPrescriptionText,
  type RxScanResponse,
} from "@/lib/api";

function needsServerPreview(file: File): boolean {
  const name = file.name.toLowerCase();
  const type = (file.type || "").toLowerCase();
  if (/\.(heic|heif|tif|tiff|bmp|avif)$/i.test(name)) return true;
  if (type && !["image/jpeg", "image/jpg", "image/png", "image/webp"].includes(type)) return true;
  return false;
}

const SAMPLE_QUERIES = [
  "Candid Cream 1%",
  "Terbinafine 1% Cream\nItraconazole 100mg Capsule",
  "Ketoconazole 2% Shampoo\nCetirizine 10mg Tablet",
];

export function RxScannerView() {
  const [mode, setMode] = useState<"photo" | "search">("photo");
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [convertingPreview, setConvertingPreview] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [queryText, setQueryText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<RxScanResponse | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const photoTabRef = useRef<HTMLButtonElement | null>(null);
  const searchTabRef = useRef<HTMLButtonElement | null>(null);

  const fileInputId = useId();
  const textareaId = useId();
  const photoTabId = useId();
  const searchTabId = useId();
  const photoPanelId = useId();
  const searchPanelId = useId();

  useEffect(() => {
    if (!file) {
      setPreviewUrl(null);
      return;
    }
    let cancelled = false;
    let objUrl: string | null = null;

    const loadPreview = async () => {
      if (needsServerPreview(file)) {
        setConvertingPreview(true);
        try {
          objUrl = await fetchImagePreviewUrl(file);
          if (!cancelled) setPreviewUrl(objUrl);
        } catch {
          if (!cancelled) setPreviewUrl(null);
        } finally {
          if (!cancelled) setConvertingPreview(false);
        }
      } else {
        objUrl = URL.createObjectURL(file);
        setPreviewUrl(objUrl);
      }
    };
    loadPreview();
    return () => {
      cancelled = true;
      if (objUrl) URL.revokeObjectURL(objUrl);
    };
  }, [file]);

  const handleScanPhoto = async () => {
    if (!file) {
      setError("Please upload a prescription photo first.");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const res = await scanPrescriptionImage(file);
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not read prescription photo.");
    } finally {
      setLoading(false);
    }
  };

  const handleSearchText = async (overrideQuery?: string) => {
    const q = (overrideQuery ?? queryText).trim();
    if (q.length < 2) {
      setError("Enter at least one medicine or ingredient name.");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const res = await searchPrescriptionText(q);
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Medicine lookup failed.");
    } finally {
      setLoading(false);
    }
  };

  const commercialTotal = result?.summary.commercial_total_inr ?? null;
  const pmbjpTotal = result?.summary.pmbjp_total_inr ?? null;
  const pmbjpCostRatio =
    commercialTotal != null && pmbjpTotal != null && commercialTotal > 0
      ? Math.min(100, Math.max(4, (pmbjpTotal / commercialTotal) * 100))
      : null;

  return (
    <div className="space-y-6">
      {/* Clean Apple Header */}
      <section className="clinical-hero-panel p-5 sm:p-6">
        <h1 className="text-[28px] sm:text-[32px] font-bold leading-[1.2] tracking-[-0.025em] text-ink">
          Prescription Scanner
        </h1>
        <p className="mt-1.5 max-w-[72ch] text-sm leading-relaxed text-ink-secondary">
          Upload a photo or enter medicine names to find affordable Jan Aushadhi generics and check medication interactions.
        </p>
      </section>

      {/* 12-Col Split Studio */}
      <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
        {/* Left: Upload / Search Controls */}
        <section className="clinical-bento p-5 sm:p-6 space-y-5 lg:col-span-5 lg:sticky lg:top-24">
          <div
            role="tablist"
            aria-label="Prescription lookup mode"
            className="clinical-segment grid w-full grid-cols-2"
          >
            <button
              ref={photoTabRef}
              id={photoTabId}
              role="tab"
              type="button"
              aria-selected={mode === "photo"}
              aria-controls={photoPanelId}
              onClick={() => {
                setMode("photo");
                setError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
                  e.preventDefault();
                  setMode("search");
                  setError(null);
                  searchTabRef.current?.focus();
                }
              }}
              className={`clinical-segment-item w-full ${
                mode === "photo" ? "is-active" : ""
              }`}
            >
              <ScanLine className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Scan Photo</span>
            </button>
            <button
              ref={searchTabRef}
              id={searchTabId}
              role="tab"
              type="button"
              aria-selected={mode === "search"}
              aria-controls={searchPanelId}
              onClick={() => {
                setMode("search");
                setError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
                  e.preventDefault();
                  setMode("photo");
                  setError(null);
                  photoTabRef.current?.focus();
                }
              }}
              className={`clinical-segment-item w-full ${
                mode === "search" ? "is-active" : ""
              }`}
            >
              <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Search Medicine</span>
            </button>
          </div>

          {error && (
            <div
              role="alert"
              className="clinical-alert clinical-alert-danger flex items-start gap-2.5"
            >
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {mode === "photo" ? (
            <div
              id={photoPanelId}
              role="tabpanel"
              aria-labelledby={photoTabId}
              className="space-y-4"
            >
              <label htmlFor={fileInputId} className="sr-only">
                Upload prescription photo
              </label>
              <input
                id={fileInputId}
                ref={fileInputRef}
                type="file"
                accept="image/*,.heic,.heif,.avif,.tif,.tiff,.bmp"
                onChange={(e) => {
                  const picked = e.target.files?.[0] ?? null;
                  setFile(picked);
                  setResult(null);
                  setError(null);
                  e.target.value = "";
                }}
                className="sr-only"
              />

              {!file ? (
                <button
                  type="button"
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    const dropped = e.dataTransfer.files?.[0] ?? null;
                    if (dropped) {
                      setFile(dropped);
                      setResult(null);
                      setError(null);
                    }
                  }}
                  onClick={() => fileInputRef.current?.click()}
                  className={`clinical-dropzone viewfinder-corners flex w-full cursor-pointer flex-col items-center justify-center px-6 py-10 sm:py-12 text-center ${
                    isDragging ? "is-dragover" : ""
                  }`}
                >
                  <div className="upload-slot flex h-12 w-12 items-center justify-center rounded-well">
                    <Upload className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <span className="mt-3 text-sm font-bold text-ink">
                    Drop a prescription photo or click to browse
                  </span>
                  <span className="mt-1 text-xs text-ink-secondary">
                    Supports printed & smartphone photos (JPG, PNG, WebP, HEIC).
                  </span>
                </button>
              ) : (
                <div className="clinical-well overflow-hidden">
                  <div className="viewfinder-corners is-filled relative flex min-h-[180px] max-h-[340px] items-center justify-center overflow-hidden bg-surface-muted p-3">
                    {convertingPreview ? (
                      <div className="flex h-48 items-center justify-center text-xs text-ink-secondary">
                        <Loader2
                          className="mr-2 h-4 w-4 animate-spin text-primary-text"
                          aria-hidden="true"
                        />
                        <span>Preparing preview...</span>
                      </div>
                    ) : previewUrl ? (
                      <img
                        src={previewUrl}
                        alt="Uploaded prescription preview"
                        className="mx-auto max-h-[316px] rounded-input object-contain"
                      />
                    ) : (
                      <div className="flex h-40 items-center justify-center text-xs text-ink-secondary">
                        <FileText className="mr-2 h-4 w-4" aria-hidden="true" />
                        <span>{file.name}</span>
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setFile(null);
                        setResult(null);
                      }}
                      aria-label="Remove prescription image"
                      className="clinical-icon-btn absolute right-3 top-3 z-10 shadow-[var(--shadow-xs)] hover:border-danger hover:text-danger-text"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="flex flex-col gap-3 border-t border-line bg-surface px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                    <span className="truncate text-xs font-medium text-ink-secondary">
                      {file.name}
                    </span>
                    <button
                      type="button"
                      disabled={loading}
                      onClick={handleScanPhoto}
                      className="clinical-btn clinical-btn-cta w-full sm:w-auto shrink-0"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                          <span>Reading prescription...</span>
                        </>
                      ) : (
                        <>
                          <ScanLine className="h-4 w-4" aria-hidden="true" />
                          <span>Scan & Find Generics</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div
              id={searchPanelId}
              role="tabpanel"
              aria-labelledby={searchTabId}
              className="space-y-4"
            >
              <div>
                <label htmlFor={textareaId} className="block text-xs font-semibold text-ink">
                  Enter medicine or ingredient names (one per line)
                </label>
                <textarea
                  id={textareaId}
                  rows={4}
                  value={queryText}
                  onChange={(e) => setQueryText(e.target.value)}
                  placeholder={"e.g.\nCandid Cream 1%\nItraconazole 100mg Capsule\nKetoconazole 2% Shampoo"}
                  className="clinical-input mt-1.5 min-h-[112px] leading-relaxed"
                />
              </div>

              <div className="space-y-2">
                <p className="text-xs font-medium text-ink-secondary">Examples</p>
                <div className="flex flex-wrap gap-2">
                  {SAMPLE_QUERIES.map((sq, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => {
                        setQueryText(sq);
                        handleSearchText(sq);
                      }}
                      className="clinical-chip text-xs"
                    >
                      Try: {sq.split("\n")[0]}
                    </button>
                  ))}
                </div>
              </div>

              <button
                type="button"
                disabled={loading}
                onClick={() => handleSearchText()}
                className="clinical-btn clinical-btn-cta w-full"
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Search className="h-4 w-4" aria-hidden="true" />
                )}
                <span>{loading ? "Searching..." : "Find Jan Aushadhi Generics"}</span>
              </button>
            </div>
          )}
        </section>

        {/* Right: Savings Hero + Side-by-Side Comparison */}
        <div className="space-y-5 lg:col-span-7">
          {!result ? (
            <section className="clinical-telemetry-rail p-6 sm:p-7 space-y-5">
              <div className="flex items-start gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-well border border-primary-soft-border bg-primary-soft text-primary-text">
                  <BadgeCheck className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-[17px] font-bold tracking-[-0.015em] text-ink">
                    Compare branded prescriptions against Jan Aushadhi generics
                  </h2>
                  <p className="mt-1 max-w-[60ch] text-[13px] leading-relaxed text-ink-secondary">
                    Upload a prescription photo or enter medicine names on the left to see generic prices, estimated savings, and interaction warnings.
                  </p>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="clinical-kpi-card">
                  <p className="text-xs font-semibold text-ink">1. Read Medicines</p>
                  <p className="mt-1 text-xs text-ink-secondary">
                    Identifies medicine names, active ingredients, and strengths.
                  </p>
                </div>
                <div className="clinical-kpi-card clinical-kpi-card-success">
                  <p className="text-xs font-semibold text-success-soft-fg">2. Compare Prices</p>
                  <p className="mt-1 text-xs text-ink-secondary">
                    Finds matching Jan Aushadhi generics and retail savings.
                  </p>
                </div>
                <div className="clinical-kpi-card clinical-kpi-card-warning">
                  <p className="text-xs font-semibold text-warning-soft-fg">3. Safety Checks</p>
                  <p className="mt-1 text-xs text-ink-secondary">
                    Flags allergies, pregnancy cautions, and drug interactions.
                  </p>
                </div>
              </div>
            </section>
          ) : (
            <div className="space-y-5">
              {/* Estimated Savings Hero */}
              <section className="clinical-hero-panel p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold text-success-soft-fg">Estimated Savings</p>
                    <div className="mt-1.5 flex flex-wrap items-baseline gap-2.5">
                      {result.summary.total_savings_inr != null ? (
                        <>
                          <span className="font-mono text-3xl sm:text-4xl font-bold text-success-text tabular-nums">
                            ₹{result.summary.total_savings_inr.toFixed(0)} saved
                          </span>
                          <span className="clinical-badge clinical-badge-solid-success text-xs tabular-nums">
                            Save {Math.round(result.summary.total_savings_pct ?? 0)}%
                          </span>
                        </>
                      ) : (
                        <span className="text-base font-semibold text-ink-secondary">
                          No generic price comparison available
                        </span>
                      )}
                    </div>
                  </div>

                  {commercialTotal != null && pmbjpTotal != null && (
                    <div className="flex items-center gap-4 text-xs tabular-nums">
                      <div>
                        <p className="text-ink-muted">Retail price</p>
                        <p className="font-mono text-sm font-semibold text-ink-secondary line-through">
                          ₹{commercialTotal.toFixed(0)}
                        </p>
                      </div>
                      <div>
                        <p className="text-success-soft-fg">Jan Aushadhi</p>
                        <p className="font-mono text-sm font-bold text-success-text">
                          ₹{pmbjpTotal.toFixed(0)}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {pmbjpCostRatio != null && (
                  <div className="clinical-meter-track">
                    <div
                      className="clinical-meter-fill clinical-meter-fill-success"
                      style={{ width: `${pmbjpCostRatio}%` }}
                    />
                  </div>
                )}
              </section>

              {/* 3-Tile KPI Strip */}
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="clinical-kpi-card">
                  <p className="text-xs font-semibold text-ink-secondary">Medicines Found</p>
                  <p className="mt-1 font-mono text-2xl font-bold text-ink tabular-nums">
                    {result.summary.detected_medicines}
                  </p>
                </div>

                <div className="clinical-kpi-card clinical-kpi-card-success">
                  <p className="text-xs font-semibold text-success-soft-fg">
                    Jan Aushadhi Matches
                  </p>
                  <p className="mt-1 font-mono text-2xl font-bold text-success-text tabular-nums">
                    {result.summary.pmbjp_matched_medicines}
                    <span className="ml-1.5 font-sans text-xs font-medium text-ink-secondary">
                      of {result.summary.detected_medicines}
                    </span>
                  </p>
                </div>

                <div
                  className={`clinical-kpi-card ${
                    result.summary.safety_alert_count > 0
                      ? "clinical-kpi-card-danger"
                      : "clinical-kpi-card-success"
                  }`}
                >
                  <p className="text-xs font-semibold text-ink-secondary">Safety Warnings</p>
                  <p className="mt-1 flex items-center gap-1.5 font-mono text-2xl font-bold tabular-nums">
                    <span
                      className={`inline-flex items-center gap-1.5 ${
                        result.summary.safety_alert_count > 0
                          ? "text-danger-text"
                          : "text-success-text"
                      }`}
                    >
                      {result.summary.safety_alert_count > 0 ? (
                        <ShieldAlert className="h-5 w-5 shrink-0" aria-hidden="true" />
                      ) : (
                        <ShieldCheck className="h-5 w-5 shrink-0" aria-hidden="true" />
                      )}
                      {result.summary.safety_alert_count}
                    </span>
                  </p>
                </div>
              </div>

              {/* Cross-Prescription Medication Interactions */}
              {result.cross_rx_ddi_alerts.length > 0 && (
                <div role="alert" className="clinical-alert-hardstop">
                  <div className="flex items-start gap-3.5">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-well bg-danger text-danger-fg">
                      <AlertOctagon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div className="min-w-0 space-y-1.5">
                      <h2 className="text-[15px] font-bold text-danger-soft-fg">
                        Medication Interactions
                      </h2>
                      {result.cross_rx_ddi_alerts.map((al, i) => (
                        <p key={i} className="text-[13px] leading-relaxed text-danger-soft-fg">
                          {al.message}
                        </p>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Empty State */}
              {!result.is_prescription && (
                <div className="clinical-bento p-8 text-center">
                  <ShieldCheck
                    className="mx-auto h-8 w-8 text-primary-text"
                    aria-hidden="true"
                  />
                  <h2 className="mt-2.5 text-base font-bold text-ink">
                    No Prescription Medicines Found
                  </h2>
                  <p className="mx-auto mt-1 max-w-[54ch] text-xs leading-relaxed text-ink-secondary">
                    Try a sharper, well-lit photo or enter medicine names directly using Search Medicine.
                  </p>
                </div>
              )}

              {/* Side-by-Side Prescribed vs Jan Aushadhi Match Cards */}
              {result.items.map((item, idx) => (
                <section
                  key={`${item.matched_name}-${idx}`}
                  className="clinical-bento p-5 space-y-4"
                >
                  {/* Per-drug Safety Alerts */}
                  {item.safety_alerts.length > 0 && (
                    <div className="space-y-2">
                      {item.safety_alerts.map((al, i) => (
                        <div
                          key={i}
                          role="alert"
                          className={`clinical-alert flex items-start gap-2.5 font-medium ${
                            al.severity === "BLOCK"
                              ? "clinical-alert-danger"
                              : "clinical-alert-warning"
                          }`}
                        >
                          {al.severity === "BLOCK" ? (
                            <ShieldAlert
                              className="mt-0.5 h-4 w-4 shrink-0"
                              aria-hidden="true"
                            />
                          ) : (
                            <AlertTriangle
                              className="mt-0.5 h-4 w-4 shrink-0"
                              aria-hidden="true"
                            />
                          )}
                          <span>{al.message}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="grid gap-4 md:grid-cols-12">
                    {/* Prescribed Side */}
                    <div className="clinical-well p-4 flex flex-col justify-between gap-3 md:col-span-5">
                      <div className="space-y-2.5">
                        <div className="flex items-start gap-2.5">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-input border border-primary-soft-border bg-primary-soft text-primary-text">
                            <Pill className="h-4 w-4" aria-hidden="true" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-[11px] font-semibold text-ink-muted">
                              Prescribed Medicine
                            </p>
                            <h2 className="text-[15px] font-bold text-ink break-words">
                              {item.matched_name}
                            </h2>
                          </div>
                        </div>

                        <p className="text-xs text-ink-secondary">{item.vehicle}</p>

                        <div className="flex flex-wrap gap-1.5">
                          {item.salts.map((s, i) => (
                            <span
                              key={i}
                              className="clinical-badge clinical-badge-neutral bg-surface capitalize"
                            >
                              {s.salt} {s.strength !== "N/A" ? `(${s.strength})` : ""}
                            </span>
                          ))}
                        </div>
                      </div>

                      {item.commercial_price_inr != null && (
                        <div className="flex items-center justify-between border-t border-line pt-2.5">
                          <span className="text-xs font-medium text-ink-secondary">
                            Retail Price
                          </span>
                          <span className="font-mono text-sm font-bold text-ink tabular-nums">
                            ₹{item.commercial_price_inr.toFixed(0)}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Jan Aushadhi Alternatives Side */}
                    <div className="md:col-span-7">
                      {item.pmbjp_matches.length > 0 ? (
                        <div className="h-full rounded-well border border-success-soft-border bg-success-soft p-4">
                          <div className="mb-3 flex items-center gap-1.5 text-xs font-bold text-success-soft-fg">
                            <BadgeCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>Jan Aushadhi Alternatives</span>
                          </div>
                          <div className="space-y-2.5">
                            {item.pmbjp_matches.map((m, mi) => (
                              <div
                                key={mi}
                                className="rounded-input border border-success-soft-border bg-surface p-3.5"
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <span className="min-w-0 text-[13px] font-bold text-ink break-words">
                                    {m.product_name}
                                  </span>
                                  {m.mrp_inr != null && (
                                    <span className="inline-flex shrink-0 items-center font-mono text-sm font-bold text-success-text tabular-nums">
                                      <IndianRupee className="h-3.5 w-3.5" aria-hidden="true" />
                                      {m.mrp_inr.toFixed(0)}
                                    </span>
                                  )}
                                </div>
                                <p className="mt-1 text-xs font-medium text-success-soft-fg">
                                  {m.equivalence_status}
                                </p>
                                <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs text-ink-secondary">
                                  <span>{m.vehicle}</span>
                                  {m.commercial_ref_inr != null && (
                                    <span className="font-mono text-ink-muted line-through tabular-nums">
                                      ₹{m.commercial_ref_inr.toFixed(0)}
                                    </span>
                                  )}
                                  {m.savings_pct != null && m.savings_pct > 0 && (
                                    <span className="clinical-badge clinical-badge-solid-success text-[11px] tabular-nums">
                                      Save {Math.round(m.savings_pct)}%
                                    </span>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div className="clinical-well flex h-full items-center px-4 py-4 text-xs text-ink-secondary">
                          No matching Jan Aushadhi generic found for this medicine.
                        </div>
                      )}
                    </div>
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

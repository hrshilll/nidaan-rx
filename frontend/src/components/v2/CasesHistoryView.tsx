"use client";

import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  Clock,
  Eye,
  FolderKanban,
  Loader2,
  Minus,
  Plus,
  Search,
  ShieldAlert,
  Trash2,
  TrendingDown,
  TrendingUp,
  X,
} from "lucide-react";
import {
  deleteCase,
  deleteCaseFollowup,
  fetchCase,
  logCaseFollowup,
  type CaseDetail,
  type CaseSummary,
  type FollowUpTrendValue,
} from "@/lib/api";
import { ClinicalReportView } from "./ClinicalReportView";

interface CasesHistoryViewProps {
  cases: CaseSummary[];
  isAuthenticated: boolean;
  onCaseDeleted?: (caseId: string) => void;
  onCasesRefresh?: () => void;
}

type CaseStatusFilter = "all" | "hard_stop" | "escalated" | "improving";

const FILTER_OPTIONS: Array<{ value: CaseStatusFilter; label: string }> = [
  { value: "all", label: "All" },
  { value: "hard_stop", label: "Hard Stop" },
  { value: "escalated", label: "Escalated" },
  { value: "improving", label: "Improving" },
];

const TREND_OPTIONS: Array<{
  value: FollowUpTrendValue;
  label: string;
  activeClass: string;
}> = [
  {
    value: "improving",
    label: "Improving",
    activeClass: "bg-accent text-accent-fg border-accent shadow-[var(--shadow-xs)]",
  },
  {
    value: "unchanged",
    label: "Unchanged",
    activeClass: "bg-warning text-warning-fg border-warning shadow-[var(--shadow-xs)]",
  },
  {
    value: "worsening",
    label: "Worsening",
    activeClass: "bg-danger text-danger-fg border-danger shadow-[var(--shadow-xs)]",
  },
];

function formatDateLabel(
  raw?: string | null,
  options: Intl.DateTimeFormatOptions = { dateStyle: "medium", timeStyle: "short" }
): string | null {
  if (!raw) return null;
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return null;
  try {
    return new Intl.DateTimeFormat("en-IN", options).format(parsed);
  } catch {
    return parsed.toLocaleDateString();
  }
}

function TrendBadge({
  trend,
  escalated,
  label,
}: {
  trend: string;
  escalated: boolean;
  label: string;
}) {
  const toneClass =
    escalated || trend === "worsening"
      ? "clinical-badge-danger"
      : trend === "unchanged"
      ? "clinical-badge-warning"
      : "clinical-badge-success";

  return (
    <span className={`clinical-badge whitespace-nowrap px-2.5 capitalize text-[11px] ${toneClass}`}>
      {trend === "improving" && <TrendingUp className="h-3 w-3 shrink-0" aria-hidden="true" />}
      {trend === "worsening" && <TrendingDown className="h-3 w-3 shrink-0" aria-hidden="true" />}
      {trend === "unchanged" && <Minus className="h-3 w-3 shrink-0" aria-hidden="true" />}
      <span>{label}</span>
    </span>
  );
}

function CaseStatusBadge({ c }: { c: CaseSummary }) {
  if (c.escalation_hard_stop) {
    return (
      <span className="clinical-badge clinical-badge-danger whitespace-nowrap px-2.5 text-[11px]">
        <AlertOctagon className="h-3 w-3 shrink-0" aria-hidden="true" />
        <span>Hard stop</span>
      </span>
    );
  }
  if (c.longitudinal_escalated) {
    return (
      <span className="clinical-badge clinical-badge-warning whitespace-nowrap px-2.5 text-[11px]">
        <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
        <span>Escalated (G8)</span>
      </span>
    );
  }
  if (c.is_ood) {
    return (
      <span className="clinical-badge clinical-badge-warning whitespace-nowrap px-2.5 text-[11px]">
        <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
        <span>OOD flag</span>
      </span>
    );
  }
  return (
    <span className="clinical-badge clinical-badge-success whitespace-nowrap px-2.5 text-[11px]">
      <CheckCircle2 className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>Complete</span>
    </span>
  );
}

function TrajectoryMeter({
  title,
  baseline,
  latest,
  latestDay,
  hasFollowup,
  toneWhenBaseline,
}: {
  title: string;
  baseline: number;
  latest: number;
  latestDay: number | null;
  hasFollowup: boolean;
  toneWhenBaseline: "primary" | "warning";
}) {
  const delta = latest - baseline;
  const baselinePct = Math.min(100, Math.max(0, (baseline / 10) * 100));
  const latestPct = Math.min(100, Math.max(0, (latest / 10) * 100));

  const latestFillClass = hasFollowup
    ? delta < 0
      ? "clinical-meter-fill-success"
      : delta > 0
      ? "clinical-meter-fill-danger"
      : toneWhenBaseline === "warning"
      ? "clinical-meter-fill-warning"
      : ""
    : toneWhenBaseline === "warning"
    ? "clinical-meter-fill-warning"
    : "";

  return (
    <div className="rounded-input border border-line bg-surface p-3.5 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-ink">{title}</span>
        {hasFollowup ? (
          <span
            className={`clinical-badge font-mono text-[11px] tabular-nums ${
              delta < 0
                ? "clinical-badge-success"
                : delta > 0
                ? "clinical-badge-danger"
                : "clinical-badge-neutral"
            }`}
          >
            {delta < 0 ? (
              <TrendingDown className="h-3 w-3 shrink-0" aria-hidden="true" />
            ) : delta > 0 ? (
              <TrendingUp className="h-3 w-3 shrink-0" aria-hidden="true" />
            ) : (
              <Minus className="h-3 w-3 shrink-0" aria-hidden="true" />
            )}
            <span>
              {delta === 0 ? "No change" : `${delta > 0 ? `+${delta}` : delta} pts`}
            </span>
          </span>
        ) : (
          <span className="clinical-badge clinical-badge-neutral text-[11px]">Baseline</span>
        )}
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[11px] text-ink-muted tabular-nums">
          <span>Day 0 baseline</span>
          <span className="font-mono font-semibold">{baseline}/10</span>
        </div>
        <div className="clinical-meter-track h-1.5">
          <div
            className="clinical-meter-fill bg-ink-muted/65"
            style={{ width: `${baselinePct}%` }}
          />
        </div>
      </div>

      {hasFollowup && (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-semibold text-ink tabular-nums">
            <span>Day {latestDay} check-in</span>
            <span className="font-mono font-bold text-primary-text">{latest}/10</span>
          </div>
          <div className="clinical-meter-track">
            <div
              className={`clinical-meter-fill ${latestFillClass}`}
              style={{ width: `${latestPct}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
}

export function CasesHistoryView({
  cases,
  isAuthenticated,
  onCaseDeleted,
  onCasesRefresh,
}: CasesHistoryViewProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<CaseDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Dashboard search & filter state
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<CaseStatusFilter>("all");

  // Follow-up form state
  const [formOpen, setFormOpen] = useState(false);
  const [fuDay, setFuDay] = useState<number>(7);
  const [fuTrend, setFuTrend] = useState<FollowUpTrendValue>("improving");
  const [fuItch, setFuItch] = useState<number>(3);
  const [fuPain, setFuPain] = useState<number>(0);
  const [fuNotes, setFuNotes] = useState("");
  const [submittingFu, setSubmittingFu] = useState(false);
  const [deletingFuId, setDeletingFuId] = useState<string | null>(null);
  const [fuError, setFuError] = useState<string | null>(null);

  const drawerRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const lastFocusedRef = useRef<HTMLElement | null>(null);
  const wasOpenRef = useRef(false);

  const searchId = useId();
  const drawerTitleId = useId();
  const dayId = useId();
  const trendLabelId = useId();
  const itchId = useId();
  const painId = useId();
  const notesId = useId();

  const kpis = useMemo(() => {
    const total = cases.length;
    const hardStops = cases.filter((c) => c.escalation_hard_stop).length;
    const escalated = cases.filter((c) => Boolean(c.longitudinal_escalated)).length;
    const improving = cases.filter(
      (c) =>
        (c.followup_count ?? 0) > 0 &&
        c.latest_followup_trend === "improving" &&
        !c.longitudinal_escalated &&
        !c.escalation_hard_stop
    ).length;
    return { total, hardStops, escalated, improving };
  }, [cases]);

  const filteredCases = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return cases.filter((c) => {
      if (statusFilter === "hard_stop" && !c.escalation_hard_stop) return false;
      if (statusFilter === "escalated" && !c.longitudinal_escalated) return false;
      if (
        statusFilter === "improving" &&
        !((c.followup_count ?? 0) > 0 && c.latest_followup_trend === "improving")
      ) {
        return false;
      }

      if (!q) return true;
      const haystack = [
        c.case_id,
        c.top_condition_name ?? "",
        c.top_condition_id ?? "",
        c.latest_followup_trend ?? "",
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [cases, searchQuery, statusFilter]);

  const closeDrawer = useCallback(() => {
    setSelectedId(null);
  }, []);

  useEffect(() => {
    if (selectedId) {
      wasOpenRef.current = true;
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";

      const raf = window.requestAnimationFrame(() => {
        closeBtnRef.current?.focus();
      });

      const onKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Escape") {
          e.preventDefault();
          closeDrawer();
        }
      };
      window.addEventListener("keydown", onKeyDown);

      return () => {
        window.cancelAnimationFrame(raf);
        window.removeEventListener("keydown", onKeyDown);
        document.body.style.overflow = prevOverflow;
      };
    }

    if (wasOpenRef.current) {
      wasOpenRef.current = false;
      const trigger = lastFocusedRef.current;
      lastFocusedRef.current = null;
      if (trigger && trigger.isConnected) {
        window.requestAnimationFrame(() => {
          trigger.focus();
        });
      }
    }
  }, [selectedId, closeDrawer]);

  const handleDrawerKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "Tab" || !drawerRef.current) return;
    const focusables = Array.from(
      drawerRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    ).filter((el) => el.offsetParent !== null || el.getClientRects().length > 0);

    if (focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = document.activeElement;

    if (e.shiftKey && (active === first || active === drawerRef.current)) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && active === last) {
      e.preventDefault();
      first.focus();
    }
  };

  const openCase = async (id: string, triggerEl?: HTMLElement | null) => {
    lastFocusedRef.current =
      triggerEl ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null);
    setSelectedId(id);
    setDetail(null);
    setError(null);
    setListError(null);
    setFormOpen(false);
    setFuError(null);
    setLoading(true);
    try {
      const data = await fetchCase(id);
      setDetail(data);
      const maxDay = (data.followups || []).reduce((m, f) => Math.max(m, f.followup_day), 0);
      const lastFu = data.followups?.[data.followups.length - 1];
      const nextDay = maxDay > 0 ? maxDay + 7 : 7;
      setFuDay(nextDay);
      setFuItch(lastFu?.itch_score ?? data.case_context?.itch_score ?? 3);
      setFuPain(lastFu?.pain_burning_score ?? data.case_context?.pain_burning_score ?? 0);
      setFuTrend("improving");
      setFuNotes("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load case.");
    } finally {
      setLoading(false);
    }
  };

  const handleLogFollowup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId || !detail) return;
    setFuError(null);
    setSubmittingFu(true);
    try {
      const res = await logCaseFollowup(selectedId, {
        followup_day: Math.max(1, Number(fuDay) || 1),
        followup_trend: fuTrend,
        itch_score: fuItch,
        pain_burning_score: fuPain,
        notes: fuNotes.trim(),
      });
      setDetail({
        ...detail,
        case_context: res.case_context,
        assessment: res.assessment,
        followups: res.followups,
      });
      setFuNotes("");
      setFormOpen(false);
      const newMax = res.followups.reduce((m, f) => Math.max(m, f.followup_day), 0);
      setFuDay(newMax + 7);
      onCasesRefresh?.();
    } catch (err) {
      setFuError(err instanceof Error ? err.message : "Could not log follow-up.");
    } finally {
      setSubmittingFu(false);
    }
  };

  const handleDeleteFollowup = async (followupId: string) => {
    if (!selectedId || !detail) return;
    setDeletingFuId(followupId);
    setFuError(null);
    try {
      const res = await deleteCaseFollowup(selectedId, followupId);
      setDetail({
        ...detail,
        case_context: res.case_context,
        assessment: res.assessment,
        followups: res.followups,
      });
      const newMax = res.followups.reduce((m, f) => Math.max(m, f.followup_day), 0);
      setFuDay(newMax > 0 ? newMax + 7 : 7);
      onCasesRefresh?.();
    } catch (err) {
      setFuError(err instanceof Error ? err.message : "Could not delete follow-up.");
    } finally {
      setDeletingFuId(null);
    }
  };

  const maxLoggedDay = (detail?.followups || []).reduce((m, f) => Math.max(m, f.followup_day), 0);
  const minNextDay = maxLoggedDay + 1;
  const dayInvalid = fuDay < minNextDay;

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (!isAuthenticated) return;
    setDeletingId(id);
    setListError(null);
    try {
      await deleteCase(id);
      if (selectedId === id) closeDrawer();
      onCaseDeleted?.(id);
    } catch (err) {
      setListError(err instanceof Error ? err.message : "Could not delete case.");
    } finally {
      setDeletingId(null);
    }
  };

  const willEscalatePreview =
    (fuDay >= 7 && fuTrend === "worsening") ||
    (fuDay >= 14 && (fuTrend === "unchanged" || fuTrend === "worsening"));

  const selectedSummary = selectedId
    ? cases.find((c) => c.case_id === selectedId) ?? null
    : null;
  const drawerConditionTitle =
    detail?.assessment?.top_matches?.[0]?.display_name ||
    selectedSummary?.top_condition_name ||
    selectedSummary?.top_condition_id ||
    "Clinical triage record";
  const drawerFormattedDate = formatDateLabel(
    detail?.created_at || selectedSummary?.created_at
  );

  const followupsList = detail?.followups || [];
  const latestFu = followupsList.length > 0 ? followupsList[followupsList.length - 1] : null;
  const baselineItch = detail?.case_context?.itch_score ?? 0;
  const baselinePain = detail?.case_context?.pain_burning_score ?? 0;
  const latestItch = latestFu?.itch_score ?? baselineItch;
  const latestPain = latestFu?.pain_burning_score ?? baselinePain;

  return (
    <>
      <div className="space-y-6">
        {/* Studio Header */}
        <section className="clinical-hero-panel p-5 sm:p-6">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h1 className="text-[28px] sm:text-[32px] font-bold leading-[1.2] tracking-[-0.025em] text-ink">
                Longitudinal Cases & Follow-Up Vault
              </h1>
              <p className="mt-1.5 max-w-[72ch] text-sm leading-relaxed text-ink-secondary">
                Open any saved case to inspect its clinical dossier, log Day 7 / Day 14 recovery check-ins, and run Gate 8 longitudinal escalation checks.
              </p>
            </div>
            <span className="clinical-badge clinical-badge-info bg-surface self-start lg:self-center">
              <FolderKanban className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="tabular-nums">
                {cases.length} saved record{cases.length === 1 ? "" : "s"}
              </span>
            </span>
          </div>
        </section>

        {/* 4-Tile Clinical KPI Strip */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="clinical-kpi-card">
            <p className="text-xs font-semibold text-ink-secondary">Total Cases</p>
            <p className="mt-1 font-mono text-2xl font-bold text-ink tabular-nums">
              {kpis.total}
            </p>
          </div>
          <div className="clinical-kpi-card clinical-kpi-card-success">
            <p className="text-xs font-semibold text-success-soft-fg">Improving</p>
            <p className="mt-1 font-mono text-2xl font-bold text-success-text tabular-nums">
              {kpis.improving}
            </p>
          </div>
          <div className="clinical-kpi-card clinical-kpi-card-warning">
            <p className="text-xs font-semibold text-warning-text">Gate-8 Escalated</p>
            <p className="mt-1 font-mono text-2xl font-bold text-warning-text tabular-nums">
              {kpis.escalated}
            </p>
          </div>
          <div className="clinical-kpi-card clinical-kpi-card-danger">
            <p className="text-xs font-semibold text-danger-text">Hard Stops</p>
            <p className="mt-1 font-mono text-2xl font-bold text-danger-text tabular-nums">
              {kpis.hardStops}
            </p>
          </div>
        </div>

        {listError && (
          <div
            role="alert"
            className="clinical-alert clinical-alert-danger flex items-center gap-2.5"
          >
            <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{listError}</span>
          </div>
        )}

        {/* Cases Dashboard Panel */}
        <section className="clinical-bento p-4 sm:p-6 space-y-5">
          {cases.length > 0 && (
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="relative w-full lg:max-w-sm">
                <label htmlFor={searchId} className="sr-only">
                  Search cases by ID or condition
                </label>
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                />
                <input
                  id={searchId}
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search Case ID (NRX-...) or condition..."
                  className="clinical-input pl-10"
                />
              </div>

              <div
                role="group"
                aria-label="Filter cases by clinical status"
                className="clinical-segment grid w-full grid-cols-2 sm:inline-grid sm:w-auto sm:grid-cols-4"
              >
                {FILTER_OPTIONS.map((opt) => {
                  const active = statusFilter === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setStatusFilter(opt.value)}
                      className={`clinical-segment-item whitespace-nowrap ${
                        active ? "is-active" : ""
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {cases.length === 0 ? (
            <div className="py-12 text-center">
              <Clock className="mx-auto h-7 w-7 text-ink-muted" aria-hidden="true" />
              <h2 className="mt-2.5 text-sm font-semibold text-ink">
                No triage assessments saved yet
              </h2>
              <p className="mx-auto mt-1 max-w-[54ch] text-xs leading-relaxed text-ink-secondary">
                Complete a clinical assessment to store its report, safety audit log, and follow-up timeline here.
              </p>
            </div>
          ) : filteredCases.length === 0 ? (
            <div className="clinical-well py-10 px-4 text-center space-y-3">
              <p className="text-sm font-semibold text-ink">
                No cases match your current search or filter
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setStatusFilter("all");
                }}
                className="clinical-btn clinical-btn-outline text-xs"
              >
                Clear filters
              </button>
            </div>
          ) : (
            <>
              {/* Mobile Card Stack (< md) */}
              <div className="space-y-3 md:hidden">
                {filteredCases.map((c) => {
                  const shortDate = formatDateLabel(c.created_at, { dateStyle: "medium" });
                  const conditionLabel =
                    c.top_condition_name || c.top_condition_id || "Pending condition";

                  return (
                    <article key={c.case_id} className="clinical-well p-4 space-y-3">
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="min-w-0">
                          <h2 className="text-[15px] font-bold text-ink break-words">
                            {conditionLabel}
                          </h2>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                            <span className="font-mono font-semibold text-ink-secondary">
                              {c.case_id}
                            </span>
                            {shortDate && <span className="tabular-nums">· {shortDate}</span>}
                          </div>
                        </div>
                        <CaseStatusBadge c={c} />
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-1.5">
                          <span className="text-ink-secondary">Confidence:</span>
                          <span className="font-mono font-bold text-primary-text tabular-nums">
                            {c.top_confidence != null
                              ? `${(c.top_confidence * 100).toFixed(1)}%`
                              : "—"}
                          </span>
                        </div>
                        {c.followup_count && c.followup_count > 0 ? (
                          <TrendBadge
                            trend={c.latest_followup_trend || "improving"}
                            escalated={Boolean(c.longitudinal_escalated)}
                            label={`Day ${c.latest_followup_day} · ${c.latest_followup_trend}${
                              c.longitudinal_escalated ? " (G8)" : ""
                            }`}
                          />
                        ) : (
                          <span className="clinical-badge clinical-badge-neutral text-[11px]">
                            Baseline
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 border-t border-line pt-3">
                        <button
                          type="button"
                          onClick={(e) => openCase(c.case_id, e.currentTarget)}
                          className="clinical-btn clinical-btn-outline flex-1 text-xs"
                        >
                          <Eye className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>Open case</span>
                        </button>
                        {isAuthenticated && (
                          <button
                            type="button"
                            disabled={deletingId === c.case_id}
                            onClick={(e) => handleDelete(e, c.case_id)}
                            aria-label={`Delete case ${c.case_id}`}
                            className="clinical-icon-btn shrink-0 border-line text-ink-muted hover:border-danger-soft-border hover:bg-danger-soft hover:text-danger-text"
                          >
                            {deletingId === c.case_id ? (
                              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                            ) : (
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            )}
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>

              {/* Desktop Table (>= md) */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-line text-ink-secondary">
                      <th className="whitespace-nowrap py-2.5 pr-2 font-semibold">Case ID</th>
                      <th className="px-2 py-2.5 font-semibold">Condition</th>
                      <th
                        className="whitespace-nowrap px-2 py-2.5 font-semibold"
                        title="Top differential confidence"
                      >
                        Conf.
                      </th>
                      <th className="whitespace-nowrap px-2 py-2.5 font-semibold">Follow-Up</th>
                      <th className="whitespace-nowrap px-2 py-2.5 font-semibold">Status</th>
                      <th className="whitespace-nowrap py-2.5 pl-2 text-right font-semibold">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {filteredCases.map((c) => {
                      const shortDate = formatDateLabel(c.created_at, { dateStyle: "medium" });
                      return (
                        <tr
                          key={c.case_id}
                          onClick={(e) =>
                            openCase(c.case_id, e.currentTarget.querySelector("button"))
                          }
                          className="cursor-pointer transition-[background-color] duration-[160ms] ease-[var(--ease-out)] hover:bg-surface-subtle"
                        >
                          <td className="whitespace-nowrap py-3.5 pr-2 align-middle">
                            <span className="block whitespace-nowrap font-mono font-semibold text-ink">
                              {c.case_id}
                            </span>
                            {shortDate && (
                              <span className="mt-0.5 block whitespace-nowrap text-[11px] text-ink-muted tabular-nums">
                                {shortDate}
                              </span>
                            )}
                          </td>
                          <td className="px-2 py-3.5 align-middle font-semibold text-ink">
                            {c.top_condition_name || c.top_condition_id || "—"}
                          </td>
                          <td className="whitespace-nowrap px-2 py-3.5 align-middle font-mono font-bold text-primary-text tabular-nums">
                            {c.top_confidence != null
                              ? `${(c.top_confidence * 100).toFixed(1)}%`
                              : "—"}
                          </td>
                          <td className="whitespace-nowrap px-2 py-3.5 align-middle">
                            {c.followup_count && c.followup_count > 0 ? (
                              <TrendBadge
                                trend={c.latest_followup_trend || "improving"}
                                escalated={Boolean(c.longitudinal_escalated)}
                                label={`Day ${c.latest_followup_day} · ${c.latest_followup_trend}${
                                  c.longitudinal_escalated ? " (G8)" : ""
                                }`}
                              />
                            ) : (
                              <span className="whitespace-nowrap text-xs text-ink-muted">Baseline</span>
                            )}
                          </td>
                          <td className="whitespace-nowrap px-2 py-3.5 align-middle">
                            <CaseStatusBadge c={c} />
                          </td>
                          <td className="whitespace-nowrap py-3.5 pl-2 align-middle text-right">
                            <div className="inline-flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openCase(c.case_id, e.currentTarget);
                                }}
                                aria-label={`Open case ${c.case_id}`}
                                className="clinical-btn clinical-btn-secondary gap-1.5 px-3 text-xs"
                              >
                                <Eye className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                <span>Open</span>
                              </button>
                              {isAuthenticated && (
                                <button
                                  type="button"
                                  disabled={deletingId === c.case_id}
                                  onClick={(e) => handleDelete(e, c.case_id)}
                                  aria-label={`Delete ${c.case_id}`}
                                  className="clinical-icon-btn border-line text-ink-muted hover:border-danger-soft-border hover:bg-danger-soft hover:text-danger-text"
                                >
                                  {deletingId === c.case_id ? (
                                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                                  ) : (
                                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                                  )}
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      </div>

      {/* Case Detail + Longitudinal Follow-Up Drawer */}
      {selectedId && (
        <div
          className="clinical-scrim fixed inset-0 z-50 flex justify-end"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeDrawer();
          }}
        >
          <div
            ref={drawerRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={drawerTitleId}
            tabIndex={-1}
            onKeyDown={handleDrawerKeyDown}
            className="clinical-drawer-panel flex h-full w-full max-w-2xl flex-col outline-none"
          >
            <div className="flex items-start justify-between gap-3 border-b border-line-strong bg-surface-elevated px-5 py-4">
              <div className="min-w-0">
                <h2
                  id={drawerTitleId}
                  className="truncate text-[17px] font-bold tracking-[-0.015em] text-ink"
                >
                  {drawerConditionTitle}
                </h2>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-ink-secondary">
                  <span className="clinical-badge clinical-badge-neutral font-mono text-[11px]">
                    {selectedId}
                  </span>
                  {drawerFormattedDate && (
                    <span className="tabular-nums">{drawerFormattedDate}</span>
                  )}
                </div>
              </div>
              <button
                ref={closeBtnRef}
                type="button"
                onClick={closeDrawer}
                aria-label="Close case drawer"
                className="clinical-icon-btn shrink-0"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
              {loading && (
                <div className="flex items-center justify-center py-16 text-xs text-ink-secondary">
                  <Loader2
                    className="mr-2 h-4 w-4 animate-spin text-primary-text"
                    aria-hidden="true"
                  />
                  <span>Loading case details...</span>
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="clinical-alert clinical-alert-danger flex items-center gap-2.5"
                >
                  <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              )}

              {detail && (
                <>
                  {/* Longitudinal Follow-Up Tracker (Gate 8) */}
                  <section className="clinical-bento p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-well border border-primary-soft-border bg-primary-soft text-primary-text">
                          <CalendarClock className="h-5 w-5" aria-hidden="true" />
                        </div>
                        <div>
                          <h3 className="text-[15px] font-bold text-ink">
                            Longitudinal Follow-Up Tracker (Gate 8)
                          </h3>
                          <p className="text-xs text-ink-secondary">
                            Escalates automatically if worsening at Day 7+ or unchanged at Day 14+.
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        aria-expanded={formOpen}
                        onClick={() => {
                          setFormOpen((v) => !v);
                          setFuError(null);
                        }}
                        className={`clinical-btn text-xs ${
                          formOpen ? "clinical-btn-secondary" : "clinical-btn-primary"
                        }`}
                      >
                        {formOpen ? (
                          <X className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Plus className="h-4 w-4" aria-hidden="true" />
                        )}
                        <span>{formOpen ? "Cancel" : "Log Follow-Up"}</span>
                      </button>
                    </div>

                    {/* Symptom Trajectory Comparison (Day 0 vs Latest Check-In) */}
                    <div className="clinical-well p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-ink">
                          <Activity className="h-4 w-4 text-primary-text" aria-hidden="true" />
                          <span>Symptom Trajectory Comparison</span>
                        </span>
                        <span className="text-[11px] font-medium text-ink-muted tabular-nums">
                          {latestFu
                            ? `Day 0 baseline → Day ${latestFu.followup_day}`
                            : "Log a Day 7 or Day 14 check-in to compare"}
                        </span>
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <TrajectoryMeter
                          title="Itch score"
                          baseline={baselineItch}
                          latest={latestItch}
                          latestDay={latestFu?.followup_day ?? null}
                          hasFollowup={Boolean(latestFu)}
                          toneWhenBaseline="primary"
                        />
                        <TrajectoryMeter
                          title="Pain / burning score"
                          baseline={baselinePain}
                          latest={latestPain}
                          latestDay={latestFu?.followup_day ?? null}
                          hasFollowup={Boolean(latestFu)}
                          toneWhenBaseline="warning"
                        />
                      </div>
                    </div>

                    {/* Timeline */}
                    <div className="space-y-3 border-l-2 border-line-strong pl-4">
                      <div className="clinical-well relative px-3.5 py-3">
                        <span
                          aria-hidden="true"
                          className="absolute -left-[22px] top-4 h-2.5 w-2.5 rounded-full bg-primary-text ring-4 ring-surface"
                        />
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="font-bold text-ink">Day 0 · Initial Triage</span>
                          <span className="font-mono text-xs text-ink-secondary tabular-nums">
                            Itch {baselineItch}/10 · Pain {baselinePain}/10
                          </span>
                        </div>
                      </div>

                      {followupsList.map((fu) => (
                        <div
                          key={fu.followup_id}
                          className={`relative rounded-well border px-3.5 py-3 ${
                            fu.escalated
                              ? "border-warning-soft-border bg-warning-soft text-warning-soft-fg"
                              : "border-line bg-surface text-ink"
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className={`absolute -left-[22px] top-4 h-2.5 w-2.5 rounded-full ring-4 ring-surface ${
                              fu.escalated
                                ? "bg-warning"
                                : fu.followup_trend === "improving"
                                ? "bg-success-text"
                                : "bg-primary-text"
                            }`}
                          />
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={`font-bold ${
                                  fu.escalated ? "text-warning-soft-fg" : "text-ink"
                                }`}
                              >
                                Day {fu.followup_day} Check-In
                              </span>
                              <TrendBadge
                                trend={fu.followup_trend}
                                escalated={fu.escalated}
                                label={fu.followup_trend}
                              />
                              {fu.escalated && (
                                <span className="clinical-badge clinical-badge-solid-warning text-[11px]">
                                  <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
                                  <span>Gate 8 Escalated</span>
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-2">
                              <span
                                className={`font-mono text-xs tabular-nums ${
                                  fu.escalated ? "text-warning-soft-fg" : "text-ink-secondary"
                                }`}
                              >
                                {fu.itch_score != null ? `Itch ${fu.itch_score}/10` : ""}
                                {fu.itch_score != null && fu.pain_burning_score != null ? " · " : ""}
                                {fu.pain_burning_score != null
                                  ? `Pain ${fu.pain_burning_score}/10`
                                  : ""}
                              </span>
                              <button
                                type="button"
                                disabled={deletingFuId === fu.followup_id}
                                onClick={() => handleDeleteFollowup(fu.followup_id)}
                                title={`Delete Day ${fu.followup_day} check-in`}
                                aria-label={`Delete Day ${fu.followup_day} check-in`}
                                className="clinical-icon-btn border-line text-ink-muted hover:border-danger-soft-border hover:bg-danger-soft hover:text-danger-text"
                              >
                                {deletingFuId === fu.followup_id ? (
                                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                                ) : (
                                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                                )}
                              </button>
                            </div>
                          </div>
                          {fu.notes && (
                            <p
                              className={`mt-1.5 text-xs leading-relaxed ${
                                fu.escalated ? "text-warning-soft-fg" : "text-ink-secondary"
                              }`}
                            >
                              {fu.notes}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>

                    {/* Log Follow-Up Form */}
                    {formOpen && (
                      <form onSubmit={handleLogFollowup} className="clinical-well space-y-4 p-4">
                        {fuError && (
                          <div
                            role="alert"
                            className="clinical-alert clinical-alert-danger flex items-center gap-2"
                          >
                            <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>{fuError}</span>
                          </div>
                        )}

                        <div className="grid gap-3 sm:grid-cols-12">
                          <div className="sm:col-span-4">
                            <label
                              htmlFor={dayId}
                              className="block text-xs font-semibold text-ink"
                            >
                              Follow-Up Day
                            </label>
                            <input
                              id={dayId}
                              type="number"
                              min={minNextDay}
                              max={365}
                              required
                              aria-invalid={dayInvalid}
                              value={fuDay}
                              onChange={(e) => setFuDay(Number(e.target.value) || minNextDay)}
                              className={`clinical-input mt-1.5 font-mono font-semibold tabular-nums ${
                                dayInvalid ? "border-danger focus:border-danger" : ""
                              }`}
                            />
                            {maxLoggedDay > 0 && (
                              <p
                                className={`mt-1 text-xs ${
                                  dayInvalid ? "font-semibold text-danger-text" : "text-ink-secondary"
                                }`}
                              >
                                Must be Day {minNextDay} or later
                              </p>
                            )}
                          </div>

                          <div className="sm:col-span-8">
                            <span
                              id={trendLabelId}
                              className="block text-xs font-semibold text-ink"
                            >
                              Clinical Progress Trend
                            </span>
                            <div
                              role="group"
                              aria-labelledby={trendLabelId}
                              className="mt-1.5 grid grid-cols-3 gap-2"
                            >
                              {TREND_OPTIONS.map((opt) => {
                                const selected = fuTrend === opt.value;
                                return (
                                  <button
                                    key={opt.value}
                                    type="button"
                                    aria-pressed={selected}
                                    onClick={() => setFuTrend(opt.value)}
                                    className={`min-h-11 cursor-pointer rounded-input border px-2.5 py-2 text-center text-xs font-semibold transition-[background-color,border-color,color,transform] duration-[160ms] ease-[var(--ease-out)] ${
                                      selected
                                        ? opt.activeClass
                                        : "border-line-control bg-surface text-ink hover:bg-surface-hover"
                                    }`}
                                  >
                                    {opt.label}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                          <div>
                            <div className="flex justify-between text-xs">
                              <label htmlFor={itchId} className="font-semibold text-ink-secondary">
                                Current Itch
                              </label>
                              <span className="font-mono font-bold text-primary-text tabular-nums">
                                {fuItch}/10
                              </span>
                            </div>
                            <input
                              id={itchId}
                              type="range"
                              min={0}
                              max={10}
                              value={fuItch}
                              onChange={(e) => setFuItch(Number(e.target.value))}
                              className="clinical-slider mt-2.5 w-full"
                            />
                          </div>

                          <div>
                            <div className="flex justify-between text-xs">
                              <label htmlFor={painId} className="font-semibold text-ink-secondary">
                                Current Pain / Burning
                              </label>
                              <span className="font-mono font-bold text-warning-text tabular-nums">
                                {fuPain}/10
                              </span>
                            </div>
                            <input
                              id={painId}
                              type="range"
                              min={0}
                              max={10}
                              value={fuPain}
                              onChange={(e) => setFuPain(Number(e.target.value))}
                              className="clinical-slider mt-2.5 w-full"
                            />
                          </div>
                        </div>

                        <div>
                          <label
                            htmlFor={notesId}
                            className="block text-xs font-semibold text-ink"
                          >
                            Progress Notes (Optional)
                          </label>
                          <input
                            id={notesId}
                            type="text"
                            maxLength={500}
                            value={fuNotes}
                            onChange={(e) => setFuNotes(e.target.value)}
                            placeholder="e.g., Border still expanding after 7 days of OTC cream..."
                            className="clinical-input mt-1.5"
                          />
                        </div>

                        {willEscalatePreview && (
                          <div className="clinical-alert clinical-alert-warning flex items-start gap-2.5">
                            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>
                              Gate 8 will trigger an in-person dermatologist escalation notice for Day {fuDay} ({fuTrend}).
                            </span>
                          </div>
                        )}

                        <div className="flex justify-end">
                          <button
                            type="submit"
                            disabled={submittingFu || dayInvalid}
                            className="clinical-btn clinical-btn-cta w-full sm:w-auto"
                          >
                            {submittingFu ? (
                              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                            ) : (
                              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                            )}
                            <span>
                              {submittingFu ? "Running Gate 8..." : "Save & Run Gate 8 Check"}
                            </span>
                          </button>
                        </div>
                      </form>
                    )}
                  </section>

                  <ClinicalReportView
                    assessment={detail.assessment}
                    caseId={selectedId}
                    patientAge={detail.profile?.age}
                  />
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AlertTriangle, Loader2, RefreshCw } from "lucide-react";
import {
  type AuthResponse,
  type AuthUser,
  type CaseContextInput,
  type CaseSummary,
  type ClinicalAssessmentResponse,
  type HealthResponse,
  type PatientProfileInput,
  type TriageStageResponse,
  clearAuthToken,
  fetchHealth,
  fetchMe,
  fetchRecentCases,
  getAuthToken,
  logoutUser,
  runStage1Triage,
  runStage2Assessment,
  saveUserProfile,
} from "@/lib/api";
import { ANATOMICAL_SITES, DEFAULT_CASE, DEFAULT_PROFILE } from "@/lib/constants";
import { AuthScreen } from "./AuthScreen";
import { CasesHistoryView } from "./CasesHistoryView";
import { ClinicalReportView } from "./ClinicalReportView";
import { PhotoUploader } from "./PhotoUploader";
import { ProfileSettingsView } from "./ProfileSettingsView";
import { RxScannerView } from "./RxScannerView";
import { LiveTelemetryRail } from "./triage/LiveTelemetryRail";
import { LocationSymptomsCard } from "./triage/LocationSymptomsCard";
import { RedFlagScreenCard } from "./triage/RedFlagScreenCard";
import { SafetyHistoryAccordion } from "./triage/SafetyHistoryAccordion";
import { SavedProfileSummaryCard } from "./triage/SavedProfileSummaryCard";
import { TriageActionDock } from "./triage/TriageActionDock";
import { TriageStepper } from "./triage/TriageStepper";
import { TriggersReviewStep } from "./triage/TriggersReviewStep";
import type { TopTab, TriageStep } from "./triage/types";
import { WorkbenchHeader } from "./triage/WorkbenchHeader";

function scrollToTop() {
  if (typeof window === "undefined") return;
  const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
}

export function NidaanWorkbench() {
  const [tab, setTab] = useState<TopTab>("triage");
  const [step, setStep] = useState<TriageStep>(1);

  const [user, setUser] = useState<AuthUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [weightUpdatedAt, setWeightUpdatedAt] = useState<string | null>(null);
  const [profileCompleted, setProfileCompleted] = useState<boolean>(true);
  const [profileDirtyForSync, setProfileDirtyForSync] = useState(false);
  const [syncingProfile, setSyncingProfile] = useState(false);

  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [backendOffline, setBackendOffline] = useState(false);
  const [cases, setCases] = useState<CaseSummary[]>([]);

  const [slots, setSlots] = useState<Array<File | null>>([null, null, null]);
  const [enforceQualityGate, setEnforceQualityGate] = useState(true);
  const [profile, setProfile] = useState<PatientProfileInput>(DEFAULT_PROFILE);
  const [caseCtx, setCaseCtx] = useState<CaseContextInput>(DEFAULT_CASE);
  const [historyOpen, setHistoryOpen] = useState(false);

  const [triageRes, setTriageRes] = useState<TriageStageResponse | null>(null);
  const [assessmentRes, setAssessmentRes] = useState<ClinicalAssessmentResponse | null>(null);
  const [savedCaseId, setSavedCaseId] = useState<string | null>(null);
  const [staleIntake, setStaleIntake] = useState(false);

  const [loadingStage1, setLoadingStage1] = useState(false);
  const [loadingStage2, setLoadingStage2] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadMeta = useCallback(async () => {
    try {
      const h = await fetchHealth();
      setHealth(h);
      setBackendOffline(false);

      let signedIn = false;
      if (getAuthToken()) {
        try {
          const me = await fetchMe();
          const completed = me.profile_completed ?? true;
          setUser(me.user);
          setProfile(me.profile);
          setWeightUpdatedAt(me.weight_updated_at);
          setProfileCompleted(completed);
          setProfileDirtyForSync(false);
          if (!completed) {
            setTab("profile");
          }
          signedIn = true;
        } catch {
          clearAuthToken();
          setUser(null);
        }
      }

      const c = signedIn ? await fetchRecentCases(20).catch(() => []) : [];
      setCases(c);
    } catch {
      setHealth(null);
      setBackendOffline(true);
    } finally {
      setAuthChecked(true);
    }
  }, []);

  useEffect(() => {
    loadMeta();
  }, [loadMeta]);

  const handleAuthSuccess = (res: AuthResponse) => {
    const completed = res.profile_completed ?? true;
    setUser(res.user);
    setProfile(res.profile);
    setWeightUpdatedAt(res.weight_updated_at);
    setProfileCompleted(completed);
    setProfileDirtyForSync(false);
    setStep(1);
    setTab(completed ? "triage" : "profile");
    scrollToTop();
    fetchRecentCases(20).then(setCases).catch(() => null);
  };

  useEffect(() => {
    if (user && !profileCompleted && tab !== "profile") {
      setTab("profile");
    }
  }, [user, profileCompleted, tab]);

  const handleSignOut = async () => {
    await logoutUser();
    setUser(null);
    setWeightUpdatedAt(null);
    setProfileCompleted(true);
    setSlots([null, null, null]);
    setEnforceQualityGate(true);
    setProfile(DEFAULT_PROFILE);
    setCaseCtx(DEFAULT_CASE);
    setHistoryOpen(false);
    setTriageRes(null);
    setAssessmentRes(null);
    setSavedCaseId(null);
    setStaleIntake(false);
    setProfileDirtyForSync(false);
    setErrorMsg(null);
    setCases([]);
    setStep(1);
    setTab("triage");
    scrollToTop();
  };

  const handleQuickSyncProfile = async () => {
    if (!user) return;
    setSyncingProfile(true);
    setErrorMsg(null);
    try {
      const res = await saveUserProfile(profile);
      setWeightUpdatedAt(res.weight_updated_at);
      setProfileDirtyForSync(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Could not update saved profile.");
    } finally {
      setSyncingProfile(false);
    }
  };

  const markStale = () => {
    if (triageRes) setStaleIntake(true);
  };

  const updateProfile = (patch: Partial<PatientProfileInput>) => {
    setProfile((prev) => ({ ...prev, ...patch }));
    if (user) setProfileDirtyForSync(true);
    markStale();
  };

  const updateCase = (patch: Partial<CaseContextInput>) => {
    setCaseCtx((prev) => ({ ...prev, ...patch }));
    markStale();
  };

  const toggleClimate = (tag: string) => {
    const exists = profile.climate_tags.includes(tag);
    updateProfile({
      climate_tags: exists
        ? profile.climate_tags.filter((t) => t !== tag)
        : [...profile.climate_tags, tag],
    });
  };

  const toggleTrigger = (triggerId: string) => {
    setCaseCtx((prev) => {
      const exists = prev.active_triggers.includes(triggerId);
      return {
        ...prev,
        active_triggers: exists
          ? prev.active_triggers.filter((id) => id !== triggerId)
          : [...prev.active_triggers, triggerId],
      };
    });
  };

  const activeFiles = slots.filter((f): f is File => f !== null);
  const safetyExtrasCount =
    profile.drug_allergies.length +
    profile.ongoing_oral_meds.length +
    profile.systemic_conditions.length +
    profile.current_routine_actives.length;

  const siteLabel =
    ANATOMICAL_SITES.find((s) => s.value === caseCtx.anatomical_site)?.label ||
    caseCtx.anatomical_site;

  const handleRunStage1 = async () => {
    setErrorMsg(null);
    if (activeFiles.length === 0) {
      setErrorMsg("Add at least 1 close-up lesion photo before continuing.");
      scrollToTop();
      return;
    }

    setLoadingStage1(true);
    try {
      const res = await runStage1Triage({
        files: activeFiles,
        profile,
        caseContext: { ...caseCtx, active_triggers: [], other_trigger_note: "" },
        enforceQualityGate,
      });
      setTriageRes(res);
      setAssessmentRes(null);
      setSavedCaseId(null);
      setStaleIntake(false);
      setBackendOffline(false);
      setStep(2);
      scrollToTop();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Stage-1 triage failed.";
      if (msg.toLowerCase().includes("failed to fetch")) {
        setBackendOffline(true);
        setErrorMsg(
          "Cannot reach the FastAPI server on port 8000. Start it with: PYTHONPATH=backend uvicorn app.main:app --reload --port 8000"
        );
      } else {
        setErrorMsg(msg);
      }
      scrollToTop();
    } finally {
      setLoadingStage1(false);
    }
  };

  const handleRunStage2 = async () => {
    if (!triageRes) return;
    setErrorMsg(null);
    setLoadingStage2(true);
    try {
      const res = await runStage2Assessment({
        profile,
        caseContext: { ...caseCtx, other_trigger_note: caseCtx.other_trigger_note || "" },
        stage1Output: triageRes.stage1_output,
        viewCount: activeFiles.length || 1,
        saveCase: true,
      });
      setAssessmentRes(res.assessment);
      setSavedCaseId(res.case_id);
      setStep(3);
      fetchRecentCases(20).then(setCases).catch(() => null);
      scrollToTop();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Stage-2 assessment failed.");
    } finally {
      setLoadingStage2(false);
    }
  };

  const resetForNewAssessment = () => {
    setSlots([null, null, null]);
    setCaseCtx(DEFAULT_CASE);
    if (!user) setProfile(DEFAULT_PROFILE);
    setTriageRes(null);
    setAssessmentRes(null);
    setSavedCaseId(null);
    setStaleIntake(false);
    setErrorMsg(null);
    setStep(1);
    scrollToTop();
  };

  const navItems: Array<[TopTab, string]> = user
    ? [
        ["triage", "Assessment"],
        ["rx", "Scan Rx"],
        ["profile", "My Profile"],
        ["cases", `Cases (${cases.length})`],
      ]
    : [
        ["triage", "Assessment"],
        ["cases", `Cases (${cases.length})`],
      ];

  if (!authChecked) {
    return (
      <div className="clinical-canvas-bg flex min-h-screen items-center justify-center text-sm text-ink-secondary">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-primary-text" aria-hidden="true" />
        Checking session...
      </div>
    );
  }

  if (!user) {
    return (
      <AuthScreen
        backendOffline={backendOffline}
        onRetryHealth={loadMeta}
        onSuccess={handleAuthSuccess}
      />
    );
  }

  return (
    <div
      className={`clinical-canvas-bg min-h-screen text-ink ${
        tab === "triage" && step !== 3 ? "pb-28 lg:pb-14" : "pb-14"
      }`}
    >
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>

      <WorkbenchHeader
        user={user}
        profileCompleted={profileCompleted}
        health={health}
        backendOffline={backendOffline}
        tab={tab}
        navItems={navItems}
        onSelectTab={setTab}
        onRetryHealth={loadMeta}
        onSignOut={handleSignOut}
      />

      <main
        id="main-content"
        tabIndex={-1}
        className="clinical-studio-container px-4 pt-5 focus:outline-none sm:px-6 sm:pt-7"
      >
        {backendOffline && (
          <div
            role="status"
            className="clinical-alert clinical-alert-warning mb-6 flex flex-wrap items-center justify-between gap-3"
          >
            <div className="flex items-start gap-2.5">
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0 text-warning-text"
                aria-hidden="true"
              />
              <div>
                <p className="font-semibold">Backend server offline on port 8000</p>
                <code className="mt-0.5 block font-mono text-[11px]">
                  PYTHONPATH=backend uvicorn app.main:app --reload --port 8000
                </code>
              </div>
            </div>
            <button
              type="button"
              onClick={loadMeta}
              className="clinical-btn clinical-btn-warning px-4 text-xs"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Reconnect
            </button>
          </div>
        )}

        {tab === "triage" && (
          <div className="space-y-6">
            <TriageStepper
              step={step}
              hasTriageResult={Boolean(triageRes)}
              hasAssessmentResult={Boolean(assessmentRes)}
              profile={profile}
              health={health}
              backendOffline={backendOffline}
              onSelectStep={setStep}
            />

            {errorMsg && (
              <div
                role="alert"
                className="clinical-alert clinical-alert-danger flex flex-wrap items-center justify-between gap-3 font-medium"
              >
                <span>{errorMsg}</span>
                {step === 1 &&
                  enforceQualityGate &&
                  errorMsg.toLowerCase().includes("quality gate") && (
                    <button
                      type="button"
                      onClick={() => {
                        setEnforceQualityGate(false);
                        setErrorMsg(null);
                      }}
                      className="clinical-btn clinical-btn-outline shrink-0 px-3.5 text-xs"
                    >
                      Turn off Quality Gate
                    </button>
                  )}
              </div>
            )}

            {(step === 1 || step === 2) && (
              <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
                <div className="clinical-stagger space-y-6 lg:col-span-7">
                  {step === 1 && (
                    <>
                      <PhotoUploader
                        slots={slots}
                        onChange={(next) => {
                          setSlots(next);
                          markStale();
                        }}
                        enforceQualityGate={enforceQualityGate}
                        onToggleQualityGate={setEnforceQualityGate}
                        qualityReports={triageRes?.quality_reports}
                        attentionWeights={triageRes?.view_attention_weights}
                      />

                      <LocationSymptomsCard caseCtx={caseCtx} onUpdateCase={updateCase} />

                      <RedFlagScreenCard
                        redFlags={caseCtx.red_flags}
                        onToggleRedFlag={(key, value) =>
                          updateCase({
                            red_flags: { ...caseCtx.red_flags, [key]: value },
                          })
                        }
                      />

                      <SavedProfileSummaryCard
                        profile={profile}
                        hasUser={Boolean(user)}
                        profileDirtyForSync={profileDirtyForSync}
                        syncingProfile={syncingProfile}
                        onUpdateProfile={updateProfile}
                        onToggleClimate={toggleClimate}
                        onQuickSyncProfile={handleQuickSyncProfile}
                      />

                      <SafetyHistoryAccordion
                        profile={profile}
                        open={historyOpen}
                        safetyExtrasCount={safetyExtrasCount}
                        onToggle={() => setHistoryOpen((prev) => !prev)}
                        onUpdateProfile={updateProfile}
                      />
                    </>
                  )}

                  {step === 2 && triageRes && (
                    <TriggersReviewStep
                      triageRes={triageRes}
                      caseCtx={caseCtx}
                      onEditPhotos={() => setStep(1)}
                      onToggleTrigger={toggleTrigger}
                      onChangeOtherNote={(other_trigger_note) =>
                        setCaseCtx((prev) => ({ ...prev, other_trigger_note }))
                      }
                    />
                  )}
                </div>

                <aside aria-label="Live case telemetry" className="lg:sticky lg:top-24 lg:col-span-5">
                  <LiveTelemetryRail
                    step={step}
                    photoCount={activeFiles.length}
                    caseCtx={caseCtx}
                    profile={profile}
                    staleIntake={staleIntake}
                    loadingStage1={loadingStage1}
                    loadingStage2={loadingStage2}
                    onRunStage1={handleRunStage1}
                    onRunStage2={handleRunStage2}
                    onBackToStep1={() => setStep(1)}
                  />
                </aside>
              </div>
            )}

            {step === 3 && assessmentRes && (
              <ClinicalReportView
                assessment={assessmentRes}
                caseId={savedCaseId}
                backbone={triageRes?.backbone}
                patientAge={profile.age}
              />
            )}

            <TriageActionDock
              step={step}
              photoCount={activeFiles.length}
              siteLabel={siteLabel}
              monkTone={profile.monk_skin_tone}
              staleIntake={staleIntake}
              loadingStage1={loadingStage1}
              loadingStage2={loadingStage2}
              onRunStage1={handleRunStage1}
              onRunStage2={handleRunStage2}
              onBackToStep={setStep}
              onResetAssessment={resetForNewAssessment}
            />
          </div>
        )}

        {tab === "profile" && user && (
          <ProfileSettingsView
            user={user}
            profile={profile}
            weightUpdatedAt={weightUpdatedAt}
            isOnboarding={!profileCompleted}
            onProfileSaved={(nextP, nextW) => {
              const wasOnboarding = !profileCompleted;
              setProfile(nextP);
              setWeightUpdatedAt(nextW);
              setProfileCompleted(true);
              setProfileDirtyForSync(false);
              if (wasOnboarding) {
                setTab("triage");
                setStep(1);
                scrollToTop();
              }
            }}
            onSignOut={handleSignOut}
          />
        )}

        {tab === "rx" && <RxScannerView />}

        {tab === "cases" && (
          <CasesHistoryView
            cases={cases}
            isAuthenticated={Boolean(user)}
            onCaseDeleted={(id) => setCases((prev) => prev.filter((c) => c.case_id !== id))}
            onCasesRefresh={() => fetchRecentCases(20).then(setCases).catch(() => null)}
          />
        )}
      </main>
    </div>
  );
}

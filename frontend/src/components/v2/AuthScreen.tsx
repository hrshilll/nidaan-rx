"use client";

import React, { useRef, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  AtSign,
  BadgeCheck,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  RefreshCw,
  ShieldCheck,
  Sun,
  User,
} from "lucide-react";
import {
  loginUser,
  registerUser,
  setAuthToken,
  type AuthResponse,
} from "@/lib/api";
import { MONK_SWATCHES } from "@/lib/constants";
import { ThemeToggle } from "./ThemeToggle";

export interface AuthScreenProps {
  onSuccess: (res: AuthResponse) => void;
  backendOffline?: boolean;
  onRetryHealth?: () => void;
}

export interface AuthCredentialsFormProps {
  idPrefix: string;
  onSuccess: (res: AuthResponse) => void;
  onModeChange?: (mode: "login" | "register") => void;
  showModeFooterLink?: boolean;
  compact?: boolean;
}

type AuthFieldKey = "fullName" | "username" | "email" | "password";
type FieldErrors = Partial<Record<AuthFieldKey, string>>;
type ShowcaseTab = "safety" | "pmbjp" | "monk";

const EMAIL_REGEX = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const USERNAME_REGEX = /^[a-zA-Z0-9_.-]{3,30}$/;

const SHOWCASE_TABS: Array<{ id: ShowcaseTab; label: string }> = [
  { id: "safety", label: "12-Gate Safety" },
  { id: "pmbjp", label: "Jan Aushadhi 81%" },
  { id: "monk", label: "Monk Calibration" },
];

export function AuthCredentialsForm({
  idPrefix,
  onSuccess,
  onModeChange,
  showModeFooterLink = true,
  compact = false,
}: AuthCredentialsFormProps) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [loginBy, setLoginBy] = useState<"email" | "username">("email");
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const errorAlertRef = useRef<HTMLDivElement>(null);

  const summaryErrorId = `${idPrefix}-error-summary`;
  const tabLoginId = `${idPrefix}-tab-login`;
  const tabRegisterId = `${idPrefix}-tab-register`;
  const tabPanelId = `${idPrefix}-tabpanel`;
  const fullNameId = `${idPrefix}-fullname`;
  const fullNameErrorId = `${idPrefix}-fullname-error`;
  const usernameId = `${idPrefix}-username`;
  const usernameHintId = `${idPrefix}-username-hint`;
  const usernameErrorId = `${idPrefix}-username-error`;
  const emailId = `${idPrefix}-email`;
  const emailErrorId = `${idPrefix}-email-error`;
  const passwordId = `${idPrefix}-password`;
  const passwordErrorId = `${idPrefix}-password-error`;

  const switchMode = (next: "login" | "register") => {
    setMode(next);
    setError(null);
    setFieldErrors({});
    onModeChange?.(next);
  };

  const switchLoginBy = (next: "email" | "username") => {
    setLoginBy(next);
    setError(null);
    setFieldErrors({});
  };

  const clearFieldError = (key: AuthFieldKey) => {
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
    if (error) setError(null);
  };

  const focusFirstProblem = (firstFieldId?: string) => {
    window.requestAnimationFrame(() => {
      if (firstFieldId) {
        const el = document.getElementById(firstFieldId);
        if (el instanceof HTMLElement) {
          el.focus();
          return;
        }
      }
      errorAlertRef.current?.focus();
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFieldErrors({});

    const cleanName = fullName.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanUsername = username.trim().toLowerCase();

    const nextFieldErrors: FieldErrors = {};
    let firstInvalidFieldId: string | undefined;

    if (mode === "register") {
      if (cleanName.length < 2 || cleanName.length > 100) {
        nextFieldErrors.fullName = "Full name must be between 2 and 100 characters.";
        firstInvalidFieldId ??= fullNameId;
      }
      if (!USERNAME_REGEX.test(cleanUsername)) {
        nextFieldErrors.username =
          "Username must be 3–30 characters using only letters, numbers, '.', '_' or '-'.";
        firstInvalidFieldId ??= usernameId;
      }
      if (!EMAIL_REGEX.test(cleanEmail)) {
        nextFieldErrors.email = "Please enter a valid email address.";
        firstInvalidFieldId ??= emailId;
      }
      if (password.length < 6 || password.length > 128 || !password.trim()) {
        nextFieldErrors.password = "Password must be 6–128 characters and cannot be blank.";
        firstInvalidFieldId ??= passwordId;
      }
    } else {
      if (loginBy === "email") {
        if (!EMAIL_REGEX.test(cleanEmail)) {
          nextFieldErrors.email = "Please enter a valid email address.";
          firstInvalidFieldId ??= emailId;
        }
      } else if (!USERNAME_REGEX.test(cleanUsername)) {
        nextFieldErrors.username =
          "Please enter a valid username (3–30 characters, no spaces).";
        firstInvalidFieldId ??= usernameId;
      }
      if (!password) {
        nextFieldErrors.password = "Please enter your password.";
        firstInvalidFieldId ??= passwordId;
      }
    }

    const firstMessage = Object.values(nextFieldErrors)[0];
    if (firstMessage) {
      setFieldErrors(nextFieldErrors);
      setError(firstMessage);
      focusFirstProblem(firstInvalidFieldId);
      return;
    }

    setLoading(true);
    try {
      const res =
        mode === "register"
          ? await registerUser({
              email: cleanEmail,
              username: cleanUsername,
              password,
              full_name: cleanName,
            })
          : await loginUser({
              identifier: loginBy === "email" ? cleanEmail : cleanUsername,
              login_by: loginBy,
              password,
            });

      setAuthToken(res.access_token);
      setFullName("");
      setUsername("");
      setEmail("");
      setPassword("");
      setShowPassword(false);
      onSuccess(res);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Authentication failed.";
      if (msg.toLowerCase().includes("failed to fetch")) {
        setError(
          "Cannot reach the Nidaan-Rx API server on port 8000. Start FastAPI and retry."
        );
      } else {
        setError(msg);
      }
      window.requestAnimationFrame(() => errorAlertRef.current?.focus());
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div
        role="tablist"
        aria-label="Authentication mode"
        className={`clinical-nav-rail grid grid-cols-2 gap-1 ${compact ? "mt-5" : "mt-6"}`}
      >
        <button
          id={tabLoginId}
          type="button"
          role="tab"
          aria-selected={mode === "login"}
          aria-controls={tabPanelId}
          onClick={() => switchMode("login")}
          className={`clinical-nav-pill w-full text-[13px] ${
            mode === "login" ? "is-active" : ""
          }`}
        >
          Sign In
        </button>
        <button
          id={tabRegisterId}
          type="button"
          role="tab"
          aria-selected={mode === "register"}
          aria-controls={tabPanelId}
          onClick={() => switchMode("register")}
          className={`clinical-nav-pill w-full text-[13px] ${
            mode === "register" ? "is-active" : ""
          }`}
        >
          Create Account
        </button>
      </div>

      <div
        id={tabPanelId}
        role="tabpanel"
        aria-labelledby={mode === "login" ? tabLoginId : tabRegisterId}
      >
        {error && (
          <div
            id={summaryErrorId}
            ref={errorAlertRef}
            tabIndex={-1}
            role="alert"
            className="clinical-alert clinical-alert-danger mt-5 flex items-start gap-2.5 text-[13px] font-medium focus-visible:outline-2 focus-visible:outline-ring"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger-text" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <form noValidate onSubmit={handleSubmit} className={`${compact ? "mt-5 space-y-4" : "mt-6 space-y-4"}`}>
          {mode === "login" && (
            <fieldset className="min-w-0">
              <legend className="mb-1.5 block text-xs font-semibold text-ink-secondary">
                Sign in using
              </legend>
              <div className="clinical-segment grid w-full grid-cols-2">
                <button
                  type="button"
                  aria-pressed={loginBy === "email"}
                  onClick={() => switchLoginBy("email")}
                  className={`clinical-segment-item w-full ${
                    loginBy === "email" ? "is-active" : ""
                  }`}
                >
                  Email
                </button>
                <button
                  type="button"
                  aria-pressed={loginBy === "username"}
                  onClick={() => switchLoginBy("username")}
                  className={`clinical-segment-item w-full ${
                    loginBy === "username" ? "is-active" : ""
                  }`}
                >
                  Username
                </button>
              </div>
            </fieldset>
          )}

          {mode === "register" && (
            <div>
              <label htmlFor={fullNameId} className="block text-xs font-semibold text-ink">
                Full Name
              </label>
              <div className="relative mt-1.5">
                <User
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                  aria-hidden="true"
                />
                <input
                  id={fullNameId}
                  type="text"
                  required
                  minLength={2}
                  maxLength={100}
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => {
                    setFullName(e.target.value);
                    clearFieldError("fullName");
                  }}
                  placeholder="Enter your full name"
                  aria-invalid={Boolean(fieldErrors.fullName)}
                  aria-describedby={
                    [fieldErrors.fullName ? fullNameErrorId : null, error ? summaryErrorId : null]
                      .filter(Boolean)
                      .join(" ") || undefined
                  }
                  className={`clinical-input pl-10 pr-3.5 ${
                    fieldErrors.fullName ? "border-danger" : ""
                  }`}
                />
              </div>
              {fieldErrors.fullName && (
                <p id={fullNameErrorId} className="mt-1.5 text-xs font-medium text-danger-text">
                  {fieldErrors.fullName}
                </p>
              )}
            </div>
          )}

          {(mode === "register" || loginBy === "username") && (
            <div>
              <label htmlFor={usernameId} className="block text-xs font-semibold text-ink">
                Username
              </label>
              <div className="relative mt-1.5">
                <AtSign
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                  aria-hidden="true"
                />
                <input
                  id={usernameId}
                  type="text"
                  required
                  minLength={3}
                  maxLength={30}
                  pattern="[a-zA-Z0-9_.-]{3,30}"
                  title="3–30 characters: letters, numbers, '.', '_' or '-'"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value.replace(/\s+/g, ""));
                    clearFieldError("username");
                  }}
                  placeholder="e.g. harshil_01"
                  aria-invalid={Boolean(fieldErrors.username)}
                  aria-describedby={
                    [
                      fieldErrors.username ? usernameErrorId : null,
                      mode === "register" ? usernameHintId : null,
                      error ? summaryErrorId : null,
                    ]
                      .filter(Boolean)
                      .join(" ") || undefined
                  }
                  className={`clinical-input pl-10 pr-3.5 ${
                    fieldErrors.username ? "border-danger" : ""
                  }`}
                />
              </div>
              {mode === "register" && (
                <p id={usernameHintId} className="mt-1 text-xs text-ink-muted">
                  3–30 characters using letters, numbers, dots, underscores, or hyphens.
                </p>
              )}
              {fieldErrors.username && (
                <p id={usernameErrorId} className="mt-1.5 text-xs font-medium text-danger-text">
                  {fieldErrors.username}
                </p>
              )}
            </div>
          )}

          {(mode === "register" || loginBy === "email") && (
            <div>
              <label htmlFor={emailId} className="block text-xs font-semibold text-ink">
                Email Address
              </label>
              <div className="relative mt-1.5">
                <Mail
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                  aria-hidden="true"
                />
                <input
                  id={emailId}
                  type="email"
                  required
                  maxLength={160}
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    clearFieldError("email");
                  }}
                  placeholder="you@example.com"
                  aria-invalid={Boolean(fieldErrors.email)}
                  aria-describedby={
                    [fieldErrors.email ? emailErrorId : null, error ? summaryErrorId : null]
                      .filter(Boolean)
                      .join(" ") || undefined
                  }
                  className={`clinical-input pl-10 pr-3.5 ${
                    fieldErrors.email ? "border-danger" : ""
                  }`}
                />
              </div>
              {fieldErrors.email && (
                <p id={emailErrorId} className="mt-1.5 text-xs font-medium text-danger-text">
                  {fieldErrors.email}
                </p>
              )}
            </div>
          )}

          <div>
            <label htmlFor={passwordId} className="block text-xs font-semibold text-ink">
              Password
            </label>
            <div className="relative mt-1.5">
              <Lock
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
                aria-hidden="true"
              />
              <input
                id={passwordId}
                type={showPassword ? "text" : "password"}
                required
                minLength={6}
                maxLength={128}
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  clearFieldError("password");
                }}
                placeholder={mode === "register" ? "Minimum 6 characters" : "Enter your password"}
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={
                  [fieldErrors.password ? passwordErrorId : null, error ? summaryErrorId : null]
                    .filter(Boolean)
                    .join(" ") || undefined
                }
                className={`clinical-input pl-10 pr-12 ${
                  fieldErrors.password ? "border-danger" : ""
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                className="absolute right-0 top-1/2 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-input text-ink-muted hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-ring"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
            {fieldErrors.password && (
              <p id={passwordErrorId} className="mt-1.5 text-xs font-medium text-danger-text">
                {fieldErrors.password}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="clinical-btn clinical-btn-cta mt-2 w-full"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>{mode === "login" ? "Signing in..." : "Creating account..."}</span>
              </>
            ) : mode === "login" ? (
              "Sign In"
            ) : (
              "Create Account"
            )}
          </button>
        </form>

        {showModeFooterLink && (
          <p className="mt-5 flex flex-wrap items-center justify-center gap-1 text-center text-xs text-ink-secondary">
            <span>{mode === "login" ? "New to Nidaan-Rx?" : "Already have an account?"}</span>
            <button
              type="button"
              onClick={() => switchMode(mode === "login" ? "register" : "login")}
              className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-full px-3 font-semibold text-primary-text underline-offset-4 hover:underline"
            >
              {mode === "login" ? "Create an account" : "Sign in instead"}
            </button>
          </p>
        )}
      </div>
    </div>
  );
}

export function AuthScreen({
  onSuccess,
  backendOffline = false,
  onRetryHealth,
}: AuthScreenProps) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [showcaseTab, setShowcaseTab] = useState<ShowcaseTab>("safety");

  const handleShowcaseKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const nextIdx =
      e.key === "ArrowRight"
        ? (idx + 1) % SHOWCASE_TABS.length
        : (idx - 1 + SHOWCASE_TABS.length) % SHOWCASE_TABS.length;
    const nextTab = SHOWCASE_TABS[nextIdx];
    setShowcaseTab(nextTab.id);
    window.requestAnimationFrame(() => {
      document.getElementById(`showcase-tab-${nextTab.id}`)?.focus();
    });
  };

  return (
    <div className="clinical-canvas-bg flex min-h-screen flex-col justify-between px-4 py-4 text-ink sm:px-6 sm:py-8 lg:px-8">
      <a href="#auth-main" className="skip-link">
        Skip to sign in
      </a>

      <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 pb-3 sm:pb-4">
        <div className="flex items-center gap-2.5 lg:hidden">
          <div className="flex h-9 w-9 items-center justify-center rounded-input bg-primary text-xs font-bold tracking-tight text-primary-fg shadow-xs">
            NRx
          </div>
          <div>
            <span className="block font-heading text-sm font-bold tracking-tight text-ink">
              Nidaan-Rx
            </span>
            <span className="block text-xs text-ink-muted">Clinical Skin Triage</span>
          </div>
        </div>
        <div className="ml-auto">
          <ThemeToggle />
        </div>
      </header>

      <main
        id="auth-main"
        className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center"
      >
        {backendOffline && (
          <div
            role="status"
            className="clinical-alert clinical-alert-warning mb-5 flex flex-wrap items-center justify-between gap-3"
          >
            <div className="flex items-start gap-2.5">
              <AlertTriangle
                className="mt-0.5 h-4 w-4 shrink-0 text-warning-text"
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="text-[13px] font-semibold">
                  Backend server offline on port 8000
                </p>
                <code className="mt-1 block break-all font-mono text-xs opacity-95">
                  PYTHONPATH=backend uvicorn app.main:app --reload --port 8000
                </code>
              </div>
            </div>
            {onRetryHealth && (
              <button
                type="button"
                onClick={onRetryHealth}
                className="clinical-btn clinical-btn-warning shrink-0"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                <span>Reconnect</span>
              </button>
            )}
          </div>
        )}

        <div className="clinical-card overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Form column renders FIRST on mobile (< lg) and on the right at lg+ */}
            <div className="order-first p-6 sm:p-8 lg:order-last lg:col-span-6 lg:p-9">
              <div>
                <h1 className="font-heading text-[26px] font-bold leading-[1.2] tracking-[-0.025em] text-ink sm:text-[28px]">
                  {mode === "login" ? "Welcome back" : "Create your account"}
                </h1>
                <p className="mt-1.5 text-[13px] leading-relaxed text-ink-secondary">
                  {mode === "login"
                    ? "Sign in with your email or username to continue."
                    : "Register once, then complete your baseline health profile."}
                </p>
              </div>

              <AuthCredentialsForm
                idPrefix="auth-screen"
                onSuccess={onSuccess}
                onModeChange={setMode}
              />
            </div>

            {/* Interactive Clinical Showcase sits below form on mobile and left column on desktop */}
            <aside
              aria-label="Interactive clinical capabilities showcase"
              className="clinical-brand-panel order-last flex flex-col justify-between p-6 sm:p-8 lg:order-first lg:col-span-6 lg:p-9"
            >
              <div>
                <div className="inline-flex items-center gap-2.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-input bg-white/15 text-sm font-bold tracking-tight text-white ring-1 ring-white/25">
                    NRx
                  </div>
                  <span className="font-heading text-lg font-bold tracking-tight text-white">
                    Nidaan-Rx
                  </span>
                </div>

                <h2 className="mt-5 font-heading text-xl font-bold leading-snug tracking-[-0.015em] text-white sm:text-2xl">
                  Clinical skin triage built for Indian skin tones.
                </h2>
                <p className="mt-2 text-[13px] leading-relaxed text-white/90">
                  Preview the deterministic safety gates, PMBJP generic price matching, and Monk phototype calibration before signing in.
                </p>

                {/* Interactive Clinical Preview Switcher */}
                <div className="mt-5 space-y-3">
                  <div
                    role="tablist"
                    aria-label="Clinical preview switcher"
                    className="clinical-segment grid w-full grid-cols-1 sm:grid-cols-3"
                  >
                    {SHOWCASE_TABS.map((item, idx) => {
                      const active = showcaseTab === item.id;
                      return (
                        <button
                          key={item.id}
                          id={`showcase-tab-${item.id}`}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          aria-controls={`showcase-panel-${item.id}`}
                          onClick={() => setShowcaseTab(item.id)}
                          onKeyDown={(e) => handleShowcaseKeyDown(e, idx)}
                          className={`clinical-segment-item w-full text-center leading-tight ${
                            active ? "is-active" : ""
                          }`}
                        >
                          {item.label}
                        </button>
                      );
                    })}
                  </div>

                  {showcaseTab === "safety" && (
                    <div
                      id="showcase-panel-safety"
                      role="tabpanel"
                      aria-labelledby="showcase-tab-safety"
                      className="clinical-bento space-y-3.5 p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <ShieldCheck
                            className="h-4 w-4 text-primary-text"
                            aria-hidden="true"
                          />
                          <span className="font-heading text-sm font-bold text-ink">
                            12-Gate Safety Engine
                          </span>
                        </div>
                        <span className="clinical-badge clinical-badge-success tabular-nums">
                          12/12 Active
                        </span>
                      </div>

                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <div className="clinical-well flex items-center justify-between gap-2 px-3 py-2">
                          <span className="text-xs font-semibold text-ink">G4 · Red Flags</span>
                          <span className="clinical-badge clinical-badge-success">Clear</span>
                        </div>
                        <div className="clinical-well flex items-center justify-between gap-2 px-3 py-2">
                          <span className="text-xs font-semibold text-ink">G6 · Pregnancy</span>
                          <span className="clinical-badge clinical-badge-warning">Filtered</span>
                        </div>
                        <div className="clinical-well flex items-center justify-between gap-2 px-3 py-2">
                          <span className="text-xs font-semibold text-ink">G7 · Drug Allergy</span>
                          <span className="clinical-badge clinical-badge-danger">Blocked</span>
                        </div>
                        <div className="clinical-well flex items-center justify-between gap-2 px-3 py-2">
                          <span className="text-xs font-semibold text-ink">G10 · Face Site</span>
                          <span className="clinical-badge clinical-badge-info">Non-Steroid</span>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-ink-secondary">Deterministic guardrail coverage</span>
                          <span className="font-mono font-semibold text-success-text tabular-nums">
                            100%
                          </span>
                        </div>
                        <div className="clinical-meter-track">
                          <div
                            className="clinical-meter-fill clinical-meter-fill-success"
                            style={{ width: "100%" }}
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {showcaseTab === "pmbjp" && (
                    <div
                      id="showcase-panel-pmbjp"
                      role="tabpanel"
                      aria-labelledby="showcase-tab-pmbjp"
                      className="clinical-bento space-y-3.5 p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <BadgeCheck
                            className="h-4 w-4 text-success-text"
                            aria-hidden="true"
                          />
                          <span className="font-heading text-sm font-bold text-ink">
                            Jan Aushadhi (PMBJP)
                          </span>
                        </div>
                        <span className="clinical-badge clinical-badge-solid-success tabular-nums">
                          Save 81%
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <div className="clinical-well p-3">
                          <p className="text-xs font-medium text-ink-muted">Branded Rx Avg</p>
                          <p className="mt-1 font-mono text-base font-semibold text-ink-secondary line-through tabular-nums">
                            ₹148
                          </p>
                          <p className="mt-0.5 text-xs text-ink-secondary">
                            Luliconazole 1%
                          </p>
                        </div>
                        <div className="clinical-kpi-card clinical-kpi-card-success p-3">
                          <p className="text-xs font-semibold text-success-text">PMBJP Generic</p>
                          <p className="mt-1 font-mono text-lg font-bold text-success-text tabular-nums">
                            ₹28
                          </p>
                          <p className="mt-0.5 text-xs text-ink-secondary">
                            Exact salt match
                          </p>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-ink-secondary">
                            Gates G1–G3 chemical & vehicle verified
                          </span>
                          <span className="font-mono font-semibold text-success-text tabular-nums">
                            -81% MRP
                          </span>
                        </div>
                        <div className="clinical-meter-track">
                          <div
                            className="clinical-meter-fill clinical-meter-fill-success"
                            style={{ width: "81%" }}
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {showcaseTab === "monk" && (
                    <div
                      id="showcase-panel-monk"
                      role="tabpanel"
                      aria-labelledby="showcase-tab-monk"
                      className="clinical-bento space-y-3.5 p-4"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Sun
                            className="h-4 w-4 text-primary-text"
                            aria-hidden="true"
                          />
                          <span className="font-heading text-sm font-bold text-ink">
                            Monk Skin Calibration
                          </span>
                        </div>
                        <span className="clinical-badge clinical-badge-info tabular-nums">
                          Monk 1–10 · Fitz I–VI
                        </span>
                      </div>

                      <div aria-hidden="true" className="grid grid-cols-10 gap-1">
                        {MONK_SWATCHES.map((sw) => (
                          <div
                            key={sw.tone}
                            style={{ backgroundColor: sw.hex }}
                            className={`h-7 rounded-control ${
                              sw.tone === 6
                                ? "ring-2 ring-ring ring-offset-2 ring-offset-surface"
                                : "border border-line"
                            }`}
                          />
                        ))}
                      </div>

                      <div className="clinical-kpi-card p-3">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-ink">
                            Example Baseline: Monk 6 · Fitzpatrick IV
                          </span>
                          <span className="font-mono text-xs font-semibold text-primary-text tabular-nums">
                            G12 Active
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-ink-secondary">
                          Neutral porcelain capture surface + CLAHE contrast normalization prevent tint bias on lesions.
                        </p>
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-ink-secondary">Indian phototype calibration</span>
                          <span className="font-mono font-semibold text-primary-text tabular-nums">
                            94%
                          </span>
                        </div>
                        <div className="clinical-meter-track">
                          <div
                            className="clinical-meter-fill"
                            style={{ width: "94%" }}
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <p className="mt-6 border-t border-white/20 pt-4 text-xs leading-relaxed text-white/90">
                Decision-support prototype for educational triage — not a substitute for an in-person dermatologist.
              </p>
            </aside>
          </div>
        </div>
      </main>

      <footer className="mt-8 text-center text-xs text-ink-muted">
        Nidaan-Rx v2.0 · Session-Scoped Auth · Private Clinical Workspace
      </footer>
    </div>
  );
}

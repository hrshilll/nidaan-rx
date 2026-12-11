"use client";

import React, { useEffect, useRef, useState } from "react";
import { ShieldCheck, X } from "lucide-react";
import { type AuthResponse } from "@/lib/api";
import { AuthCredentialsForm } from "./AuthScreen";

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess: (res: AuthResponse) => void;
}

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function AuthModal({ open, onClose, onSuccess }: AuthModalProps) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const panelRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const rafId = window.requestAnimationFrame(() => {
      panelRef.current?.focus();
    });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === "Tab" && panelRef.current) {
        const focusable = Array.from(
          panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
        );
        if (focusable.length === 0) {
          e.preventDefault();
          panelRef.current.focus();
          return;
        }
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey) {
          if (document.activeElement === first || document.activeElement === panelRef.current) {
            e.preventDefault();
            last.focus();
          }
        } else if (document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
      previousFocusRef.current?.focus();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="clinical-scrim fixed inset-0 z-[var(--z-modal)] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        className="clinical-modal-panel relative max-h-[calc(100vh-2rem)] w-full max-w-md overflow-y-auto p-6 focus-visible:outline-2 focus-visible:outline-ring sm:p-7"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close sign in dialog"
          className="clinical-icon-btn absolute right-4 top-4"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="flex items-start gap-3 pr-12">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-well border border-primary-soft-border bg-primary-soft text-primary-text">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2
              id="auth-modal-title"
              className="font-heading text-lg font-bold leading-snug tracking-[-0.015em] text-ink"
            >
              {mode === "login" ? "Sign in to Nidaan-Rx" : "Create your health account"}
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
              Use your email or username to unlock your skin profile, allergies, and private case history.
            </p>
          </div>
        </div>

        <AuthCredentialsForm
          idPrefix="auth-modal"
          compact
          showModeFooterLink={false}
          onModeChange={setMode}
          onSuccess={(res) => {
            onSuccess(res);
            onClose();
          }}
        />

        <p className="mt-4 text-center text-xs leading-relaxed text-ink-muted">
          Session-scoped authentication keeps your baseline profile and triage records private to your account.
        </p>
      </div>
    </div>
  );
}

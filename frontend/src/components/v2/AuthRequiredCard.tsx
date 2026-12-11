"use client";

import React, { useState } from "react";
import { ShieldCheck } from "lucide-react";
import { type AuthResponse } from "@/lib/api";
import { AuthCredentialsForm } from "./AuthScreen";

interface AuthRequiredCardProps {
  onSuccess: (res: AuthResponse) => void;
}

export function AuthRequiredCard({ onSuccess }: AuthRequiredCardProps) {
  const [mode, setMode] = useState<"login" | "register">("login");

  return (
    <div className="mx-auto max-w-md py-6">
      <div className="clinical-card p-6 sm:p-8">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-well border border-primary-soft-border bg-primary-soft text-primary-text">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h1 className="font-heading text-xl font-bold leading-snug tracking-[-0.015em] text-ink">
              {mode === "login" ? "Sign in to Nidaan-Rx" : "Create your health account"}
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
              Sign in with your email or username, or create an account before uploading skin photos or viewing case history.
            </p>
          </div>
        </div>

        <AuthCredentialsForm
          idPrefix="auth-card"
          onModeChange={setMode}
          onSuccess={onSuccess}
        />
      </div>
    </div>
  );
}

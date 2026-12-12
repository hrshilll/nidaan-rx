"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { clearAuthToken, fetchHealth, fetchMe, getAuthToken } from "@/lib/api";
import { AuthScreen } from "@/components/v2/AuthScreen";

export default function LoginPage() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);
  const [offline, setOffline] = useState(false);

  const checkSession = useCallback(async () => {
    try {
      await fetchHealth();
      setOffline(false);
      if (getAuthToken()) {
        try {
          await fetchMe();
          router.replace("/");
          return;
        } catch {
          clearAuthToken();
        }
      }
    } catch {
      setOffline(true);
    } finally {
      setChecking(false);
    }
  }, [router]);

  useEffect(() => {
    void checkSession();
  }, [checkSession]);

  if (checking) {
    return (
      <main
        aria-busy="true"
        className="clinical-canvas-bg flex min-h-screen items-center justify-center px-4 text-sm text-ink-secondary"
      >
        <div
          role="status"
          className="clinical-bento inline-flex items-center gap-2.5 rounded-full px-5 py-3"
        >
          <Loader2
            className="h-4 w-4 animate-spin text-primary-text"
            aria-hidden="true"
          />
          <span>Checking session...</span>
        </div>
      </main>
    );
  }

  return (
    <AuthScreen
      backendOffline={offline}
      onRetryHealth={checkSession}
      onSuccess={() => router.replace("/")}
    />
  );
}

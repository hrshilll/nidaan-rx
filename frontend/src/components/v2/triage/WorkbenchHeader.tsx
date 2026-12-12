"use client";

import React from "react";
import { LogOut, WifiOff } from "lucide-react";
import type { AuthUser, HealthResponse } from "@/lib/api";
import { ThemeToggle } from "../ThemeToggle";
import type { TopTab } from "./types";

interface WorkbenchHeaderProps {
  user: AuthUser | null;
  profileCompleted: boolean;
  health: HealthResponse | null;
  backendOffline: boolean;
  tab: TopTab;
  navItems: Array<[TopTab, string]>;
  onSelectTab: (next: TopTab) => void;
  onRetryHealth: () => void;
  onSignOut: () => void;
}

export function WorkbenchHeader({
  user,
  profileCompleted,
  health,
  backendOffline,
  tab,
  navItems,
  onSelectTab,
  onRetryHealth,
  onSignOut,
}: WorkbenchHeaderProps) {
  const renderNavPills = (compactMobile: boolean) =>
    navItems.map(([key, label]) => {
      const locked = Boolean(user && !profileCompleted && key !== "profile");
      return (
        <button
          key={key}
          type="button"
          disabled={locked}
          title={locked ? "Complete your health profile first" : undefined}
          aria-current={tab === key ? "page" : undefined}
          onClick={() => {
            if (!locked) onSelectTab(key);
          }}
          className={`clinical-nav-pill ${
            compactMobile ? "flex-auto shrink-0 px-2.5 text-center" : "shrink-0"
          }`}
        >
          {label}
        </button>
      );
    });

  return (
    <>
      {/* Sticky Single-Row Header (64px height on both mobile & desktop) */}
      <header className="no-print clinical-header sticky top-0 z-[var(--z-sticky)]">
        <div className="clinical-studio-container flex h-16 items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-input bg-primary text-xs font-bold tracking-tight text-primary-fg shadow-xs">
              NRx
            </div>
            <div className="min-w-0">
              <span className="block truncate font-heading text-[15px] font-bold tracking-tight text-ink">
                Nidaan-Rx
              </span>
              <span className="hidden truncate text-[11px] text-ink-secondary lg:block">
                {health?.active_backbone
                  ? `${health.active_backbone.replace("_", " ")} · ${health.device}`
                  : "Indian Derm Triage"}
              </span>
            </div>
          </div>

          <nav
            aria-label="Primary navigation"
            className="clinical-nav-rail hidden items-center gap-1 md:flex"
          >
            {renderNavPills(false)}
          </nav>

          <div className="flex shrink-0 items-center gap-2">
            <ThemeToggle />

            {backendOffline ? (
              <button
                type="button"
                onClick={onRetryHealth}
                className="clinical-btn clinical-btn-danger-soft px-3 text-xs"
              >
                <WifiOff className="h-4 w-4" aria-hidden="true" />
                <span>Offline</span>
              </button>
            ) : user ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSelectTab("profile")}
                  aria-label={`Open profile for ${user.full_name}`}
                  className="inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-2 rounded-full border border-line-strong bg-surface px-1.5 text-xs font-semibold text-ink transition-[border-color,background-color] duration-150 hover:border-ring hover:bg-surface-subtle sm:pl-1.5 sm:pr-3"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-primary-fg">
                    {user.full_name.slice(0, 2).toUpperCase()}
                  </span>
                  <span className="hidden max-w-[100px] truncate sm:inline">
                    {user.full_name.split(" ")[0]}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={onSignOut}
                  title="Sign out and clear form"
                  aria-label="Sign out"
                  className="clinical-icon-btn hover:border-danger-soft-border hover:bg-danger-soft hover:text-danger-text"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </header>

      {/* Mobile Non-Sticky Navigation Rail (keeps sticky header compact <= 64px) */}
      <div className="no-print clinical-studio-container px-4 pt-3 md:hidden">
        <nav
          aria-label="Mobile navigation"
          className="clinical-nav-rail no-scrollbar flex items-center gap-1 overflow-x-auto"
        >
          {renderNavPills(true)}
        </nav>
      </div>
    </>
  );
}

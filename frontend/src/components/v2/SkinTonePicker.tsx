"use client";

import React, { useId, useRef } from "react";
import { AlertCircle, Sun } from "lucide-react";
import { MONK_SWATCHES, SUN_REACTIONS } from "@/lib/constants";

interface SkinTonePickerProps {
  monkTone: number | null;
  fitzpatrickTone: number | null;
  onChangeMonk: (tone: number) => void;
  onChangeFitzpatrick: (tone: number) => void;
}

const FITZ_ROMAN = ["", "I", "II", "III", "IV", "V", "VI"];

function suggestedFitzpatrickForMonk(monk: number): number {
  if (monk <= 1) return 1;
  if (monk <= 2) return 2;
  if (monk <= 4) return 3;
  if (monk <= 6) return 4;
  if (monk <= 8) return 5;
  return 6;
}

export function SkinTonePicker({
  monkTone,
  fitzpatrickTone,
  onChangeMonk,
  onChangeFitzpatrick,
}: SkinTonePickerProps) {
  const headingId = useId();
  const sunGroupId = useId();
  const swatchRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const expectedFitz = monkTone ? suggestedFitzpatrickForMonk(monkTone) : null;
  const mismatch =
    monkTone !== null &&
    fitzpatrickTone !== null &&
    expectedFitz !== null &&
    Math.abs(fitzpatrickTone - expectedFitz) >= 2;

  const handleSelectMonk = (tone: number) => {
    onChangeMonk(tone);
    onChangeFitzpatrick(suggestedFitzpatrickForMonk(tone));
  };

  const handleSwatchKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
    let nextIdx: number | null = null;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      nextIdx = (idx + 1) % MONK_SWATCHES.length;
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      nextIdx = (idx - 1 + MONK_SWATCHES.length) % MONK_SWATCHES.length;
    } else if (e.key === "Home") {
      nextIdx = 0;
    } else if (e.key === "End") {
      nextIdx = MONK_SWATCHES.length - 1;
    }

    if (nextIdx !== null) {
      e.preventDefault();
      const target = MONK_SWATCHES[nextIdx];
      handleSelectMonk(target.tone);
      swatchRefs.current[nextIdx]?.focus();
    }
  };

  return (
    <section aria-labelledby={headingId} className="clinical-card p-5 sm:p-7 space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3.5">
          <div className="upload-slot flex h-10 w-10 shrink-0 items-center justify-center rounded-well">
            <Sun className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 id={headingId} className="text-[17px] font-bold tracking-tight text-ink">
              Skin Tone Calibration
            </h2>
            <p className="mt-0.5 text-[13px] text-ink-secondary">
              Compare the swatches below against the{" "}
              <strong className="font-semibold text-ink">inside of your forearm</strong> in daylight.
            </p>
          </div>
        </div>

        <span
          className={`clinical-badge tabular-nums ${
            monkTone && fitzpatrickTone ? "clinical-badge-info" : "clinical-badge-neutral"
          }`}
        >
          {monkTone && fitzpatrickTone
            ? `Monk ${monkTone} · Fitzpatrick ${FITZ_ROMAN[fitzpatrickTone] || fitzpatrickTone}`
            : "Not selected yet"}
        </span>
      </div>

      <div
        role="radiogroup"
        aria-label="Monk Skin Tone scale 1 to 10"
        className="grid grid-cols-5 gap-2.5 sm:grid-cols-10"
      >
        {MONK_SWATCHES.map((sw, idx) => {
          const active = monkTone === sw.tone;
          const useDarkInk = sw.tone <= 6;
          return (
            <button
              key={sw.tone}
              ref={(el) => {
                swatchRefs.current[idx] = el;
              }}
              type="button"
              role="radio"
              aria-checked={active}
              tabIndex={active || (monkTone === null && idx === 0) ? 0 : -1}
              onClick={() => handleSelectMonk(sw.tone)}
              onKeyDown={(e) => handleSwatchKeyDown(e, idx)}
              style={{ backgroundColor: sw.hex }}
              className={`relative flex h-12 min-w-[44px] w-full cursor-pointer flex-col items-center justify-center rounded-well text-xs font-semibold tabular-nums transition-[transform,box-shadow] duration-150 ${
                useDarkInk ? "text-[#1A120B]" : "text-white"
              } ${
                active
                  ? "ring-2 ring-primary ring-offset-2 ring-offset-surface shadow-xs"
                  : "ring-1 ring-line-control clinical-hover-lift"
              }`}
              aria-label={`Monk Skin Tone ${sw.tone} of 10`}
            >
              <span>{sw.tone}</span>
              {active && (
                <span
                  aria-hidden="true"
                  className={`mt-0.5 h-1 w-3 rounded-full ${
                    useDarkInk ? "bg-[#1A120B]" : "bg-white"
                  }`}
                />
              )}
            </button>
          );
        })}
      </div>

      <div role="group" aria-labelledby={sunGroupId} className="border-t border-line pt-5">
        <p id={sunGroupId} className="text-[13px] font-semibold text-ink">
          How does your skin react to 30–45 minutes of midday sun?
        </p>

        {mismatch && (
          <div role="status" className="clinical-alert clinical-alert-warning mt-3 flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-warning-text" aria-hidden="true" />
            <span>
              Monk {monkTone} usually aligns with Fitzpatrick Type{" "}
              {expectedFitz ? FITZ_ROMAN[expectedFitz] : ""}. Double-check both selections so
              skin-tone calibration stays accurate.
            </span>
          </div>
        )}

        <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {SUN_REACTIONS.map((item) => {
            const active = fitzpatrickTone === item.fitzpatrick;
            return (
              <button
                key={item.fitzpatrick}
                type="button"
                aria-pressed={active}
                onClick={() => onChangeFitzpatrick(item.fitzpatrick)}
                className={`min-h-11 cursor-pointer rounded-well p-3 text-left transition-[background-color,border-color,box-shadow,transform] duration-150 sm:p-3.5 ${
                  active
                    ? "clinical-card-highlight ring-2 ring-primary"
                    : "border border-line bg-surface-subtle hover:border-line-strong hover:bg-surface-hover"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-semibold text-ink">{item.title}</span>
                  <span
                    className={`clinical-badge shrink-0 px-2 py-0.5 text-[11px] font-bold ${
                      active ? "clinical-badge-solid-primary" : "clinical-badge-neutral"
                    }`}
                  >
                    {FITZ_ROMAN[item.fitzpatrick]}
                  </span>
                </div>
                <p className="mt-1 text-[11px] leading-snug text-ink-secondary">{item.detail}</p>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

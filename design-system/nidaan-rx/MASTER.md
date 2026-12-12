# Nidaan-Rx Clinical Design System (`MASTER.md`)

Single source of truth for Nidaan-Rx v2.0 visual identity, three-layer design tokens, WCAG AA contrast guarantees, motion physics, and component classes.

---

## 1. Visual Identity & Clinical Philosophy

**Domain:** Multimodal dermatology triage and Jan Aushadhi (PMBJP) generic equivalence calibrated for Indian skin tones (Monk 1–10 / Fitzpatrick I–VI) with a 12-gate safety engine.

**Aesthetic Direction — *Clinical Mineral & Deep Cerulean-Emerald*:**
- **Skin-Tone Neutrality (Critical for Dermatology):** Bright cyan or warm cream backgrounds cast optical tint bias onto uploaded skin lesion photographs and Monk skin tone swatches. Light mode uses a neutral **Clinical Mineral Porcelain** canvas (`#F5F7F8`) with sterile white elevated cards (`#FFFFFF`). Dark mode uses **Night-Clinic Obsidian Slate** (`#0B1319` canvas, `#111D26` surface) rather than harsh `#000000` OLED black so halation stays low during evening clinical checks.
- **Calm, Authoritative Color Restraint:** Saturated cyan gradients and neon mint pills are replaced by WCAG AA-verified **Deep Clinical Teal** (`#0B6E87`) for navigation/selection, **Pharmacy Emerald** (`#047857`) for primary clinical actions and PMBJP savings, **Clinical Amber** (`#B45309` / `#854D0E`) for longitudinal cautions, and **Clinical Crimson** (`#B91C1C` / `#991B1B`) for urgent red-flag hard stops.
- **Anti-Patterns Explicitly Prohibited:**
  - No `html.dark .bg-white !important` selector overrides or ad-hoc hex colors in TSX components.
  - No `transition: all`, no `scale(0)` entry pops, no un-gated `:hover` transforms on touch devices.
  - No AI-template chrome (warm terracotta `#D97757`, purple/pink gradients, decorative ALL-CAPS eyebrow labels above every heading, or uniform identical-shadow cards for every hierarchy level).

---

## 2. Three-Layer Token Architecture

Tokens flow strictly downward: **Primitive (`--p-*`) → Semantic (`--s-*`) → Component (`--card-*`, `--btn-*`, `--input-*`)**.
Tailwind CSS v4 `@theme inline` maps semantic variables into native utilities (`bg-canvas`, `bg-surface`, `text-ink`, `border-line`, etc.) so dark mode toggles dynamically via `html.dark` without `!important` hacks.

### Layer 1: Primitive Tokens (`--p-*`)

| Group | Token | Value | Notes |
| --- | --- | --- | --- |
| **Light Neutrals** | `--p-white` | `#FFFFFF` | Card & active pill surface |
| | `--p-mineral-50` | `#F5F7F8` | Neutral porcelain page canvas |
| | `--p-mineral-100` | `#EEF3F6` | Nested wells, inputs, dropzones |
| | `--p-mineral-150` | `#E4ECF0` | Muted tracks, unselected chips |
| | `--p-mineral-200` | `#DCE4E8` | Hairline dividers & card borders |
| | `--p-mineral-300` | `#C2D0D8` | Strong structural borders (header/dock) |
| | `--p-mineral-400` | `#76909E` | Control borders (`>= 3.0:1` UI contrast) |
| | `--p-mineral-500` | `#526877` | Muted text (`>= 5.2:1` on well/canvas) |
| | `--p-mineral-600` | `#3F5563` | Secondary body ink (`>= 7.0:1`) |
| | `--p-mineral-900` | `#0F2933` | Primary deep-slate ink (`>= 14.1:1`) |
| **Dark Neutrals** | `--p-obsidian-950` | `#0B1319` | Dark page canvas |
| | `--p-obsidian-900` | `#111D26` | Dark elevated card surface |
| | `--p-obsidian-850` | `#14232E` | Dark header, dock, drawer header |
| | `--p-obsidian-800` | `#172631` | Dark nested well, input, dropzone |
| | `--p-obsidian-750` | `#1D303D` | Dark muted tracks, unselected chips |
| | `--p-obsidian-700` | `#223644` | Dark hairline borders |
| | `--p-obsidian-600` | `#2D4759` | Dark structural borders |
| | `--p-obsidian-500` | `#57778B` | Dark control borders (`>= 3.25:1`) |
| | `--p-obsidian-400` | `#8FA5B3` | Dark muted ink (`>= 6.0:1`) |
| | `--p-obsidian-300` | `#B3C4CE` | Dark secondary body ink (`>= 8.6:1`) |
| | `--p-obsidian-100` | `#ECF4F7` | Dark primary ink (`>= 15.3:1`) |
| **Clinical Teal** | `--p-teal-50` / `200` | `#E6F4F7` / `#A8D8E3` | Light soft tint & border |
| | `--p-teal-400` / `300` | `#4FD1E8` / `#7CE2F4` | Dark interactive text / soft-badge ink |
| | `--p-teal-600` / `700` / `800` | `#0B6E87` / `#0A667E` / `#08586D` | Solid fill (`5.84:1`), light text (`6.53:1`), hover (`7.99:1`) |
| | `--p-teal-900` | `#084F63` | Light soft-badge ink (`8.08:1`) |
| | `--p-teal-950` / `920` | `#102B36` / `#1E5568` | Dark soft surface & border |
| **Pharmacy Emerald** | `--p-emerald-50` / `200` | `#ECFDF5` / `#A7F3D0` | Light success/PMBJP surface & border |
| | `--p-emerald-400` / `300` | `#34D399` / `#6EE7B7` | Dark success text & soft-badge ink |
| | `--p-emerald-600` / `700` | `#047857` / `#065F46` | Primary CTA fill (`5.48:1`), hover/light soft ink (`7.29:1`) |
| | `--p-emerald-950` / `850` | `#0D2821` / `#1B5E4A` | Dark success surface & border |
| **Clinical Amber** | `--p-amber-50` / `200` | `#FEF7E6` / `#F3D382` | Light caution surface & border |
| | `--p-amber-400` / `300` | `#FBBF24` / `#FCD34D` | Dark warning text & soft-badge ink |
| | `--p-amber-700` / `800` | `#B45309` / `#854D0E` | Solid warning fill (`5.02:1`), light soft ink (`6.41:1`) |
| | `--p-amber-950` / `850` | `#291F0D` / `#6B4E16` | Dark warning surface & border |
| **Clinical Crimson** | `--p-red-50` / `200` | `#FDF2F2` / `#F5BDBD` | Light danger surface & border |
| | `--p-red-300` / `400` | `#FCA5A5` / `#F87171` | Dark danger text (`9.01:1`) & icon |
| | `--p-red-700` / `800` / `900` | `#B91C1C` / `#991B1B` / `#7F1D1D` | Solid fill (`6.47:1`), light alert head/body (`7.58:1`+) |
| | `--p-red-950` / `850` | `#2B1418` / `#7F2931` | Dark danger surface & border |

---

### Layer 2: Semantic Tokens & Tailwind `@theme inline` Utilities

All color tokens switch automatically under `html.dark`. Component authors should use the Tailwind utilities below (or `var(--color-*)` / `var(--s-*)`) and **never hardcode hex colors** for UI chrome.

| Semantic Token | Tailwind Class(es) | Light Value | Dark Value | Purpose |
| --- | --- | --- | --- | --- |
| `--color-canvas` | `bg-canvas` | `#F5F7F8` | `#0B1319` | Page background |
| `--color-surface` | `bg-surface` | `#FFFFFF` | `#111D26` | Primary cards, dialogs, active pill |
| `--color-surface-elevated` | `bg-surface-elevated` | `#FFFFFF` | `#14232E` | Translucent header, dock, drawer bar |
| `--color-surface-subtle` | `bg-surface-subtle` | `#EEF3F6` | `#172631` | Nested wells, inputs, dropzones, row hover |
| `--color-surface-muted` | `bg-surface-muted` | `#E4ECF0` | `#1D303D` | Tab tracks, inactive chips, secondary btns |
| `--color-surface-hover` | `bg-surface-hover` | `#D7E2E8` | `#253B4B` | Hover fill for muted controls |
| `--color-scrim` | `bg-scrim` | `rgb(15 41 51 / 0.42)` | `rgb(4 10 15 / 0.68)` | Modal & drawer backdrop |
| `--color-ink` | `text-ink` | `#0F2933` | `#ECF4F7` | Primary headings & clinical labels |
| `--color-ink-secondary` | `text-ink-secondary` | `#3F5563` | `#B3C4CE` | Body copy, descriptions, table headers |
| `--color-ink-muted` | `text-ink-muted` | `#526877` | `#8FA5B3` | Captions, placeholders, metadata |
| `--color-line` | `border-line`, `ring-line`, `divide-line` | `#DCE4E8` | `#223644` | Hairline card borders & dividers |
| `--color-line-strong` | `border-line-strong`, `ring-line-strong` | `#C2D0D8` | `#2D4759` | Header, dock, drawer borders |
| `--color-line-control` | `border-line-control`, `ring-line-control` | `#76909E` | `#57778B` | Input borders, dashed dropzones (`>= 3:1`) |
| `--color-ring` | `ring-ring` | `#0B6E87` | `#4FD1E8` | `:focus-visible` keyboard ring |
| `--color-primary` | `bg-primary`, `text-primary-fg` | `#0B6E87` / `#FFFFFF` | `#0B6E87` / `#FFFFFF` | Selected pills, progress bars, primary btns |
| `--color-primary-hover` | `hover:bg-primary-hover` | `#08586D` | `#0E7C96` | Primary button hover |
| `--color-primary-text` | `text-primary-text` | `#0A667E` | `#4FD1E8` | Inline links, active nav text, metrics |
| `--color-primary-soft` | `bg-primary-soft` | `#E6F4F7` | `#102B36` | Highlighted differential / info box bg |
| `--color-primary-soft-fg` | `text-primary-soft-fg` | `#084F63` | `#7CE2F4` | Text inside soft info badges/cards |
| `--color-primary-soft-border` | `border-primary-soft-border`, `ring-primary-soft-border` | `#A8D8E3` | `#1E5568` | Border around soft info containers |
| `--color-accent` | `bg-accent`, `text-accent-fg` | `#047857` / `#FFFFFF` | `#047857` / `#FFFFFF` | Primary CTA buttons, PMBJP savings pill |
| `--color-accent-hover` | `hover:bg-accent-hover` | `#065F46` | `#05825E` | CTA button hover |
| `--color-success-text` | `text-success-text` | `#047857` | `#34D399` | Positive delta, MRP price, check icons |
| `--color-success-soft` | `bg-success-soft` | `#ECFDF5` | `#0D2821` | Verified PMBJP / profile-loaded surfaces |
| `--color-success-soft-fg` | `text-success-soft-fg` | `#065F46` | `#6EE7B7` | Text inside soft success badges/panels |
| `--color-success-soft-border` | `border-success-soft-border`, `ring-success-soft-border` | `#A7F3D0` | `#1B5E4A` | Border around success panels |
| `--color-warning` | `bg-warning`, `text-warning-fg` | `#B45309` / `#FFFFFF` | `#B45309` / `#FFFFFF` | Solid warning CTAs (Reconnect, Gate 8 pill) |
| `--color-warning-text` | `text-warning-text` | `#854D0E` | `#FBBF24` | Pain/warning score labels |
| `--color-warning-soft` | `bg-warning-soft` | `#FEF7E6` | `#291F0D` | Amber banner, pregnancy/dosage notice bg |
| `--color-warning-soft-fg` | `text-warning-soft-fg` | `#854D0E` | `#FCD34D` | Text inside amber alert/badge |
| `--color-warning-soft-border` | `border-warning-soft-border`, `ring-warning-soft-border` | `#F3D382` | `#6B4E16` | Border around amber alert/badge |
| `--color-danger` | `bg-danger`, `text-danger-fg` | `#B91C1C` / `#FFFFFF` | `#B91C1C` / `#FFFFFF` | Hard-stop active counter, destructive CTA |
| `--color-danger-text` | `text-danger-text` | `#B91C1C` | `#FCA5A5` | Inline error label / safety flag count |
| `--color-danger-soft` | `bg-danger-soft` | `#FDF2F2` | `#2B1418` | Red-flag / DDI / Hard-Stop alert surface |
| `--color-danger-soft-fg` | `text-danger-soft-fg` | `#991B1B` | `#FECACA` | Text inside danger alerts/badges |
| `--color-danger-soft-border` | `border-danger-soft-border`, `ring-danger-soft-border` | `#F5BDBD` | `#7F2931` | Border around danger alerts/badges |

#### WCAG AA Contrast Verification Matrix

Every semantic foreground/background pair meets or exceeds WCAG 2.1 AA (`>= 4.5:1` normal text, `>= 3.0:1` UI boundaries/focus):

- **Light Mode:**
  - `ink` on `surface` / `canvas`: `15.16:1` / `14.11:1`
  - `ink-secondary` on `surface` / `surface-subtle`: `7.80:1` / `6.98:1`
  - `ink-muted` on `surface` / `surface-subtle`: `5.82:1` / `5.21:1`
  - White on `primary` (`#0B6E87`): `5.84:1` · `primary-text` on `surface`: `6.53:1`
  - White on `accent` (`#047857`): `5.48:1` · `success-soft-fg` on `success-soft`: `7.29:1`
  - White on `warning` (`#B45309`): `5.02:1` · `warning-soft-fg` on `warning-soft`: `6.41:1`
  - White on `danger` (`#B91C1C`): `6.47:1` · `danger-soft-fg` on `danger-soft`: `7.58:1`
  - `line-control` on `surface-subtle`: `3.00:1` · `ring` on `surface`: `5.84:1`
- **Dark Mode:**
  - `ink` on `surface` / `canvas`: `15.36:1` / `16.81:1`
  - `ink-secondary` on `surface` / `surface-subtle`: `9.53:1` / `8.62:1`
  - `ink-muted` on `surface` / `surface-subtle`: `6.68:1` / `6.04:1`
  - `primary-text` on `surface`: `9.46:1` · `primary-soft-fg` on `primary-soft`: `9.88:1`
  - `accent` / `primary` / `warning` / `danger` solid buttons with `#FFFFFF`: `5.48:1` / `5.84:1` / `5.02:1` / `6.47:1`
  - `success-soft-fg` on `success-soft`: `10.26:1`
  - `warning-soft-fg` on `warning-soft`: `11.24:1`
  - `danger-soft-fg` on `danger-soft`: `11.94:1` (`#FECACA`) / `9.10:1` (`#FCA5A5`)
  - `line-control` on `surface-subtle`: `3.25:1` · `ring` on `surface`: `7.99:1`
- **Monk Skin Tone Swatch Labels (`SkinTonePicker`):**
  - Swatches `1–6` (including Monk 6 `#A07E56`): use dark ink `#1A120B` (`4.94:1` on Monk 6).
  - Swatches `7–10`: use `#FFFFFF` ink.

---

### Layer 3: Component Classes (`globals.css` `@layer components`)

All component classes live in `@layer components` so Tailwind utilities (`p-*`, `w-full`, `sm:*`) override cleanly without `!important`.

| Class | Usage |
| --- | --- |
| `.clinical-header` | Sticky translucent top header bar (`backdrop-blur(20px)`, `border-b`) |
| `.clinical-dock` | Floating bottom pill dock (`backdrop-blur(20px)`, `--shadow-dock`) |
| `.clinical-nav-rail` | Segmented navigation track |
| `.clinical-nav-pill` | Nav tab pill (`min-height: 44px`, `[aria-current="page"]` active state) |
| `.clinical-brand-panel` | Deep clinical teal-to-emerald hero panel for `AuthScreen` |
| `.clinical-card` | Primary elevated content card (`20px` radius, hairline border, mineral shadow) |
| `.clinical-well` | Secondary inset container (`16px` radius, `--s-surface-subtle`, zero drop shadow) |
| `.clinical-card-highlight` | Emphasized selection/top-match panel (`--s-primary-soft` + soft border) |
| `.clinical-canvas-bg` | Wide-studio dot-grid (`24px`) + subtle atmospheric cerulean/emerald radial backdrop |
| `.clinical-studio-container` | Wide asymmetric clinical studio container (`max-width: 1220px`, centered) |
| `.clinical-bento` | Crisp architectural studio panel (`16px` radius, specular hairline, `--shadow-xs`) |
| `.clinical-hero-panel` | Soft teal-mineral clinical banner (`20px` radius) for studio headers & summaries |
| `.clinical-telemetry-rail` | Sticky diagnostic context/telemetry rail (`16px` radius, `--s-surface-subtle`, `--s-line-strong`) |
| `.clinical-kpi-card` (+ `-success` / `-warning` / `-danger`) | Crisp metric strip tile (`12px` radius) with `3px` semantic left accent bar |
| `.clinical-segment` / `.clinical-segment-item` | Segmented toggle track & pill (`min-height: 44px`, `--ease-out`, `scale(0.97)` press) |
| `.body-zone-silhouette` / `.body-zone-path` | Interactive SVG anatomical body map silhouette & clickable/focusable regions (`>= 3:1` stroke, pointer-gated hover, `.is-active` / `[aria-pressed="true"]`) |
| `.viewfinder-corners` | Dermatoscope camera L-bracket corners (`::after` overlay; `.is-dragover` / `.is-active` / `.is-filled`) |
| `.clinical-meter-track` / `.clinical-meter-fill` (+ `-success` / `-warning` / `-danger`) | Smooth `--ease-out` posterior/attention meter with `@starting-style` sweep & reduced-motion fallback |
| `.clinical-btn` | Base button (`min-height: 44px`, pill radius, Emil `--ease-out` press `scale(0.97)`) |
| `.clinical-btn-compact` | Compact `36px` height modifier for dense table/inline actions only |
| `.clinical-btn-primary` / `-cta` / `-secondary` / `-outline` / `-ghost` / `-warning` / `-danger` / `-danger-soft` | Semantic button variants (all `>= 4.5:1`) |
| `.clinical-icon-btn` | `44px × 44px` circular icon button (`ThemeToggle`, sign-out, modal close) |
| `.clinical-chip` | Selectable filter/site/climate/tag pill (`min-height: 40px`, `min-height: 44px` on coarse touch; `[aria-pressed="true"]` / `.is-active`) |
| `.clinical-badge` + `-neutral` / `-info` / `-success` / `-warning` / `-danger` / `-solid-*` | Status & safety gate badges (`>= 4.5:1` in light & dark) |
| `.clinical-alert` + `-info` / `-success` / `-warning` / `-danger` / `-hardstop` | Banners & urgent hard-stop escalation cards |
| `.clinical-input` | Theme-aware text/number/select/textarea (`min-height: 44px`, `12px` radius, `3px` focus halo) |
| `.clinical-dropzone` + `.is-dragover` / `.is-filled` | Theme-aware photo & Rx upload dropzone slots |
| `.upload-slot` | Preserved slot icon-tile utility (theme-aware `--s-primary-soft`) |
| `.clinical-slider` | Theme-aware range slider (`hover` gated for fine pointers) |
| `.clinical-scrim`, `.clinical-drawer-panel`, `.clinical-modal-panel` | Overlay backdrop, slide-over drawer (`--ease-drawer`), centered modal (`--ease-out`) |
| `.clinical-stagger` | Subtle staggered entrance (`35ms` progressive steps capped at `140ms`) |
| `.skip-link` | Accessible keyboard skip link visible on `:focus-visible` |

---

## 3. Typography, Spacing & Radius Hierarchy

### Typography (`next/font/google` in `layout.tsx`)
- **Headings (`--font-heading`):** `Figtree` (weights 400, 500, 600, 700) — human geometric clarity for clinical section titles.
- **Body (`--font-sans`):** `Noto Sans` (weights 400, 500, 600, 700) — open counters, unambiguous numerals, Indian clinical copy legibility.
- **Clinical Data (`--font-mono`):** `JetBrains Mono` (weights 400, 500, 600) — Case IDs, probabilities, PMBJP codes, MRP (`₹`), latency (`ms`), always paired with `tabular-nums`.

| Role | Size / Line-Height | Weight | Tracking | Notes |
| --- | --- | --- | --- | --- |
| Page Title (`h1`) | `28px` mobile / `32px` desktop · `1.2` | `700` | `-0.025em` | Sentence/title case |
| Section Title (`h2`) | `17px` · `1.35` | `700` | `-0.015em` | Card header |
| Subsection / Card (`h3`) | `15px` · `1.4` | `600–700` | `-0.01em` | Treatment or differential item |
| Body Copy | `14px` · `1.55` | `400` | `0` | Max prose measure `<= 72ch` |
| Compact Label / Helper | `13px` · `1.45` | `400–600` | `0` | Control descriptions, alerts |
| Micro Label / Badge | `12px` · `1.35` | `600` | `0` | Form labels, pills, table headers (`11px` allowed only for mono IDs/pills) |

### Spacing & Layout Rhythm
- **4px / 8px Base System:** `--space-1` (`4px`) through `--space-12` (`48px`).
- **Containers (Wide Asymmetric Clinical Studio):** Primary workbench/studio `max-w-[1220px]` (`.clinical-studio-container`) with asymmetric 12-column split (`lg:col-span-7` + `lg:col-span-5` or `lg:col-span-8` + `lg:col-span-4` sticky `.clinical-telemetry-rail`) over `.clinical-canvas-bg`; Header `max-w-[1220px]`, Auth split `max-w-5xl`, Drawer `max-w-2xl`.
- **Sticky & Dock Clearance:** `html` sets `scroll-padding-top: 84px` and `scroll-padding-bottom: 96px` so keyboard focus never hides behind `.clinical-header` or `.clinical-dock` (WCAG 2.2 Focus Not Obscured).
- **Texture & Elevation Separation (Anti-Flatness Rule):** Avoid stacking identical `rounded-card` white boxes vertically. Alternate `.clinical-hero-panel` for top clinical context, `.clinical-bento` for structured studio panels, `.clinical-telemetry-rail` for live sticky diagnostic summaries, `.clinical-kpi-card` (with `3px` semantic left bar) for metric strips, and `.clinical-well` (`16px` radius, zero drop shadow) for nested controls.

### Radius Hierarchy
- `8px` (`--r-sm` / `rounded-control`): Small nested segmented buttons, delete icon buttons
- `12px` (`--r-md` / `rounded-input`): Form inputs, selects, textareas, inline code blocks
- `16px` (`--r-lg` / `rounded-well`): Alert banners, nested wells, photo upload slots, icon tiles
- `20px` (`--r-xl` / `rounded-card`): Primary `.clinical-card` & Auth split container
- `9999px` (`--r-pill` / `rounded-full`): Action buttons, status badges, nav rail, floating dock

---

## 4. Motion & Interaction Engineering

Grounded in Emil Kowalski's design-engineering framework:
- **Custom Curves:**
  - `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)` — enters, exits, popovers, button press
  - `--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1)` — on-screen state movement
  - `--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1)` — sheet/drawer entrance
- **Durations:**
  - Press feedback: `140ms` · Controls/chips: `160ms` · Modals/accordions: `220ms` · Drawers: `320ms` (exits faster than enters: `180–220ms`).
- **Tactile Press Feedback:** Pressable buttons, switches, and tabs scale to `scale(0.97)` on `:active:not(:disabled)`.
- **No `scale(0)` or `transition: all`:** Popovers, modals, and icon swaps (`ThemeToggle`) transition from `scale(0.88–0.96)` + `opacity: 0`. Always enumerate explicit transition properties (`transform, opacity, background-color, border-color, color`).
- **Touch Hover Safety:** All hover `transform: scale(...)` / lift effects are wrapped in `@media (hover: hover) and (pointer: fine)` to prevent sticky tap highlights on mobile.
- **Reduced Motion (`prefers-reduced-motion: reduce`):** Removes translate/scale/scroll movement while retaining gentle `150ms ease` opacity/color feedback so state changes remain legible.

---

## 5. Accessibility & Clinical Safety Checklist

1. **Touch Targets:** Every interactive control (`ThemeToggle`, nav pills, password eye toggle, delete buttons, inputs, primary CTAs) must have `>= 44px` hit height/area (`min-h-11` / `h-11 w-11`) and `>= 8px` gap (`gap-2`) between adjacent targets.
2. **Form Labels:** Every `<input>`, `<select>`, `<textarea>` must be bound with `<label htmlFor={id}>` (never placeholder-only).
3. **Keyboard & Overlays:**
   - Upload dropzones and clickable case rows must be keyboard-activatable (`<button>` or `tabIndex={0}` + `Enter`/`Space`).
   - Accordions must set `aria-expanded={open}` and `aria-controls`.
   - Modals and drawers must use `role="dialog" aria-modal="true"`, close on `Escape`, and manage focus cleanly.
4. **Mandatory Clinical Safety Rules (`CLAUDE.md`):**
   - Always render `assessment.disclaimer_banner`.
   - Prominently display `.clinical-alert-hardstop` when `assessment.escalation_hard_stop` is true, and render `assessment.escalation_reason` cleanly in both light and dark modes.

---

## 6. Wide Asymmetric Clinical Studio & Wave 2 Migration Cheat Sheet

### Studio Atmosphere & Interactive Visual Tokens

| Semantic Token(s) | Class(es) | Purpose |
| --- | --- | --- |
| `--s-grid-dot`, `--s-backdrop-glow-a`, `--s-backdrop-glow-b`, `--s-specular` | `.clinical-canvas-bg`, `.clinical-bento`, `.clinical-hero-panel` | Subtle `24px` dot-grid, soft cerulean/emerald edge glows, specular top hairline |
| `--s-body-zone-fill`, `--s-body-zone-hover`, `--s-body-zone-active`, `--s-body-zone-stroke` | `.body-zone-path`, `.body-zone-silhouette` | Interactive anatomical SVG body regions (`>= 3:1` border, light & dark) |

### Studio Architecture Guidance
- **Wide Asymmetric Split (`.clinical-studio-container`, `max-w-[1220px]`):** Pair `.clinical-hero-panel` at top with an asymmetric 12-col studio grid (`lg:col-span-7` / `lg:col-span-8` primary `.clinical-bento` panels alongside a sticky `lg:col-span-5` / `lg:col-span-4` `.clinical-telemetry-rail`) over `.clinical-canvas-bg`, using `.clinical-kpi-card` (`-success` / `-warning` / `-danger`) for crisp metric strips.
- **Interactive Body Map (`.body-zone-path`, `.body-zone-silhouette`):** Bind anatomical SVG regions with `role="button"` / `tabIndex={0}` (or `<button>`), `aria-pressed={active}`, `aria-label`, and `Enter`/`Space` activation; pointer hover is automatically gated (`@media (hover: hover) and (pointer: fine)`).
- **Dermatoscope Viewfinder (`.viewfinder-corners`):** Apply to `PhotoUploader` camera frames alongside `.clinical-dropzone` (`.is-dragover` / `.is-filled`).
- **Animated Telemetry Gauges (`.clinical-meter-track` + `.clinical-meter-fill`):** Use for Stage-1/Stage-2 probabilities, attention weights, and severity meters with `@starting-style` sweep and `prefers-reduced-motion` safety built in.
- **Segmented Controls (`.clinical-segment` + `.clinical-segment-item`):** Use for crisp pill/segment transitions (`--ease-out`, `scale(0.97)` press).

Replace hardcoded colors in `frontend/src/components/v2/*.tsx` using this mapping:

| Legacy Pattern | Replace With |
| --- | --- |
| `bg-white` | `bg-surface` (or `.clinical-card` / `.clinical-nav-pill`) |
| `bg-[#F3FAFC]` / `bg-[#F5F5F7]` | `bg-surface-subtle` (or `.clinical-well` / `.clinical-input` / `.clinical-dropzone`) |
| `bg-[#E8F1F6]` / `bg-[#DCECF1]` | `bg-surface-muted` |
| `bg-[#ECFEFF]` | `bg-primary-soft` (with `text-primary-soft-fg border-primary-soft-border`) |
| `text-[#164E63]` | `text-ink` |
| `text-[#475569]` / `text-[#334155]` | `text-ink-secondary` |
| `text-[#64748B]` / `text-[#94A3B8]` | `text-ink-muted` |
| `text-[#0891B2]` / `text-[#0E7490]` | `text-primary-text` |
| `bg-[#0891B2]` + `text-white` | `bg-primary text-primary-fg hover:bg-primary-hover` (or `.clinical-btn-primary`) |
| `bg-[#059669]` + `text-white` | `bg-accent text-accent-fg hover:bg-accent-hover` (or `.clinical-btn-cta`) |
| `bg-[#ECFDF5]` + `text-[#047857]` | `bg-success-soft text-success-soft-fg border-success-soft-border` (or `.clinical-badge-success`) |
| `bg-[#FFFBEB]` + `text-[#92400E]` / `text-[#B45309]` | `bg-warning-soft text-warning-soft-fg border-warning-soft-border` (or `.clinical-alert-warning`) |
| `bg-[#FEF2F2]` + `text-[#DC2626]` / `text-[#991B1B]` / `text-[#7F1D1D]` | `bg-danger-soft text-danger-soft-fg border-danger-soft-border` (or `.clinical-alert-danger` / `.clinical-alert-hardstop`) |
| `border-[#CBEBF2]` / `ring-[#DCECF1]` | `border-line` / `ring-line` (or `border-line-control` on inputs) |
| `ring-offset-white` / `ring-white` | `ring-offset-surface` / `ring-surface` |
| `transition-all` | Explicit `transition-[color,background-color,border-color,transform,opacity] duration-150` or `.clinical-btn` |

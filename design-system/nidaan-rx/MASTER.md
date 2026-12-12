# Nidaan-Rx Clinical Design System (`MASTER.md`)

Single source of truth for Nidaan-Rx v2.0 visual identity, three-layer design tokens, WCAG AA contrast guarantees, motion physics, and component classes.

---

## 1. Visual Identity & Clinical Philosophy

**Domain:** Multimodal dermatology triage and Jan Aushadhi (PMBJP) generic equivalence calibrated for Indian skin tones (Monk 1–10 / Fitzpatrick I–VI) with a 12-gate safety engine.

**Aesthetic Direction — *Apple Clean Neutral + System Blue*:**
- **Skin-Tone Neutrality (Critical for Dermatology):** True neutral mineral grays (`#F5F5F7` canvas, `#FFFFFF` surface) in light mode and crisp Cupertino obsidian (`#000000` canvas, `#1C1C1E` surface, `#2C2C2E` inset wells) in dark mode avoid color cast on uploaded lesion photographs and Monk 1–10 skin tone swatches.
- **Restrained Apple System Accents (Zero AI Slop):** No dot-grid backdrops, no radial glow blobs, no 3px colored KPI left stripes, no teal/cyan gradient washes, and no `next/font/google` network fetches. Interactive accents use **Apple System Blue** (`#007AFF` / `#0066CC` light, `#0A84FF` / `#409CFF` dark), paired with **Apple System Green** (`#1A7F37` / `#30D158`), **Apple System Orange** (`#B25000` / `#FF9F0A`), and **Apple System Red** (`#D70015` / `#FF6961`).
- **Anti-Patterns Explicitly Prohibited:**
  - No `html.dark .bg-white !important` selector overrides or ad-hoc hex colors in TSX components.
  - No decorative dot-grids, radial glow blobs, colored left-edge card stripes, or cyan/purple gradients.
  - No `transition: all`, no `scale(0)` entry pops, no un-gated `:hover` transforms on touch devices.

---

## 2. Three-Layer Token Architecture

Tokens flow strictly downward: **Primitive (`--p-*`) → Semantic (`--s-*`) → Component (`--card-*`, `--btn-*`, `--input-*`)**.
Tailwind CSS v4 `@theme inline` maps semantic variables into native utilities (`bg-canvas`, `bg-surface`, `text-ink`, `border-line`, etc.) so dark mode toggles dynamically via `html.dark` without `!important` hacks.

### Layer 1: Primitive Tokens (`--p-*`)

| Group | Token | Value | Notes |
| --- | --- | --- | --- |
| **Apple Light Neutrals** | `--p-white` | `#FFFFFF` | Card & active pill surface |
| | `--p-gray-50` | `#F5F5F7` | Neutral Apple light page canvas |
| | `--p-gray-100` | `#F2F2F7` | Nested wells, inputs, dropzones |
| | `--p-gray-200` | `#E5E5EA` | Muted tracks, unselected chips |
| | `--p-gray-300` | `#D1D1D6` | Muted hover fill |
| | `--p-gray-450` | `#7E7E84` | Control borders (`>= 3.6:1` UI contrast) |
| | `--p-gray-500` | `#6E6E73` | Muted ink (`>= 4.54:1` on well/canvas/card) |
| | `--p-gray-600` | `#515154` | Secondary body ink (`>= 6.3:1` on all light surfaces) |
| | `--p-gray-900` | `#1D1D1F` | Primary Apple graphite ink (`>= 15.4:1`) |
| **Apple Dark Neutrals** | `--p-dark-950` | `#000000` | True black dark canvas |
| | `--p-dark-920` | `#141416` | Brand panel dark graphite |
| | `--p-dark-900` | `#1C1C1E` | Dark elevated card & chrome surface |
| | `--p-dark-800` | `#2C2C2E` | Dark nested well, input, muted track |
| | `--p-dark-700` | `#3A3A3C` | Dark hover fill |
| | `--p-dark-500` | `#7A7A80` | Dark control borders (`>= 3.27:1` UI contrast) |
| | `--p-dark-400` | `#98989D` | Dark muted ink (`>= 4.85:1` on well/card) |
| | `--p-dark-300` | `#A1A1A6` | Dark secondary body ink (`>= 5.42:1`) |
| | `--p-dark-100` | `#F5F5F7` | Dark primary ink (`>= 15.6:1`) |
| **Apple System Blue** | `--p-blue-50` / `200` | `#EAF3FF` / `#B8D6FA` | Light soft tint & border |
| | `--p-blue-300` / `400` | `#70B5FF` / `#409CFF` | Dark soft-badge ink & AA interactive text (`4.92:1+`) |
| | `--p-blue-dark` / `500` | `#0A84FF` / `#007AFF` | Dark/light decorative strokes & focus rings |
| | `--p-blue-600` / `700` / `800` | `#0071E3` / `#0066CC` / `#0055B3` | Dark button (`4.70:1`), light primary/link (`5.57:1`), hover (`6.9:1`) |
| | `--p-blue-900` | `#004999` | Light soft-badge ink (`7.78:1`) |
| | `--p-blue-950` / `920` | `#10253E` / `#1F4875` | Dark soft surface & border |
| **Apple System Green** | `--p-green-50` / `200` | `#EDF9F0` / `#B6E3C3` | Light success/PMBJP surface & border |
| | `--p-green-300` / `400` | `#62DF82` / `#30D158` | Dark soft-badge ink (`9.17:1`) & success text (`8.42:1`) |
| | `--p-green-600` / `700` | `#1A7F37` / `#16652B` | Primary CTA fill (`5.08:1`), hover/light soft ink (`6.62:1`) |
| | `--p-green-950` / `850` | `#102917` / `#1F5C31` | Dark success surface & border |
| **Apple System Orange** | `--p-amber-50` / `200` | `#FFF5EB` / `#F6CFAC` | Light caution surface & border |
| | `--p-amber-300` / `400` | `#FFB340` / `#FF9F0A` | Dark soft-badge ink (`9.11:1`) & warning text (`8.28:1`) |
| | `--p-amber-700` / `800` / `900` | `#B25000` / `#9C4400` / `#8A3B00` | Solid warning fill (`5.20:1`), text (`6.48:1`), soft ink (`7.21:1`) |
| | `--p-amber-950` / `850` | `#2B1E08` / `#6B4811` | Dark warning surface & border |
| **Apple System Red** | `--p-red-50` / `200` | `#FFF0F1` / `#F7B9BF` | Light danger surface & border |
| | `--p-red-300` / `400` / `dark` | `#FFD0CC` / `#FF6961` / `#FF453A` | Dark soft ink (`12.58:1`), danger text (`4.94:1+`), decorative red |
| | `--p-red-700` / `800` / `900` | `#D70015` / `#B80012` / `#A60010` | Solid fill (`5.38:1`), hover (`6.89:1`), light soft ink (`7.22:1`) |
| | `--p-red-950` / `850` | `#2C1214` / `#7D262B` | Dark danger surface & border |

---

### Layer 2: Semantic Tokens & Tailwind `@theme inline` Utilities

All color tokens switch automatically under `html.dark`. Component authors should use the Tailwind utilities below (or `var(--color-*)` / `var(--s-*)`) and **never hardcode hex colors** for UI chrome.

| Semantic Token | Tailwind Class(es) | Light Value | Dark Value | Purpose |
| --- | --- | --- | --- | --- |
| `--color-canvas` | `bg-canvas` | `#F5F5F7` | `#000000` | Page background |
| `--color-surface` | `bg-surface` | `#FFFFFF` | `#1C1C1E` | Primary cards, hero panels, active pill |
| `--color-surface-elevated` | `bg-surface-elevated` | `#FFFFFF` | `#1C1C1E` | Frosted header, dock, drawer bar |
| `--color-surface-subtle` | `bg-surface-subtle` | `#F2F2F7` | `#2C2C2E` | Nested wells, inputs, dropzones, row hover |
| `--color-surface-muted` | `bg-surface-muted` | `#E5E5EA` | `#2C2C2E` | Tab tracks, inactive chips, secondary btns |
| `--color-surface-hover` | `bg-surface-hover` | `#D1D1D6` | `#3A3A3C` | Hover fill for muted controls |
| `--color-scrim` | `bg-scrim` | `rgb(0 0 0 / 0.36)` | `rgb(0 0 0 / 0.68)` | Modal & drawer backdrop |
| `--color-ink` | `text-ink` | `#1D1D1F` | `#F5F5F7` | Primary headings & clinical labels |
| `--color-ink-secondary` | `text-ink-secondary` | `#515154` | `#A1A1A6` | Body copy, descriptions, table headers |
| `--color-ink-muted` | `text-ink-muted` | `#6E6E73` | `#98989D` | Captions, placeholders, metadata |
| `--color-line` | `border-line`, `ring-line`, `divide-line` | `rgb(0 0 0 / 0.08)` | `rgb(255 255 255 / 0.12)` | Hairline card borders & dividers |
| `--color-line-strong` | `border-line-strong`, `ring-line-strong` | `rgb(0 0 0 / 0.14)` | `rgb(255 255 255 / 0.18)` | Header, dock, drawer borders |
| `--color-line-control` | `border-line-control`, `ring-line-control` | `#7E7E84` | `#7A7A80` | Input borders, dashed dropzones (`>= 3.2:1`) |
| `--color-ring` | `ring-ring` | `#007AFF` | `#0A84FF` | `:focus-visible` keyboard ring |
| `--color-primary` | `bg-primary`, `text-primary-fg` | `#0066CC` / `#FFFFFF` | `#0071E3` / `#FFFFFF` | Selected pills, primary buttons |
| `--color-primary-hover` | `hover:bg-primary-hover` | `#0055B3` | `#0066CC` | Primary button hover |
| `--color-primary-text` | `text-primary-text` | `#0066CC` | `#409CFF` | Inline links, active nav text, metrics |
| `--color-primary-soft` | `bg-primary-soft` | `#EAF3FF` | `#10253E` | Highlighted differential / info box bg |
| `--color-primary-soft-fg` | `text-primary-soft-fg` | `#004999` | `#70B5FF` | Text inside soft info badges/cards |
| `--color-primary-soft-border` | `border-primary-soft-border`, `ring-primary-soft-border` | `#B8D6FA` | `#1F4875` | Border around soft info containers |
| `--color-accent` | `bg-accent`, `text-accent-fg` | `#1A7F37` / `#FFFFFF` | `#1A7F37` / `#FFFFFF` | Primary CTA buttons, PMBJP savings pill |
| `--color-accent-hover` | `hover:bg-accent-hover` | `#16652B` | `#16652B` | CTA button hover |
| `--color-success-text` | `text-success-text` | `#1A7F37` | `#30D158` | Positive delta, MRP price, check icons |
| `--color-success-soft` | `bg-success-soft` | `#EDF9F0` | `#102917` | Verified PMBJP / profile-loaded surfaces |
| `--color-success-soft-fg` | `text-success-soft-fg` | `#16652B` | `#62DF82` | Text inside soft success badges/panels |
| `--color-success-soft-border` | `border-success-soft-border`, `ring-success-soft-border` | `#B6E3C3` | `#1F5C31` | Border around success panels |
| `--color-warning` | `bg-warning`, `text-warning-fg` | `#B25000` / `#FFFFFF` | `#B25000` / `#FFFFFF` | Solid warning CTAs (Reconnect, Gate 8 pill) |
| `--color-warning-text` | `text-warning-text` | `#9C4400` | `#FF9F0A` | Pain/warning score labels |
| `--color-warning-soft` | `bg-warning-soft` | `#FFF5EB` | `#2B1E08` | Amber banner, pregnancy/dosage notice bg |
| `--color-warning-soft-fg` | `text-warning-soft-fg` | `#8A3B00` | `#FFB340` | Text inside amber alert/badge |
| `--color-warning-soft-border` | `border-warning-soft-border`, `ring-warning-soft-border` | `#F6CFAC` | `#6B4811` | Border around amber alert/badge |
| `--color-danger` | `bg-danger`, `text-danger-fg` | `#D70015` / `#FFFFFF` | `#D70015` / `#FFFFFF` | Hard-stop active counter, destructive CTA |
| `--color-danger-text` | `text-danger-text` | `#D70015` | `#FF6961` | Inline error label / safety flag count |
| `--color-danger-soft` | `bg-danger-soft` | `#FFF0F1` | `#2C1214` | Red-flag / DDI / Hard-Stop alert surface |
| `--color-danger-soft-fg` | `text-danger-soft-fg` | `#A60010` | `#FFD0CC` | Text inside danger alerts/badges |
| `--color-danger-soft-border` | `border-danger-soft-border`, `ring-danger-soft-border` | `#F7B9BF` | `#7D262B` | Border around danger alerts/badges |

#### WCAG AA Contrast Verification Matrix

Every semantic foreground/background pair meets or exceeds WCAG 2.1 AA (`>= 4.5:1` normal text, `>= 3.0:1` UI boundaries/focus):

- **Light Mode:**
  - `ink` on `surface` / `canvas`: `16.83:1` / `15.46:1`
  - `ink-secondary` on `surface` / `surface-subtle` / `surface-muted`: `7.91:1` / `7.09:1` / `6.30:1`
  - `ink-muted` on `surface` / `canvas` / `surface-subtle`: `5.07:1` / `4.66:1` / `4.54:1`
  - White on `primary` (`#0066CC`): `5.57:1` · `primary-text` on `surface` / `surface-subtle`: `5.57:1` / `4.99:1`
  - White on `accent` (`#1A7F37`): `5.08:1` · `success-soft-fg` on `success-soft`: `6.62:1`
  - White on `warning` (`#B25000`): `5.20:1` · `warning-soft-fg` on `warning-soft`: `7.21:1`
  - White on `danger` (`#D70015`): `5.38:1` · `danger-soft-fg` on `danger-soft`: `7.22:1`
  - `line-control` on `surface-subtle`: `3.62:1` · `ring` on `surface`: `4.02:1`
- **Dark Mode:**
  - `ink` on `surface` / `canvas`: `15.63:1` / `19.29:1`
  - `ink-secondary` on `surface` / `surface-subtle`: `6.61:1` / `5.42:1`
  - `ink-muted` on `surface` / `surface-subtle`: `5.92:1` / `4.85:1`
  - White on `primary` (`#0071E3`): `4.70:1` · `primary-text` (`#409CFF`) on `surface` / `surface-subtle`: `6.01:1` / `4.92:1`
  - `accent` / `warning` / `danger` solid buttons with `#FFFFFF`: `5.08:1` / `5.20:1` / `5.38:1`
  - `success-text` on `surface` / `success-soft`: `8.42:1` / `7.68:1` · `success-soft-fg` on `success-soft`: `9.17:1`
  - `warning-text` on `surface` / `warning-soft`: `8.28:1` / `7.91:1` · `warning-soft-fg` on `warning-soft`: `9.11:1`
  - `danger-text` on `surface` / `surface-subtle`: `6.03:1` / `4.94:1` · `danger-soft-fg` on `danger-soft`: `12.58:1`
  - `line-control` on `surface-subtle`: `3.27:1` · `ring` (`#0A84FF`) on `surface`: `4.66:1`
- **Monk Skin Tone Swatch Labels (`SkinTonePicker`):**
  - Swatches `1–6` (including Monk 6 `#A07E56`): use dark ink `#1A120B` (`4.94:1` on Monk 6).
  - Swatches `7–10`: use `#FFFFFF` ink.

---

### Layer 3: Component Classes (`globals.css` `@layer components`)

All component classes live in `@layer components` so Tailwind utilities (`p-*`, `w-full`, `sm:*`) override cleanly without `!important`.

| Class | Usage |
| --- | --- |
| `.clinical-header` | macOS frosted translucent header (`saturate(180%) blur(20px)`, `border-b`) |
| `.clinical-dock` | macOS frosted floating pill dock (`saturate(180%) blur(20px)`, `--shadow-dock`) |
| `.clinical-nav-rail` | Segmented navigation track |
| `.clinical-nav-pill` | Nav tab pill (`min-height: 44px`, `[aria-current="page"]` active state) |
| `.clinical-brand-panel` | Apple dark graphite showcase panel (`#1D1D1F` light / `#141416` dark) for `AuthScreen` |
| `.clinical-card` | Primary elevated content card (`20px` radius, hairline border, quiet shadow) |
| `.clinical-well` | Secondary inset container (`16px` radius, `--s-surface-subtle`, zero drop shadow) |
| `.clinical-card-highlight` | Emphasized selection/top-match panel (`--s-primary-soft` + soft border) |
| `.clinical-canvas-bg` | Clean solid `var(--s-canvas)` studio backdrop (zero dot-grids or blobs) |
| `.clinical-studio-container` | Wide asymmetric clinical studio container (`max-width: 1220px`, centered) |
| `.clinical-bento` | Crisp studio panel (`16px` radius, hairline border, `--shadow-xs`) |
| `.clinical-hero-panel` | Clean Apple surface studio banner (`20px` radius, hairline border, `--shadow-card`) |
| `.clinical-telemetry-rail` | Sticky diagnostic context/telemetry rail (`16px` radius, hairline border) |
| `.clinical-kpi-card` (+ `-success` / `-warning` / `-danger`) | Quiet Apple metric tile (`12px` radius, clean hairline border, optional soft status surface) |
| `.clinical-segment` / `.clinical-segment-item` | Segmented toggle track & pill (`min-height: 44px`, `--ease-out`, `scale(0.97)` press) |
| `.body-zone-silhouette` / `.body-zone-path` | Interactive SVG anatomical body map silhouette & clickable/focusable regions (Apple System Blue `#007AFF`/`#0A84FF` active/hover strokes, pointer-gated hover) |
| `.viewfinder-corners` | Dermatoscope camera L-bracket corners (`::after` overlay; `.is-dragover` / `.is-active` / `.is-filled`) |
| `.clinical-meter-track` / `.clinical-meter-fill` (+ `-success` / `-warning` / `-danger`) | Smooth `--ease-out` posterior/attention meter with `@starting-style` sweep & reduced-motion fallback |
| `.clinical-btn` | Base button (`min-height: 44px`, pill radius, Emil `--ease-out` press `scale(0.97)`) |
| `.clinical-btn-compact` | Compact `36px` height modifier for dense table/inline actions only |
| `.clinical-btn-primary` / `-cta` / `-secondary` / `-outline` / `-ghost` / `-warning` / `-danger` / `-danger-soft` | Semantic button variants (all `>= 4.5:1`) |
| `.clinical-icon-btn` | `44px × 44px` circular icon button (`ThemeToggle`, sign-out, modal close) |
| `.clinical-chip` | Selectable filter/site/climate/tag pill (`min-height: 44px`, `[aria-pressed="true"]` / `.is-active`) |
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

### Typography (Native Apple SF Pro System Stack in `globals.css`)
Zero external Google Font fetches (`next/font/google` removed for instant native rendering and offline builds):
- **Headings (`--font-heading`):** `-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Helvetica Neue", system-ui, sans-serif`
- **Body (`--font-sans`):** `-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", "Helvetica Neue", system-ui, sans-serif`
- **Clinical Data (`--font-mono`):** `"SF Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace` — always paired with `tabular-nums`.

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
- **Elevation Separation:** Alternate clean `.clinical-hero-panel` headers, `.clinical-bento` panels, `.clinical-telemetry-rail` diagnostic rails, `.clinical-kpi-card` tiles, and `.clinical-well` inset containers (`16px` radius, zero shadow).

### Radius Hierarchy
- `8px` (`--r-sm` / `rounded-control`): Small nested segmented buttons, delete icon buttons
- `12px` (`--r-md` / `rounded-input`): Form inputs, selects, textareas, KPI tiles, inline code blocks
- `16px` (`--r-lg` / `rounded-well`): Alert banners, nested wells, photo upload slots, bento panels
- `20px` (`--r-xl` / `rounded-card`): Primary `.clinical-card`, `.clinical-hero-panel`, Auth split container
- `9999px` (`--r-pill` / `rounded-full`): Action buttons, status badges, nav rail, floating dock

---

## 4. Motion & Interaction Engineering

Grounded in Emil Kowalski's design-engineering framework:
- **Custom Curves:**
  - `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)` — enters, exits, popovers, button press
  - `--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1)` — on-screen state movement
  - `--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1)` — sheet/drawer entrance
- **Durations:**
  - Press feedback: `140ms` · Controls/chips: `160ms` · Modals/accordions: `220ms` · Drawers: `320ms`.
- **Tactile Press Feedback:** Pressable buttons, switches, tabs, and segments scale to `scale(0.97)` on `:active:not(:disabled)`.
- **No `scale(0)` or `transition: all`:** Popovers, modals, and icon swaps (`ThemeToggle`) transition from `scale(0.88–0.96)` + `opacity: 0`. Always enumerate explicit transition properties (`transform, opacity, background-color, border-color, color`).
- **Touch Hover Safety:** All hover `transform: scale(...)` / lift effects are wrapped in `@media (hover: hover) and (pointer: fine)` to prevent sticky tap highlights on mobile.
- **Reduced Motion (`prefers-reduced-motion: reduce`):** Removes translate/scale/scroll movement while retaining gentle `150ms ease` opacity/color feedback so state changes remain legible.

---

## 5. Accessibility & Clinical Safety Checklist

1. **Touch Targets:** Every interactive control (`ThemeToggle`, nav pills, password eye toggle, delete buttons, inputs, primary CTAs) must have `>= 44px` hit height/area (`min-h-11` / `h-11 w-11`) and `>= 8px` gap (`gap-2`) between adjacent targets.
2. **Form Labels:** Every `<input>`, `<select>`, `<textarea>` must be bound with `<label htmlFor={id}>` (never placeholder-only).
3. **Keyboard & Overlays:**
   - Upload dropzones, body-map SVG regions, and clickable case rows must be keyboard-activatable (`<button>` or `tabIndex={0}` + `Enter`/`Space`).
   - Accordions must set `aria-expanded={open}` and `aria-controls`.
   - Modals and drawers must use `role="dialog" aria-modal="true"`, close on `Escape`, and manage focus cleanly.
4. **Mandatory Clinical Safety Rules (`CLAUDE.md`):**
   - Always render `assessment.disclaimer_banner`.
   - Prominently display `.clinical-alert-hardstop` when `assessment.escalation_hard_stop` is true, and render `assessment.escalation_reason` cleanly in both light and dark modes.

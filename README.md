# Nidaan-Rx v2.0 — AI-Supported Dermatology Triage, Clinical Safety & Jan Aushadhi Generic Matching System

**Nidaan-Rx v2.0** is a full-stack clinical decision-support platform built for Indian dermatology workflows. It combines multi-angle skin lesion computer vision (**PanDerm-Base** with Gated Attention-MIL and zero-gated multimodal fusion), **Stage-2 Bayesian clinical refinement**, a deterministic **12-Gate Clinical Safety Engine (G1–G12)**, and **PaddleOCR-powered prescription scanning** to match commercial dermatology formulations with verified **Jan Aushadhi (PMBJP)** generic alternatives.

> **Medical Disclaimer:** Nidaan-Rx is an academic research prototype and clinical decision-support system. It does **not** provide a medical diagnosis or replace in-person evaluation by a licensed dermatologist.

---

## Key Features

1. **Multi-View Vision Pipeline & Pre-Inference Quality Gate**
   - **Pre-Inference Quality Gate (<50 ms):** OpenCV/YCrCb/HSV checks for resolution (>=224x224), CLAHE-normalized Laplacian sharpness (calibrated for Fitzpatrick I–VI skin tones), flash glare, underexposure, and skin/scalp pixel coverage.
   - **PanDerm-Base + Gated Attention-MIL + Multimodal Fusion:** Pools up to 3 lesion angles with patient metadata (Fitzpatrick I–VI / Monk Skin Tone 1–10, anatomical site, duration, itch/pain scores, scaling, barrier status, triggers, and red flags) across 15 canonical conditions and 10 Tier-1 clinical families.
   - **Mahalanobis OOD Detection & Selective Deferral:** Flags out-of-distribution inputs outside the 95th-percentile calibrated embedding manifold and supports validation-calibrated confidence deferral.

2. **Stage-2 Bayesian Clinical Refinement**
   - Refines Stage-1 vision probabilities using bounded likelihood ratios across anatomical-site compatibility, symptom severity (itch, pain/burning), lesion duration, surface morphology, and reported triggers.

3. **Deterministic 12-Gate Clinical Safety Engine (G1–G12)**
   - **G1–G3 (PMBJP Chemical Equivalence):** Verifies exact salt-set equality, strict numeric dosage-strength alignment, and compatible dosage vehicle against the Jan Aushadhi catalog.
   - **G4 / G4B / G4C (Hard Stops & Discordance Guards):** Suppresses treatment cards and escalates care on urgent red flags, OOD flags, close cross-family differentials, or asymptomatic visual-clinical contradictions.
   - **G5 (Steroid-on-Infection Block):** Blocks topical corticosteroids when fungal, viral, bacterial, or parasitic infections appear in the differential.
   - **G6–G9 (Patient-Specific Safety):** Enforces pediatric/age ceilings, pregnancy/lactation restrictions, systemic condition checks, allergy/active conflicts, longitudinal non-response escalation, and weight-based dosing limits.
   - **G10 (Bidirectional Site & Vehicle Gate):** Blocks potent topical steroids on delicate sites (face, eyelids, groin folds) and restricts scalp-only shampoos/lotions to hair-bearing sites (scalp, beard).
   - **G11–G12 (DDI & Photosensitivity Guard):** Screens oral medications for serious drug-drug interactions and enforces night-only + SPF 30+ precautions on photosensitizing actives.

4. **Prescription OCR & Jan Aushadhi (PMBJP) Matching**
   - Extracts medication names, strengths, and dosage forms from uploaded prescriptions via **PaddleOCR**, matching commercial 1mg dermatology SKUs (13,432 entries) against verified Jan Aushadhi generics (160 SKUs) with cost-savings estimates.
   - Includes `rx_synth/` (Jinja2 + Playwright + Augraphy/OpenCV) to generate synthetic Indian prescription images for OCR benchmarking.

5. **Longitudinal Follow-Up, Experiment Tracking & Clinical PDF Reports**
   - Persists authenticated patient cases and follow-up visits in SQLite, exports structured clinical triage audit PDFs, and supports **Comet ML** experiment tracking.

---

## Certified 0-Leakage Evaluation Summary

All Stage-1 vision head evaluations were audited for embedding-level cross-split leakage (`clean_splits_dedup.py`), moving 34 duplicate-component cases into training to certify **0 cross-split pairs > 0.985 cosine similarity** across **4,966 train / 1,038 validation / 1,042 held-out test** cases (15 canonical classes, 10 Tier-1 families).

### Held-Out Test Comparison (`split == 2`)

| Model (PanDerm-Base Backbone) | Tier-1 Acc | Tier-1 Macro-F1 | Canonical Top-1 | Canonical Top-3 | Canonical Macro-F1 | ECE (↓) | Test OOD Rate |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Baseline Stage-4** (Multimodal Fusion) | 77.45% | 67.03% | 67.95% | 89.64% | 61.17% | 0.0511 | 5.85% |
| **Boosted Stage-4** (Warm-Start + Mixup + EMA + Soup) | **78.60%** | **69.52%** | **69.96%** | **90.88%** | **64.48%** | 0.0507 | **5.18%** |
| **Stage-4 v2** (SupCon + Class-Balanced Sampling) | 78.50% | 68.27% | 69.29% | 90.60% | 62.79% | **0.0418** | 5.85% |

### Selective Prediction (Validation-Calibrated Joint Max-Prob / Margin / OOD Deferral)

| Target Coverage | Actual Test Coverage | Confident Top-1 Acc | Confident Tier-1 Acc | Confident Macro-F1 |
| :---: | :---: | :---: | :---: | :---: |
| 100% | 100.00% (1,042/1,042) | 69.29% | 78.50% | 62.79% |
| 70% | 65.26% (680/1,042) | 84.56% | 89.85% | 74.44% |
| 50% | 50.00% (521/1,042) | 89.64% | 92.51% | 79.45% |
| 40% | 41.94% (437/1,042) | **91.08%** | **92.91%** | **80.86%** |

- **Automated Test Suite:** 52 backend tests passing (`pytest backend/tests/ -v`).
- **Audit Artifacts:** See `backend/artifacts/dedup_split_report.json`, `backend/artifacts/error_audit.json`, and `backend/artifacts/stage4_v2_clean/`.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | Next.js 16, React, TypeScript, Tailwind CSS |
| **Backend API** | Python 3.12+, FastAPI, Uvicorn, Pydantic v2 |
| **Database & Auth** | SQLite, JWT Bearer Authentication, Password Hashing |
| **Vision & ML** | PyTorch, PanDerm-Base (ViT-B/16), Gated Attention-MIL, Mahalanobis OOD, OpenCV, NumPy, Pillow |
| **Clinical Engine** | Bayesian Knowledge Graph + Deterministic 12-Gate Safety Engine (G1–G12) |
| **OCR & Generics** | PaddleOCR, Jan Aushadhi (PMBJP) & 1mg Reference Catalogs |
| **Experiment Tracking & Eval** | Comet ML, pytest, HTTPX, Matplotlib, Seaborn, `rx_synth` |

---

## Project Structure

```text
Nidaan-Rx/
├── backend/
│   ├── app/
│   │   ├── api/                # FastAPI routers (auth, triage, Rx OCR, follow-ups, PDF export)
│   │   ├── core/               # Knowledge graph, Bayesian modifier, 12-gate safety engine, schemas
│   │   ├── models/             # NidaanMultimodalNet, Gated Attention-MIL, Cross-Attention Fusion, OOD
│   │   ├── services/           # Inference service, Rx scanner, PDF generator, SQLite persistence
│   │   ├── vision/             # PanDerm-Base extractor, quality gate, taxonomy mapper
│   │   └── main.py             # FastAPI entrypoint
│   ├── artifacts/              # Production checkpoint (nidaan_v2_panderm_base_stage4.pt) & audit JSONs
│   ├── scripts/                # Ablation, boosted soup trainer, dedup audit, Comet logger, Colab fine-tune
│   └── tests/                  # Pytest suites (52 API, quality gate, safety gate & regression tests)
├── data/
│   ├── processed/              # Parsed PMBJP & 1mg dermatology catalogs + v2 embeddings/manifest
│   └── raw/                    # Lightweight reference CSVs (PMJAY list, symptom dataset)
├── design-system/              # UI design specification
├── frontend/                   # Next.js 16 + TypeScript + Tailwind CSS web app
├── reports/                    # Evaluation summary and publication figures
├── rx_synth/                   # Synthetic Indian prescription dataset generator
├── scripts/                    # Report figure generation scripts
├── .env.example                # Environment variable template (Comet ML)
├── dev.sh                      # One-command macOS/Linux dev launcher
├── requirements.txt            # Cross-platform Python dependencies
└── README.md


---

### 2. Review, Commit & Push

Once `git status --short` looks clean (no `.env`, no `*_raw_backup.npz`, no `*.db`), run:

```bash
bash << 'EOF'
cd /Users/hrshil__/Desktop/Nidaan-Rx
git add -A
echo "=== Staged files ==="
git diff --cached --name-only
git commit -m "Clean repo, update README & requirements, certify 0-leakage split, add error audit & Comet ML tracking"
git push

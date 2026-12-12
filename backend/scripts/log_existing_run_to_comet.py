#!/usr/bin/env python3
"""Upload the already-trained Nidaan-Rx v2.0 Stage-4 checkpoint & reports to Comet ML."""

from __future__ import annotations

import json
import os
import sys
from pathlib import Path

from comet_ml import start
from comet_ml.integration.pytorch import log_model
import torch

SCRIPT_DIR = Path(__file__).resolve().parent
BACKEND_DIR = SCRIPT_DIR.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.models.fusion_net import NidaanMultimodalNet


def _load_dotenv(env_path: Path = Path(".env")) -> None:
    if not env_path.exists():
        return
    for raw in env_path.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        os.environ.setdefault(k.strip(), v.strip().strip('"').strip("'"))


def main() -> None:
    _load_dotenv()
    api_key = os.getenv("COMET_API_KEY")
    if not api_key:
        raise RuntimeError("Set COMET_API_KEY in .env before running.")

    ckpt_path = Path("backend/artifacts/nidaan_v2_panderm_base_stage4.pt")
    if not ckpt_path.exists():
        raise FileNotFoundError(f"Checkpoint not found: {ckpt_path}")

    ckpt = torch.load(ckpt_path, map_location="cpu", weights_only=False)
    model = NidaanMultimodalNet(
        embed_dim=int(ckpt["embed_dim"]),
        tabular_dim=int(ckpt["tabular_dim"]),
        num_tier1=len(ckpt["tier1_classes"]),
        num_tier2=len(ckpt["tier2_classes"]),
        num_canonical=len(ckpt["canonical_classes"]),
        stage=ckpt["stage"],
    )
    model.load_state_dict(ckpt["model_state_dict"])
    model.eval()

    experiment = start(
        api_key=api_key,
        project_name=os.getenv("COMET_PROJECT_NAME", "nidaan-rx"),
        workspace=os.getenv("COMET_WORKSPACE", "harshil-chauhan"),
    )
    try:
        experiment.set_name(f"{ckpt['backbone']}-{ckpt['stage']}-production")
        experiment.add_tags([ckpt["backbone"], ckpt["stage"], "production-artifact", "nidaan-v2"])

        experiment.log_parameters(
            {
                "backbone": ckpt["backbone"],
                "stage": ckpt["stage"],
                "embed_dim": int(ckpt["embed_dim"]),
                "tabular_dim": int(ckpt["tabular_dim"]),
                "num_tier1": len(ckpt["tier1_classes"]),
                "num_tier2": len(ckpt["tier2_classes"]),
                "num_canonical": len(ckpt["canonical_classes"]),
                "trainable_params": sum(p.numel() for p in model.parameters() if p.requires_grad),
            }
        )

        test_metrics = ckpt.get("test_metrics", {})
        with experiment.test():
            experiment.log_metrics({k: v for k, v in test_metrics.items() if isinstance(v, (int, float))})

        log_model(
            experiment,
            model=model,
            model_name=f"nidaan-v2-{ckpt['backbone']}-stage4",
            metadata={
                "backbone": ckpt["backbone"],
                "stage": ckpt["stage"],
                "calibrated_temperature": test_metrics.get("calibrated_temperature"),
                "ood_threshold_95": test_metrics.get("ood_threshold_95"),
            },
        )
        experiment.log_asset(str(ckpt_path), file_name=ckpt_path.name)

        report_json = Path(f"backend/artifacts/ablation_report_{ckpt['backbone']}.json")
        if report_json.exists():
            experiment.log_asset(str(report_json), file_name=report_json.name)

        reports_dir = Path("reports")
        if reports_dir.exists():
            for img in sorted(reports_dir.glob("*.png")):
                experiment.log_image(str(img), name=img.name)

        print(f"[OK] Logged production model & artifacts to Comet: {experiment.url}")
    finally:
        experiment.end()


if __name__ == "__main__":
    main()

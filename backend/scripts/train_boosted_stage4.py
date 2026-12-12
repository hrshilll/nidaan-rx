#!/usr/bin/env python3
"""
Nidaan-Rx v2.0 — Boosted Stage-4 Multimodal Trainer (Regularized + Warm-Start + EMA + Greedy Model Soup).

Strictly preserves split separation:
  - split == 0: train (embedding jitter, feature dropout, view-safe manifold mixup)
  - split == 1: val   (epoch selection, greedy model soup, L-BFGS temperature, OOD 95th pct)
  - split == 2: test  (held-out final evaluation only)

Produces a single drop-in NidaanMultimodalNet checkpoint compatible with
backend/app/services/inference.py (zero extra inference latency).
"""

from __future__ import annotations

import argparse
import copy
import json
import os
import sys
import time
from pathlib import Path
from typing import Any

try:
    from comet_ml import start as comet_start
    from comet_ml.integration.pytorch import log_model as comet_log_model
except ImportError:
    comet_start = None
    comet_log_model = None

import numpy as np
import torch
import torch.nn as nn
import torch.nn.functional as F
from torch.utils.data import DataLoader, TensorDataset

SCRIPT_DIR = Path(__file__).resolve().parent
BACKEND_DIR = SCRIPT_DIR.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.models.fusion_net import (
    AblationStage,
    MahalanobisOODDetector,
    NidaanMultimodalNet,
)
from app.vision.extractor import resolve_device


def _load_dotenv_if_present(env_path: Path = Path(".env")) -> None:
    if not env_path.exists():
        return
    for raw in env_path.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        os.environ.setdefault(k.strip(), v.strip().strip('"').strip("'"))


def compute_macro_f1(y_true: np.ndarray, y_pred: np.ndarray, num_classes: int) -> float:
    f1s: list[float] = []
    for c in range(num_classes):
        tp = float(np.sum((y_true == c) & (y_pred == c)))
        fp = float(np.sum((y_true != c) & (y_pred == c)))
        fn = float(np.sum((y_true == c) & (y_pred != c)))
        denom = 2.0 * tp + fp + fn
        if denom > 0:
            f1s.append((2.0 * tp) / denom)
    return float(np.mean(f1s)) if f1s else 0.0


def compute_per_class_metrics(
    y_true: np.ndarray,
    y_pred: np.ndarray,
    class_names: list[str],
    train_counts: np.ndarray | None = None,
) -> list[dict[str, Any]]:
    rows: list[dict[str, Any]] = []
    for c, name in enumerate(class_names):
        tp = int(np.sum((y_true == c) & (y_pred == c)))
        fp = int(np.sum((y_true != c) & (y_pred == c)))
        fn = int(np.sum((y_true == c) & (y_pred != c)))
        support = int(np.sum(y_true == c))
        prec = tp / (tp + fp) if (tp + fp) > 0 else 0.0
        rec = tp / (tp + fn) if (tp + fn) > 0 else 0.0
        f1 = (2.0 * tp) / (2.0 * tp + fp + fn) if (2.0 * tp + fp + fn) > 0 else 0.0
        rows.append({
            "class_id": c,
            "class_name": name,
            "train_support": int(train_counts[c]) if train_counts is not None else -1,
            "test_support": support,
            "tp": tp,
            "fp": fp,
            "fn": fn,
            "precision": round(prec, 4),
            "recall": round(rec, 4),
            "f1": round(f1, 4),
        })
    return rows


def compute_ece(probs: np.ndarray, y_true: np.ndarray, n_bins: int = 15) -> float:
    confidences = probs.max(axis=1)
    predictions = probs.argmax(axis=1)
    accuracies = (predictions == y_true).astype(np.float32)
    bin_bounds = np.linspace(0.0, 1.0, n_bins + 1)
    ece = 0.0
    for i in range(n_bins):
        in_bin = (confidences > bin_bounds[i]) & (confidences <= bin_bounds[i + 1])
        prop = float(np.mean(in_bin))
        if prop > 0:
            ece += abs(float(np.mean(accuracies[in_bin])) - float(np.mean(confidences[in_bin]))) * prop
    return float(ece)


def fit_temperature(logits: torch.Tensor, labels: torch.Tensor) -> float:
    logits = logits.detach().clone()
    labels = labels.detach().clone()
    log_temp = nn.Parameter(torch.zeros(1))
    optimizer = torch.optim.LBFGS([log_temp], lr=0.05, max_iter=60)

    def closure():
        optimizer.zero_grad()
        temp = torch.exp(log_temp).clamp(min=0.1, max=8.0)
        loss = F.cross_entropy(logits / temp, labels)
        loss.backward()
        return loss

    optimizer.step(closure)
    return float(torch.exp(log_temp).clamp(min=0.1, max=8.0).item())


def compute_inverse_freq_weights(labels: np.ndarray, num_classes: int, power: float = 0.45) -> torch.Tensor:
    counts = np.bincount(labels, minlength=num_classes).astype(np.float32)
    counts = np.maximum(counts, 1.0)
    if power <= 0.0:
        return torch.ones(num_classes, dtype=torch.float32)
    weights = (counts.sum() / counts) ** power
    weights = weights / weights.mean()
    return torch.tensor(weights, dtype=torch.float32)


def compute_log_priors(labels: np.ndarray, num_classes: int) -> torch.Tensor:
    counts = np.bincount(labels, minlength=num_classes).astype(np.float32)
    counts = np.maximum(counts, 1.0)
    priors = counts / counts.sum()
    return torch.log(torch.tensor(priors, dtype=torch.float32))


class BoostedHierarchicalLoss(nn.Module):
    """Focal + label-smoothed + optional logit-adjusted hierarchical loss."""

    def __init__(
        self,
        gamma: float = 2.0,
        label_smoothing: float = 0.04,
        tier1_weights: torch.Tensor | None = None,
        canonical_weights: torch.Tensor | None = None,
        tier1_log_priors: torch.Tensor | None = None,
        canonical_log_priors: torch.Tensor | None = None,
        logit_adj_tau: float = 0.0,
        w_tier1: float = 0.35,
        w_tier2: float = 0.20,
        w_canonical: float = 0.45,
    ) -> None:
        super().__init__()
        self.gamma = gamma
        self.label_smoothing = label_smoothing
        self.tier1_weights = tier1_weights
        self.canonical_weights = canonical_weights
        self.tier1_log_priors = tier1_log_priors
        self.canonical_log_priors = canonical_log_priors
        self.logit_adj_tau = logit_adj_tau
        self.w_tier1 = w_tier1
        self.w_tier2 = w_tier2
        self.w_canonical = w_canonical

    def _focal_ce(
        self,
        logits: torch.Tensor,
        targets: torch.Tensor,
        weight: torch.Tensor | None = None,
        log_priors: torch.Tensor | None = None,
    ) -> torch.Tensor:
        if self.logit_adj_tau > 0.0 and log_priors is not None:
            logits = logits + self.logit_adj_tau * log_priors.unsqueeze(0)
        ce = F.cross_entropy(
            logits,
            targets,
            weight=weight,
            reduction="none",
            label_smoothing=self.label_smoothing,
        )
        if self.gamma <= 0.0:
            return ce.mean()
        pt = torch.exp(-ce)
        return (((1.0 - pt) ** self.gamma) * ce).mean()

    def forward(
        self,
        outputs: dict[str, torch.Tensor],
        tier1_y: torch.Tensor,
        tier2_y: torch.Tensor,
        canonical_y: torch.Tensor,
    ) -> torch.Tensor:
        l1 = self._focal_ce(outputs["logits_tier1"], tier1_y, self.tier1_weights, self.tier1_log_priors)
        l2 = self._focal_ce(outputs["logits_tier2"], tier2_y, None, None)
        lc = self._focal_ce(outputs["logits_canonical"], canonical_y, self.canonical_weights, self.canonical_log_priors)
        return self.w_tier1 * l1 + self.w_tier2 * l2 + self.w_canonical * lc


class ModelEMA:
    """Exponential moving average of model weights on CPU/device."""

    def __init__(self, model: nn.Module, decay: float = 0.99) -> None:
        self.decay = decay
        self.shadow: dict[str, torch.Tensor] = {
            k: v.detach().clone() for k, v in model.state_dict().items()
        }

    @torch.no_grad()
    def update(self, model: nn.Module) -> None:
        for k, v in model.state_dict().items():
            if not torch.is_floating_point(v):
                self.shadow[k].copy_(v)
            else:
                self.shadow[k].mul_(self.decay).add_(v.detach(), alpha=1.0 - self.decay)

    def cpu_state_dict(self) -> dict[str, torch.Tensor]:
        return {k: v.detach().cpu().clone() for k, v in self.shadow.items()}


def augment_embeddings(
    b_emb: torch.Tensor,
    b_mask: torch.Tensor,
    gaussian_sigma: float = 0.03,
    feature_dropout: float = 0.15,
) -> torch.Tensor:
    """Apply feature dropout + Gaussian jitter on valid views, keeping unit norm."""
    out = b_emb
    if feature_dropout > 0.0:
        out = F.dropout(out, p=feature_dropout, training=True)
    if gaussian_sigma > 0.0:
        out = out + torch.randn_like(out) * gaussian_sigma
    out = F.normalize(out, p=2, dim=-1)
    return out * b_mask.unsqueeze(-1).float()


def apply_view_safe_mixup(
    b_emb: torch.Tensor,
    b_mask: torch.Tensor,
    b_tab: torch.Tensor,
    b_ht: torch.Tensor,
    b_t1: torch.Tensor,
    b_t2: torch.Tensor,
    b_can: torch.Tensor,
    alpha: float = 0.4,
) -> tuple[
    torch.Tensor,
    torch.Tensor,
    torch.Tensor,
    torch.Tensor,
    torch.Tensor,
    torch.Tensor,
    torch.Tensor,
    torch.Tensor,
    torch.Tensor,
    torch.Tensor,
    float,
]:
    """
    View-safe Manifold Mixup on unit-normalized view embeddings.
    Pairs samples within matching `has_tabular` subgroups and ensures no padded
    zero view slot is mixed into an active view slot.
    """
    bsz = b_emb.shape[0]
    device = b_emb.device
    perm = torch.arange(bsz, device=device)

    for flag in (True, False):
        idx = torch.where(b_ht == flag)[0]
        if idx.numel() > 1:
            shuffled = idx[torch.randperm(idx.numel(), device=device)]
            perm[idx] = shuffled

    lam = float(np.random.beta(alpha, alpha)) if alpha > 0.0 else 1.0
    # Keep lam >= 0.5 or symmetric so interpolation stays well-behaved
    partner_emb = b_emb[perm]
    partner_mask = b_mask[perm]

    # Where partner lacks view slot v, substitute partner's primary view slot 0
    partner_primary = partner_emb[:, :1, :].expand_as(partner_emb)
    safe_partner_emb = torch.where(partner_mask.unsqueeze(-1), partner_emb, partner_primary)

    mixed_emb = lam * b_emb + (1.0 - lam) * safe_partner_emb
    mixed_emb = F.normalize(mixed_emb, p=2, dim=-1) * b_mask.unsqueeze(-1).float()

    mixed_tab = torch.where(
        b_ht.unsqueeze(-1),
        lam * b_tab + (1.0 - lam) * b_tab[perm],
        b_tab,
    )
    return (
        mixed_emb,
        b_mask,
        mixed_tab,
        b_ht,
        b_t1,
        b_t2,
        b_can,
        b_t1[perm],
        b_t2[perm],
        b_can[perm],
        lam,
    )


@torch.no_grad()
def evaluate_split(
    model: NidaanMultimodalNet,
    loader: DataLoader,
    device: torch.device,
    num_tier1: int,
    num_canonical: int,
) -> dict[str, Any]:
    model.eval()
    all_t1_logits, all_can_logits = [], []
    all_t1_y, all_can_y = [], []
    all_reps = []

    for emb, mask, tab, ht, t1_y, _, can_y in loader:
        emb, mask, tab, ht = emb.to(device), mask.to(device), tab.to(device), ht.to(device)
        out = model(emb, mask, tab, has_tabular=ht)
        all_t1_logits.append(out["logits_tier1"].cpu())
        all_can_logits.append(out["logits_canonical"].cpu())
        all_reps.append(out["rep"].cpu().numpy())
        all_t1_y.append(t1_y.numpy())
        all_can_y.append(can_y.numpy())

    t1_logits = torch.cat(all_t1_logits, dim=0)
    can_logits = torch.cat(all_can_logits, dim=0)
    t1_y = np.concatenate(all_t1_y, axis=0)
    can_y = np.concatenate(all_can_y, axis=0)
    reps = np.concatenate(all_reps, axis=0)

    t1_probs = torch.softmax(t1_logits, dim=-1).numpy()
    can_probs = torch.softmax(can_logits, dim=-1).numpy()

    t1_pred = t1_probs.argmax(axis=1)
    can_pred = can_probs.argmax(axis=1)
    top3_hits = sum(
        1 for i, y in enumerate(can_y) if int(y) in np.argsort(can_probs[i])[-3:]
    )

    return {
        "t1_logits": t1_logits,
        "can_logits": can_logits,
        "t1_y": t1_y,
        "can_y": can_y,
        "t1_pred": t1_pred,
        "can_pred": can_pred,
        "reps": reps,
        "tier1_acc": round(float(np.mean(t1_pred == t1_y)), 4),
        "tier1_macro_f1": round(compute_macro_f1(t1_y, t1_pred, num_tier1), 4),
        "canonical_top1_acc": round(float(np.mean(can_pred == can_y)), 4),
        "canonical_top3_acc": round(top3_hits / max(1, len(can_y)), 4),
        "canonical_macro_f1": round(compute_macro_f1(can_y, can_pred, num_canonical), 4),
        "canonical_ece": round(compute_ece(can_probs, can_y), 4),
    }


def selection_score(metrics: dict[str, Any]) -> float:
    return 0.55 * metrics["canonical_macro_f1"] + 0.35 * metrics["tier1_macro_f1"] + 0.10 * metrics["canonical_top1_acc"]


def make_loader(
    data: dict[str, np.ndarray],
    sp_code: int,
    batch_size: int,
    shuffle: bool,
) -> DataLoader:
    idx = np.where(data["split"] == sp_code)[0]
    ds = TensorDataset(
        torch.from_numpy(data["embeddings"][idx].astype(np.float32)),
        torch.from_numpy(data["view_mask"][idx].astype(bool)),
        torch.from_numpy(data["tabular"][idx].astype(np.float32)),
        torch.from_numpy(data["has_tabular"][idx].astype(bool)),
        torch.from_numpy(data["tier1_y"][idx].astype(np.int64)),
        torch.from_numpy(data["tier2_y"][idx].astype(np.int64)),
        torch.from_numpy(data["canonical_y"][idx].astype(np.int64)),
    )
    return DataLoader(ds, batch_size=batch_size, shuffle=shuffle)


def build_optimizer_and_scheduler(
    model: NidaanMultimodalNet,
    base_lr: float,
    weight_decay: float,
    fusion_wd: float,
    visual_lr_mult: float,
    epochs: int,
    steps_per_epoch: int,
    warmup_epochs: int,
    is_stage4_warmstart: bool,
) -> tuple[torch.optim.Optimizer, torch.optim.lr_scheduler.LambdaLR]:
    param_groups: list[dict[str, Any]] = []
    if is_stage4_warmstart:
        vis_decay, vis_no_decay = [], []
        fus_decay, fus_no_decay = [], []
        for name, p in model.named_parameters():
            if not p.requires_grad:
                continue
            is_fusion = name.startswith("fusion.")
            is_no_decay = p.ndim < 2 or name.endswith(".bias") or "norm" in name.lower() or "res_alpha" in name
            if is_fusion:
                (fus_no_decay if is_no_decay else fus_decay).append(p)
            else:
                (vis_no_decay if is_no_decay else vis_decay).append(p)
        if vis_decay:
            param_groups.append({"params": vis_decay, "lr": base_lr * visual_lr_mult, "weight_decay": weight_decay})
        if vis_no_decay:
            param_groups.append({"params": vis_no_decay, "lr": base_lr * visual_lr_mult, "weight_decay": 0.0})
        if fus_decay:
            param_groups.append({"params": fus_decay, "lr": base_lr, "weight_decay": fusion_wd})
        if fus_no_decay:
            param_groups.append({"params": fus_no_decay, "lr": base_lr, "weight_decay": 0.0})
    else:
        decay, no_decay = [], []
        for name, p in model.named_parameters():
            if not p.requires_grad:
                continue
            if p.ndim < 2 or name.endswith(".bias") or "norm" in name.lower():
                no_decay.append(p)
            else:
                decay.append(p)
        if decay:
            param_groups.append({"params": decay, "lr": base_lr, "weight_decay": weight_decay})
        if no_decay:
            param_groups.append({"params": no_decay, "lr": base_lr, "weight_decay": 0.0})

    optimizer = torch.optim.AdamW(param_groups, lr=base_lr)
    total_steps = max(1, epochs * steps_per_epoch)
    warmup_steps = max(1, warmup_epochs * steps_per_epoch)

    def lr_lambda(step: int) -> float:
        if step < warmup_steps:
            return float(step + 1) / float(warmup_steps)
        progress = float(step - warmup_steps) / float(max(1, total_steps - warmup_steps))
        return 0.05 + 0.95 * 0.5 * (1.0 + float(np.cos(np.pi * progress)))

    scheduler = torch.optim.lr_scheduler.LambdaLR(optimizer, lr_lambda=lr_lambda)
    return optimizer, scheduler


def train_regularized_model(
    stage: AblationStage,
    data: dict[str, np.ndarray],
    manifest: dict[str, Any],
    device: torch.device,
    *,
    epochs: int,
    warmup_epochs: int,
    batch_size: int,
    lr: float,
    weight_decay: float,
    fusion_wd: float,
    visual_lr_mult: float,
    dropout: float,
    gaussian_sigma: float,
    feature_dropout: float,
    mixup_prob: float,
    mixup_alpha: float,
    mil_drop_prob: float,
    tabular_drop_prob: float,
    ema_decay: float,
    grad_clip: float,
    weight_power: float,
    focal_gamma: float,
    label_smoothing: float,
    logit_adj_tau: float,
    seed: int,
    init_state_dict: dict[str, torch.Tensor] | None = None,
    quiet: bool = False,
    sampling_alpha: float = 0.0,
    w_supcon: float = 0.0,
) -> tuple[dict[str, torch.Tensor], dict[str, Any]]:
    torch.manual_seed(seed)
    np.random.seed(seed)

    embed_dim = int(data["embeddings"].shape[-1])
    tabular_dim = int(data["tabular"].shape[-1])
    num_t1 = len(manifest["tier1_classes"])
    num_t2 = len(manifest["tier2_classes"])
    num_can = len(manifest["canonical_classes"])

    train_loader = make_loader(data, 0, batch_size=batch_size, shuffle=True)
    if sampling_alpha > 0:
        labels = data['canonical_y'][data['split'] == 0]
        counts = np.bincount(labels)
        sampler = torch.utils.data.WeightedRandomSampler(
            torch.tensor(counts[labels].astype(float) ** -sampling_alpha), len(labels), replacement=True
        )
        train_loader = DataLoader(train_loader.dataset, batch_size=batch_size, sampler=sampler)
    val_loader = make_loader(data, 1, batch_size=256, shuffle=False)

    model = NidaanMultimodalNet(
        embed_dim=embed_dim,
        tabular_dim=tabular_dim,
        num_tier1=num_t1,
        num_tier2=num_t2,
        num_canonical=num_can,
        stage=stage,
        dropout=dropout,
    ).to(device)

    if init_state_dict is not None:
        missing, unexpected = model.load_state_dict(init_state_dict, strict=False)
        if not quiet:
            print(f"  [warm-start seed={seed}] loaded anchor (missing={len(missing)}, unexpected={len(unexpected)})")

    train_mask = data["split"] == 0
    t1_train = data["tier1_y"][train_mask].astype(np.int64)
    can_train = data["canonical_y"][train_mask].astype(np.int64)

    t1_w = compute_inverse_freq_weights(t1_train, num_t1, power=weight_power).to(device)
    can_w = compute_inverse_freq_weights(can_train, num_can, power=weight_power).to(device)
    t1_lp = compute_log_priors(t1_train, num_t1).to(device)
    can_lp = compute_log_priors(can_train, num_can).to(device)

    criterion = BoostedHierarchicalLoss(
        gamma=focal_gamma,
        label_smoothing=label_smoothing,
        tier1_weights=t1_w,
        canonical_weights=can_w,
        tier1_log_priors=t1_lp,
        canonical_log_priors=can_lp,
        logit_adj_tau=logit_adj_tau,
    )

    optimizer, scheduler = build_optimizer_and_scheduler(
        model=model,
        base_lr=lr,
        weight_decay=weight_decay,
        fusion_wd=fusion_wd,
        visual_lr_mult=visual_lr_mult,
        epochs=epochs,
        steps_per_epoch=len(train_loader),
        warmup_epochs=warmup_epochs,
        is_stage4_warmstart=(init_state_dict is not None and stage == "stage4_multimodal_fusion"),
    )

    ema = ModelEMA(model, decay=ema_decay)
    eval_model = NidaanMultimodalNet(
        embed_dim=embed_dim,
        tabular_dim=tabular_dim,
        num_tier1=num_t1,
        num_tier2=num_t2,
        num_canonical=num_can,
        stage=stage,
        dropout=dropout,
    ).to(device)

    best_score = -1.0
    best_state: dict[str, torch.Tensor] | None = None
    best_val_metrics: dict[str, Any] = {}
    best_epoch = 0
    last_train_loss = 0.0

    for epoch in range(1, epochs + 1):
        model.train()
        loss_sum = 0.0
        n_batches = 0
        for b_emb, b_mask, b_tab, b_ht, b_t1, b_t2, b_can in train_loader:
            b_emb = b_emb.to(device)
            b_mask = b_mask.to(device)
            b_tab = b_tab.to(device)
            b_ht = b_ht.to(device)
            b_t1 = b_t1.to(device)
            b_t2 = b_t2.to(device)
            b_can = b_can.to(device)

            # Random multi-view drop to prevent overfitting to 3-view co-adaptation
            if model.use_mil and mil_drop_prob > 0.0 and torch.rand(1).item() < mil_drop_prob:
                multi = b_mask.sum(dim=1) > 1
                if multi.any():
                    drop_mask = b_mask.clone()
                    drop_mask[multi, 1:] = False
                    b_mask = drop_mask

            if model.use_fusion and tabular_drop_prob > 0.0:
                b_ht = b_ht & (~(torch.rand(b_ht.shape, device=device) < tabular_drop_prob))

            b_emb = augment_embeddings(
                b_emb, b_mask, gaussian_sigma=gaussian_sigma, feature_dropout=feature_dropout
            )

            use_mix = mixup_prob > 0.0 and torch.rand(1).item() < mixup_prob
            optimizer.zero_grad()
            if use_mix:
                m_emb, m_mask, m_tab, m_ht, t1_a, t2_a, can_a, t1_b, t2_b, can_b, lam = apply_view_safe_mixup(
                    b_emb, b_mask, b_tab, b_ht, b_t1, b_t2, b_can, alpha=mixup_alpha
                )
                out = model(m_emb, m_mask, m_tab, has_tabular=m_ht)
                loss = lam * criterion(out, t1_a, t2_a, can_a) + (1.0 - lam) * criterion(out, t1_b, t2_b, can_b)
            else:
                out = model(b_emb, b_mask, b_tab, has_tabular=b_ht)
                loss = criterion(out, b_t1, b_t2, b_can)

            if w_supcon > 0:
                # Mixed representations have soft labels; use a separate unmixed pass.
                reps = model(b_emb, b_mask, b_tab, has_tabular=b_ht)['rep'] if use_mix else out['rep']
                z = F.normalize(reps, dim=-1)
                logits = z @ z.T / 0.1
                diagonal = torch.eye(len(z), dtype=torch.bool, device=device)
                positives = (b_can[:, None] == b_can[None, :]) & ~diagonal
                valid = positives.any(1)
                log_probs = logits - torch.logsumexp(logits.masked_fill(diagonal, -1e9), dim=1, keepdim=True)
                if valid.any():
                    loss = loss - w_supcon * ((log_probs * positives).sum(1)[valid] / positives.sum(1)[valid]).mean()
            loss.backward()
            if grad_clip > 0.0:
                torch.nn.utils.clip_grad_norm_(model.parameters(), grad_clip)
            optimizer.step()
            scheduler.step()
            ema.update(model)

            loss_sum += float(loss.item())
            n_batches += 1

        last_train_loss = loss_sum / max(1, n_batches)

        # Evaluate EMA weights on validation split == 1
        eval_model.load_state_dict(ema.shadow)
        val_m = evaluate_split(eval_model, val_loader, device, num_t1, num_can)
        sc = selection_score(val_m)
        if sc > best_score:
            best_score = sc
            best_state = ema.cpu_state_dict()
            best_epoch = epoch
            best_val_metrics = {
                "val_tier1_acc": val_m["tier1_acc"],
                "val_tier1_macro_f1": val_m["tier1_macro_f1"],
                "val_top1": val_m["canonical_top1_acc"],
                "val_top3": val_m["canonical_top3_acc"],
                "val_can_f1": val_m["canonical_macro_f1"],
                "val_ece": val_m["canonical_ece"],
                "val_score": round(sc, 5),
                "best_epoch": best_epoch,
                "final_train_loss": round(last_train_loss, 4),
            }

    assert best_state is not None
    if not quiet:
        print(
            f"    [{stage} seed={seed}] best_ep={best_epoch:2d} train_loss={last_train_loss:.4f} | "
            f"VAL T1-F1={best_val_metrics['val_tier1_macro_f1']:.4f} "
            f"Can-F1={best_val_metrics['val_can_f1']:.4f} "
            f"Top1={best_val_metrics['val_top1']:.4f} "
            f"Top3={best_val_metrics['val_top3']:.4f} "
            f"ECE={best_val_metrics['val_ece']:.4f}"
        )
    return best_state, best_val_metrics


def average_state_dicts(states: list[dict[str, torch.Tensor]]) -> dict[str, torch.Tensor]:
    avg: dict[str, torch.Tensor] = {}
    n = float(len(states))
    for k in states[0]:
        t0 = states[0][k]
        if torch.is_floating_point(t0):
            acc = sum(s[k].float() for s in states) / n
            avg[k] = acc.to(dtype=t0.dtype)
        else:
            avg[k] = t0.clone()
    return avg


def build_greedy_model_soup(
    seed_states: list[tuple[int, dict[str, torch.Tensor], dict[str, Any]]],
    data: dict[str, np.ndarray],
    manifest: dict[str, Any],
    device: torch.device,
    dropout: float,
) -> tuple[dict[str, torch.Tensor], list[int], dict[str, Any]]:
    """
    Greedy Model Soup strictly on split == 1 (val).
    Starts with the highest-val-scoring seed and adds other seeds iff
    uniform weight averaging improves val selection_score.
    """
    embed_dim = int(data["embeddings"].shape[-1])
    tabular_dim = int(data["tabular"].shape[-1])
    num_t1 = len(manifest["tier1_classes"])
    num_t2 = len(manifest["tier2_classes"])
    num_can = len(manifest["canonical_classes"])
    val_loader = make_loader(data, 1, batch_size=256, shuffle=False)

    ranked = sorted(seed_states, key=lambda x: x[2]["val_score"], reverse=True)
    eval_model = NidaanMultimodalNet(
        embed_dim=embed_dim,
        tabular_dim=tabular_dim,
        num_tier1=num_t1,
        num_tier2=num_t2,
        num_canonical=num_can,
        stage="stage4_multimodal_fusion",
        dropout=dropout,
    ).to(device)

    soup_seeds = [ranked[0][0]]
    soup_states = [ranked[0][1]]
    best_state = copy.deepcopy(ranked[0][1])

    eval_model.load_state_dict(best_state)
    best_val = evaluate_split(eval_model, val_loader, device, num_t1, num_can)
    best_score = selection_score(best_val)
    print(
        f"  [Greedy Soup] init seed={soup_seeds[0]} | val_score={best_score:.5f} "
        f"(Can-F1={best_val['canonical_macro_f1']:.4f}, T1-F1={best_val['tier1_macro_f1']:.4f})"
    )

    for seed, st, _ in ranked[1:]:
        cand_state = average_state_dicts(soup_states + [st])
        eval_model.load_state_dict(cand_state)
        cand_val = evaluate_split(eval_model, val_loader, device, num_t1, num_can)
        cand_score = selection_score(cand_val)
        if cand_score > best_score + 1e-6:
            soup_seeds.append(seed)
            soup_states.append(st)
            best_state = cand_state
            best_score = cand_score
            best_val = cand_val
            print(
                f"  [Greedy Soup] +ACCEPT seed={seed} -> val_score={cand_score:.5f} "
                f"(Can-F1={cand_val['canonical_macro_f1']:.4f}, T1-F1={cand_val['tier1_macro_f1']:.4f})"
            )
        else:
            print(f"  [Greedy Soup] -reject seed={seed} (val_score={cand_score:.5f} <= {best_score:.5f})")

    return best_state, soup_seeds, best_val


def evaluate_existing_checkpoint(
    ckpt_path: Path,
    data: dict[str, np.ndarray],
    device: torch.device,
) -> tuple[dict[str, Any], dict[str, Any]]:
    ckpt = torch.load(ckpt_path, map_location="cpu", weights_only=False)
    num_t1 = len(ckpt["tier1_classes"])
    num_t2 = len(ckpt["tier2_classes"])
    num_can = len(ckpt["canonical_classes"])
    model = NidaanMultimodalNet(
        embed_dim=int(ckpt["embed_dim"]),
        tabular_dim=int(ckpt["tabular_dim"]),
        num_tier1=num_t1,
        num_tier2=num_t2,
        num_canonical=num_can,
        stage=ckpt.get("stage", "stage4_multimodal_fusion"),
    ).to(device)
    model.load_state_dict(ckpt["model_state_dict"])
    ood = MahalanobisOODDetector.from_state_dict(ckpt["ood_detector"])

    val_loader = make_loader(data, 1, batch_size=256, shuffle=False)
    test_loader = make_loader(data, 2, batch_size=256, shuffle=False)
    val_m = evaluate_split(model, val_loader, device, num_t1, num_can)
    test_m = evaluate_split(model, test_loader, device, num_t1, num_can)
    _, test_flags = ood.score(test_m["reps"])
    _, val_flags = ood.score(val_m["reps"])
    val_m["ood_flag_rate"] = round(float(np.mean(val_flags)), 4)
    test_m["ood_flag_rate"] = round(float(np.mean(test_flags)), 4)
    test_m["calibrated_temperature"] = round(float(model.temperature.item()), 4)
    test_m["ood_threshold_95"] = round(float(ood.threshold), 3)
    return val_m, test_m


def print_comparison_and_audit(
    baseline_test: dict[str, Any],
    boosted_test: dict[str, Any],
    manifest: dict[str, Any],
    train_counts: np.ndarray,
    stage3_report_row: dict[str, Any] | None = None,
) -> None:
    print("\n" + "=" * 98)
    print("HELD-OUT TEST SPLIT (split == 2) — SIDE-BY-SIDE COMPARISON")
    print("=" * 98)
    print(f"{'Model':<38} {'T1-Acc':>7} {'T1-F1':>7} {'Top1':>7} {'Top3':>7} {'Can-F1':>7} {'ECE':>7} {'OOD':>7}")
    print("-" * 98)
    if stage3_report_row is not None:
        print(
            f"{'Stage-3 Anchor (ablation_report)':<38} "
            f"{stage3_report_row['tier1_acc']*100:>6.2f}% "
            f"{stage3_report_row['tier1_macro_f1']*100:>6.2f}% "
            f"{stage3_report_row['canonical_top1_acc']*100:>6.2f}% "
            f"{stage3_report_row['canonical_top3_acc']*100:>6.2f}% "
            f"{stage3_report_row['canonical_macro_f1']*100:>6.2f}% "
            f"{stage3_report_row['canonical_ece']:>7.4f} "
            f"{stage3_report_row['test_ood_flag_rate']:>7.4f}"
        )
    print(
        f"{'Baseline Stage-4 (prod ckpt)':<38} "
        f"{baseline_test['tier1_acc']*100:>6.2f}% "
        f"{baseline_test['tier1_macro_f1']*100:>6.2f}% "
        f"{baseline_test['canonical_top1_acc']*100:>6.2f}% "
        f"{baseline_test['canonical_top3_acc']*100:>6.2f}% "
        f"{baseline_test['canonical_macro_f1']*100:>6.2f}% "
        f"{baseline_test['canonical_ece']:>7.4f} "
        f"{baseline_test['ood_flag_rate']:>7.4f}"
    )
    print(
        f"{'Boosted Stage-4 (Greedy Soup)':<38} "
        f"{boosted_test['tier1_acc']*100:>6.2f}% "
        f"{boosted_test['tier1_macro_f1']*100:>6.2f}% "
        f"{boosted_test['canonical_top1_acc']*100:>6.2f}% "
        f"{boosted_test['canonical_top3_acc']*100:>6.2f}% "
        f"{boosted_test['canonical_macro_f1']*100:>6.2f}% "
        f"{boosted_test['canonical_ece']:>7.4f} "
        f"{boosted_test['ood_flag_rate']:>7.4f}"
    )

    d_t1f1 = (boosted_test["tier1_macro_f1"] - baseline_test["tier1_macro_f1"]) * 100
    d_cf1 = (boosted_test["canonical_macro_f1"] - baseline_test["canonical_macro_f1"]) * 100
    d_top1 = (boosted_test["canonical_top1_acc"] - baseline_test["canonical_top1_acc"]) * 100
    d_top3 = (boosted_test["canonical_top3_acc"] - baseline_test["canonical_top3_acc"]) * 100
    d_ece = boosted_test["canonical_ece"] - baseline_test["canonical_ece"]
    print("-" * 98)
    print(
        f"{'Delta vs Baseline Stage-4':<38} "
        f"{(boosted_test['tier1_acc']-baseline_test['tier1_acc'])*100:>+6.2f}% "
        f"{d_t1f1:>+6.2f}% {d_top1:>+6.2f}% {d_top3:>+6.2f}% {d_cf1:>+6.2f}% {d_ece:>+7.4f}"
    )

    # Per-class test F1 audit sorted worst to best
    base_pc = {
        r["class_id"]: r
        for r in compute_per_class_metrics(
            baseline_test["can_y"], baseline_test["can_pred"], manifest["canonical_classes"], train_counts
        )
    }
    boost_pc = compute_per_class_metrics(
        boosted_test["can_y"], boosted_test["can_pred"], manifest["canonical_classes"], train_counts
    )
    boost_pc_sorted = sorted(boost_pc, key=lambda r: (r["f1"], r["test_support"]))

    print("\nPER-CLASS HELD-OUT TEST F1 AUDIT (sorted worst -> best)")
    print("-" * 98)
    print(f"{'ID':>2} {'Canonical Class':<32} {'Train':>5} {'Test':>4} {'Prec':>6} {'Rec':>6} {'BaseF1':>7} {'NewF1':>7} {'Delta':>7}")
    print("-" * 98)
    for r in boost_pc_sorted:
        bf1 = base_pc[r["class_id"]]["f1"]
        df1 = r["f1"] - bf1
        print(
            f"{r['class_id']:>2} {r['class_name']:<32} {r['train_support']:>5d} {r['test_support']:>4d} "
            f"{r['precision']:>6.3f} {r['recall']:>6.3f} {bf1:>7.4f} {r['f1']:>7.4f} {df1:>+7.4f}"
        )


def main() -> None:
    parser = argparse.ArgumentParser(description="Nidaan-Rx v2.0 Boosted Stage-4 Trainer")
    parser.add_argument("--emb-dir", type=Path, default=Path("data/processed/v2_embeddings"))
    parser.add_argument("--backbone", default="panderm_base", choices=["panderm_base", "dinov2_small"])
    parser.add_argument("--out-dir", type=Path, default=Path("backend/artifacts"))
    parser.add_argument("--stage3-epochs", type=int, default=35)
    parser.add_argument("--stage4-epochs", type=int, default=30)
    parser.add_argument("--warmup-epochs", type=int, default=4)
    parser.add_argument("--batch-size", type=int, default=64)
    parser.add_argument("--stage3-lr", type=float, default=1e-3)
    parser.add_argument("--stage4-lr", type=float, default=6e-4)
    parser.add_argument("--visual-lr-mult", type=float, default=0.25)
    parser.add_argument("--weight-decay", type=float, default=1e-3)
    parser.add_argument("--fusion-wd", type=float, default=1e-2)
    parser.add_argument("--dropout", type=float, default=0.35)
    parser.add_argument("--gaussian-sigma", type=float, default=0.008)
    parser.add_argument("--feature-dropout", type=float, default=0.08)
    parser.add_argument("--mixup-prob", type=float, default=0.30)
    parser.add_argument("--mixup-alpha", type=float, default=0.20)
    parser.add_argument("--mil-drop-prob", type=float, default=0.30)
    parser.add_argument("--tabular-drop-prob", type=float, default=0.25)
    parser.add_argument("--ema-decay", type=float, default=0.99)
    parser.add_argument("--grad-clip", type=float, default=1.0)
    parser.add_argument("--weight-power", type=float, default=0.40)
    parser.add_argument("--focal-gamma", type=float, default=1.5)
    parser.add_argument("--label-smoothing", type=float, default=0.03)
    parser.add_argument("--logit-adj-tau", type=float, default=0.0)
    parser.add_argument("--seeds", nargs="+", type=int, default=[42, 101, 202, 303, 404])
    parser.add_argument("--device", default="cpu", choices=["auto", "cpu", "mps", "cuda"])
    parser.add_argument("--save-boosted", action="store_true", help="Save nidaan_v2_<backbone>_stage4_boosted.pt")
    parser.add_argument("--promote", action="store_true", help="Promote boosted checkpoint to production path if strictly better")
    parser.add_argument("--comet", action="store_true", help="Log winning experiment & model to Comet ML")
    parser.add_argument("--comet-project", default=None)
    parser.add_argument("--comet-workspace", default=None)
    args = parser.parse_args()
    _load_dotenv_if_present()

    manifest_path = args.emb_dir / "dataset_manifest.json"
    npz_path = args.emb_dir / f"embeddings_{args.backbone}.npz"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    with np.load(npz_path, allow_pickle=False) as raw:
        data = {k: raw[k] for k in raw.files}

    device = resolve_device(None if args.device == "auto" else args.device)
    print(f"[INFO] Boosted Stage-4 Trainer | backbone={args.backbone} | device={device} | seeds={args.seeds}")
    t0 = time.time()

    # 1. Train regularized Stage-3 visual anchor
    print("\n[Step 1/4] Training regularized Stage-3 visual anchor...")
    s3_state, s3_val = train_regularized_model(
        "stage3_adapter_hierarchical_focal",
        data,
        manifest,
        device,
        epochs=args.stage3_epochs,
        warmup_epochs=args.warmup_epochs,
        batch_size=args.batch_size,
        lr=args.stage3_lr,
        weight_decay=args.weight_decay,
        fusion_wd=args.fusion_wd,
        visual_lr_mult=1.0,
        dropout=args.dropout,
        gaussian_sigma=args.gaussian_sigma,
        feature_dropout=args.feature_dropout,
        mixup_prob=args.mixup_prob,
        mixup_alpha=args.mixup_alpha,
        mil_drop_prob=args.mil_drop_prob,
        tabular_drop_prob=0.0,
        ema_decay=args.ema_decay,
        grad_clip=args.grad_clip,
        weight_power=args.weight_power,
        focal_gamma=args.focal_gamma,
        label_smoothing=args.label_smoothing,
        logit_adj_tau=args.logit_adj_tau,
        seed=args.seeds[0],
    )

    # 2. Train 5 Stage-4 seeds warm-started from Stage-3 anchor
    print("\n[Step 2/4] Warm-starting 5 Stage-4 seeds from Stage-3 anchor...")
    seed_results: list[tuple[int, dict[str, torch.Tensor], dict[str, Any]]] = []
    for s in args.seeds:
        st, val_m = train_regularized_model(
            "stage4_multimodal_fusion",
            data,
            manifest,
            device,
            epochs=args.stage4_epochs,
            warmup_epochs=args.warmup_epochs,
            batch_size=args.batch_size,
            lr=args.stage4_lr,
            weight_decay=args.weight_decay,
            fusion_wd=args.fusion_wd,
            visual_lr_mult=args.visual_lr_mult,
            dropout=args.dropout,
            gaussian_sigma=args.gaussian_sigma,
            feature_dropout=args.feature_dropout,
            mixup_prob=args.mixup_prob,
            mixup_alpha=args.mixup_alpha,
            mil_drop_prob=args.mil_drop_prob,
            tabular_drop_prob=args.tabular_drop_prob,
            ema_decay=args.ema_decay,
            grad_clip=args.grad_clip,
            weight_power=args.weight_power,
            focal_gamma=args.focal_gamma,
            label_smoothing=args.label_smoothing,
            logit_adj_tau=args.logit_adj_tau,
            seed=s,
            init_state_dict=s3_state,
        )
        seed_results.append((s, st, val_m))

    # 3. Greedy Model Soup strictly on validation (split == 1)
    print("\n[Step 3/4] Building Greedy Model Soup on validation (split == 1)...")
    soup_state, soup_seeds, soup_val_raw = build_greedy_model_soup(
        seed_results, data, manifest, device, dropout=args.dropout
    )

    embed_dim = int(data["embeddings"].shape[-1])
    tabular_dim = int(data["tabular"].shape[-1])
    num_t1 = len(manifest["tier1_classes"])
    num_t2 = len(manifest["tier2_classes"])
    num_can = len(manifest["canonical_classes"])

    model = NidaanMultimodalNet(
        embed_dim=embed_dim,
        tabular_dim=tabular_dim,
        num_tier1=num_t1,
        num_tier2=num_t2,
        num_canonical=num_can,
        stage="stage4_multimodal_fusion",
        dropout=args.dropout,
    ).to(device)
    model.load_state_dict(soup_state)

    # 4. Calibrate temperature on val & fit Mahalanobis OOD at 95th percentile
    print("\n[Step 4/4] Calibrating temperature (L-BFGS on val) & fitting Mahalanobis OOD (95th pct)...")
    train_eval_loader = make_loader(data, 0, batch_size=256, shuffle=False)
    val_loader = make_loader(data, 1, batch_size=256, shuffle=False)
    test_loader = make_loader(data, 2, batch_size=256, shuffle=False)

    val_raw = evaluate_split(model, val_loader, device, num_t1, num_can)
    opt_temp = fit_temperature(val_raw["can_logits"], torch.from_numpy(val_raw["can_y"]))
    model.temperature.fill_(opt_temp)

    train_eval = evaluate_split(model, train_eval_loader, device, num_t1, num_can)
    val_cal = evaluate_split(model, val_loader, device, num_t1, num_can)
    ood_detector = MahalanobisOODDetector.fit(
        train_eval["reps"], train_eval["can_y"], val_cal["reps"], percentile=95.0
    )

    test_metrics = evaluate_split(model, test_loader, device, num_t1, num_can)
    _, test_ood_flags = ood_detector.score(test_metrics["reps"])
    _, val_ood_flags = ood_detector.score(val_cal["reps"])

    total_sec = round(time.time() - t0, 2)
    summary = {
        "stage": "stage4_multimodal_fusion",
        "recipe": "boosted_warmstart_ema_soup",
        "soup_seeds": soup_seeds,
        "trainable_params": sum(p.numel() for p in model.parameters() if p.requires_grad),
        "train_sec": total_sec,
        "calibrated_temperature": round(opt_temp, 4),
        "ood_threshold_95": round(ood_detector.threshold, 3),
        "val_ood_flag_rate": round(float(np.mean(val_ood_flags)), 4),
        "test_ood_flag_rate": round(float(np.mean(test_ood_flags)), 4),
        "ood_flag_rate": round(float(np.mean(test_ood_flags)), 4),
        "tier1_acc": test_metrics["tier1_acc"],
        "tier1_macro_f1": test_metrics["tier1_macro_f1"],
        "canonical_top1_acc": test_metrics["canonical_top1_acc"],
        "canonical_top3_acc": test_metrics["canonical_top3_acc"],
        "canonical_macro_f1": test_metrics["canonical_macro_f1"],
        "canonical_ece": test_metrics["canonical_ece"],
        "val_summary": {
            "tier1_acc": val_cal["tier1_acc"],
            "tier1_macro_f1": val_cal["tier1_macro_f1"],
            "canonical_top1_acc": val_cal["canonical_top1_acc"],
            "canonical_top3_acc": val_cal["canonical_top3_acc"],
            "canonical_macro_f1": val_cal["canonical_macro_f1"],
            "canonical_ece": val_cal["canonical_ece"],
            "val_score": round(selection_score(val_cal), 5),
        },
    }

    print(
        f"\n[VAL CALIBRATED] T1-Acc={val_cal['tier1_acc']:.4f} T1-F1={val_cal['tier1_macro_f1']:.4f} "
        f"Top1={val_cal['canonical_top1_acc']:.4f} Top3={val_cal['canonical_top3_acc']:.4f} "
        f"Can-F1={val_cal['canonical_macro_f1']:.4f} ECE={val_cal['canonical_ece']:.4f} "
        f"Temp={opt_temp:.4f} OOD_val={summary['val_ood_flag_rate']:.4f}"
    )

    prod_path = args.out_dir / f"nidaan_v2_{args.backbone}_stage4.pt"
    baseline_val, baseline_test = evaluate_existing_checkpoint(prod_path, data, device)

    ablation_path = args.out_dir / f"ablation_report_{args.backbone}.json"
    stage3_row = None
    if ablation_path.exists():
        ab = json.loads(ablation_path.read_text(encoding="utf-8"))
        stage3_row = next((s for s in ab.get("stages", []) if s["stage"] == "stage3_adapter_hierarchical_focal"), None)

    train_counts = np.bincount(data["canonical_y"][data["split"] == 0].astype(np.int64), minlength=num_can)
    print_comparison_and_audit(baseline_test, {**test_metrics, "ood_flag_rate": summary["test_ood_flag_rate"]}, manifest, train_counts, stage3_report_row=stage3_row)

    strictly_beats = (
        summary["canonical_macro_f1"] > baseline_test["canonical_macro_f1"]
        and summary["tier1_macro_f1"] > baseline_test["tier1_macro_f1"]
        and summary["canonical_top1_acc"] >= baseline_test["canonical_top1_acc"]
        and summary["canonical_top3_acc"] >= baseline_test["canonical_top3_acc"]
        and summary["canonical_ece"] <= 0.05
    )
    print(f"\n[CHECK] Strictly beats production Stage-4 on test with ECE <= 0.05: {strictly_beats}")

    model_cpu = model.cpu()
    payload = {
        "backbone": args.backbone,
        "stage": "stage4_multimodal_fusion",
        "embed_dim": embed_dim,
        "tabular_dim": tabular_dim,
        "tier1_classes": manifest["tier1_classes"],
        "tier2_classes": manifest["tier2_classes"],
        "canonical_classes": manifest["canonical_classes"],
        "model_state_dict": model_cpu.state_dict(),
        "ood_detector": ood_detector.state_dict(),
        "test_metrics": {
            "stage": "stage4_multimodal_fusion",
            "trainable_params": summary["trainable_params"],
            "train_sec": summary["train_sec"],
            "calibrated_temperature": summary["calibrated_temperature"],
            "ood_threshold_95": summary["ood_threshold_95"],
            "test_ood_flag_rate": summary["test_ood_flag_rate"],
            "tier1_acc": summary["tier1_acc"],
            "tier1_macro_f1": summary["tier1_macro_f1"],
            "canonical_top1_acc": summary["canonical_top1_acc"],
            "canonical_top3_acc": summary["canonical_top3_acc"],
            "canonical_macro_f1": summary["canonical_macro_f1"],
            "canonical_ece": summary["canonical_ece"],
            "soup_seeds": soup_seeds,
            "recipe": "boosted_warmstart_ema_soup",
        },
        "hyperparameters": {
            "stage3_epochs": args.stage3_epochs,
            "stage4_epochs": args.stage4_epochs,
            "warmup_epochs": args.warmup_epochs,
            "batch_size": args.batch_size,
            "stage3_lr": args.stage3_lr,
            "stage4_lr": args.stage4_lr,
            "visual_lr_mult": args.visual_lr_mult,
            "weight_decay": args.weight_decay,
            "fusion_wd": args.fusion_wd,
            "dropout": args.dropout,
            "gaussian_sigma": args.gaussian_sigma,
            "feature_dropout": args.feature_dropout,
            "mixup_prob": args.mixup_prob,
            "mixup_alpha": args.mixup_alpha,
            "mil_drop_prob": args.mil_drop_prob,
            "tabular_drop_prob": args.tabular_drop_prob,
            "ema_decay": args.ema_decay,
            "grad_clip": args.grad_clip,
            "weight_power": args.weight_power,
            "focal_gamma": args.focal_gamma,
            "label_smoothing": args.label_smoothing,
            "logit_adj_tau": args.logit_adj_tau,
            "seeds": args.seeds,
            "soup_seeds": soup_seeds,
        },
    }

    boosted_path = args.out_dir / f"nidaan_v2_{args.backbone}_stage4_boosted.pt"
    if args.save_boosted or (args.promote and strictly_beats):
        torch.save(payload, boosted_path)
        print(f"Saved boosted checkpoint -> {boosted_path}")

    if args.promote:
        if not strictly_beats:
            print("[WARN] --promote requested, but boosted checkpoint did NOT strictly beat baseline on all criteria; skipping overwrite of production checkpoint.")
        else:
            torch.save(payload, prod_path)
            print(f"Promoted boosted checkpoint -> {prod_path}")
            if ablation_path.exists():
                ab = json.loads(ablation_path.read_text(encoding="utf-8"))
                stages = ab.get("stages", [])
                for i, r in enumerate(stages):
                    if r.get("stage") == "stage4_multimodal_fusion":
                        stages[i] = payload["test_metrics"]
                        break
                ablation_path.write_text(json.dumps(ab, indent=2), encoding="utf-8")
                print(f"Updated Stage-4 row in {ablation_path}")

    if args.comet:
        if comet_start is None:
            raise RuntimeError("comet_ml is not installed.")
        api_key = os.getenv("COMET_API_KEY")
        if not api_key:
            raise RuntimeError("COMET_API_KEY missing in environment/.env")
        experiment = comet_start(
            api_key=api_key,
            project_name=args.comet_project or os.getenv("COMET_PROJECT_NAME", "nidaan-rx"),
            workspace=args.comet_workspace or os.getenv("COMET_WORKSPACE", "harshil-chauhan"),
        )
        try:
            experiment.set_name(f"{args.backbone}-stage4-boosted-soup")
            experiment.add_tags([args.backbone, "stage4_multimodal_fusion", "boosted", "model-soup", "nidaan-v2"])
            experiment.log_parameters(payload["hyperparameters"])
            with experiment.validate():
                experiment.log_metrics({
                    **summary["val_summary"],
                    "ood_flag_rate": summary["val_ood_flag_rate"],
                    "stage3_anchor_val_can_f1": s3_val["val_can_f1"],
                    "stage3_anchor_val_t1_f1": s3_val["val_tier1_macro_f1"],
                })
            with experiment.test():
                experiment.log_metrics({
                    k: v for k, v in payload["test_metrics"].items() if isinstance(v, (int, float))
                })
                boost_pc = compute_per_class_metrics(
                    test_metrics["can_y"], test_metrics["can_pred"], manifest["canonical_classes"], train_counts
                )
                for r in boost_pc:
                    experiment.log_metric(f"test_f1_{r['class_name']}", r["f1"])
            if comet_log_model is not None:
                comet_log_model(
                    experiment,
                    model=model_cpu,
                    model_name=f"nidaan-v2-{args.backbone}-stage4-boosted",
                    metadata={
                        "backbone": args.backbone,
                        "soup_seeds": soup_seeds,
                        "calibrated_temperature": summary["calibrated_temperature"],
                        "ood_threshold_95": summary["ood_threshold_95"],
                    },
                )
            if boosted_path.exists():
                experiment.log_asset(str(boosted_path), file_name=boosted_path.name)
            print(f"[COMET] Run URL: {experiment.url}")
        finally:
            experiment.end()


if __name__ == "__main__":
    main()

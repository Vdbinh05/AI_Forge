"""Unit tests for Mini-Project 5: Reproducible PyTorch Training Loop."""

from __future__ import annotations

import importlib.util
import os
from pathlib import Path
import sys
import tempfile
import unittest

PROJECT_ROOT = Path(__file__).resolve().parents[1]
TARGET_ENV = os.environ.get("AIFORGE_TARGET", "").strip().lower()
RESOLVED_SYS_PATH = {str(Path(p).resolve()) for p in sys.path if p}
REF_DIR = str((PROJECT_ROOT / "reference").resolve())
STARTER_DIR = str((PROJECT_ROOT / "starter").resolve())

WORKSPACE_ENV = os.environ.get("AIFORGE_WORKSPACE_DIR", "").strip()
if WORKSPACE_ENV:
    sys.path.insert(0, str(Path(WORKSPACE_ENV).resolve()))
elif TARGET_ENV == "reference":
    sys.path.insert(0, REF_DIR)
elif TARGET_ENV == "starter":
    sys.path.insert(0, STARTER_DIR)
elif REF_DIR not in RESOLVED_SYS_PATH and STARTER_DIR not in RESOLVED_SYS_PATH:
    sys.path.insert(0, STARTER_DIR)

from config_and_stopping import (  # noqa: E402
    EarlyStoppingTracker,
    TrainConfig,
    resolve_runtime_flags,
)

HAS_TORCH = importlib.util.find_spec("torch") is not None
if HAS_TORCH:
    import torch
    import torch.nn as nn
    from training_loop import (  # noqa: E402
        TabularMLP,
        evaluate_epoch,
        load_checkpoint_for_inference,
        make_synthetic_loader,
        sanity_overfit_one_batch,
        save_checkpoint,
        seed_everything,
        train_one_epoch,
    )


class TestMini05ConfigAndStopping(unittest.TestCase):
    def test_config_validation_and_runtime_flags(self) -> None:
        TrainConfig().validate()
        with self.assertRaises(ValueError):
            TrainConfig(lr=0.0).validate()
        with self.assertRaises(ValueError):
            TrainConfig(num_workers=8).validate()

        cpu_flags = resolve_runtime_flags(prefer_amp=True, cuda_available=False)
        self.assertEqual(cpu_flags["device"], "cpu")
        self.assertFalse(cpu_flags["amp_enabled"])

        gpu_flags = resolve_runtime_flags(prefer_amp=True, cuda_available=True)
        self.assertEqual(gpu_flags["device"], "cuda")
        self.assertTrue(gpu_flags["amp_enabled"])

    def test_early_stopping_patience(self) -> None:
        es = EarlyStoppingTracker(patience=2, min_delta=1e-3)
        self.assertEqual(es.step(0.80), (True, False))
        self.assertEqual(es.step(0.82), (False, False))
        self.assertEqual(es.step(0.81), (False, True))
        self.assertEqual(es.best_loss, 0.80)


@unittest.skipUnless(HAS_TORCH, "PyTorch chưa được cài đặt trong môi trường .venv tối giản")
class TestMini05PyTorchLoop(unittest.TestCase):
    def test_sanity_overfit_one_batch(self) -> None:
        seed_everything(42)
        model = TabularMLP(in_features=4, hidden_dim=32, num_classes=2)
        xb = torch.randn(8, 4)
        yb = torch.tensor([0, 1, 0, 1, 1, 0, 1, 0], dtype=torch.long)
        loss0, loss_end = sanity_overfit_one_batch(model, xb, yb, steps=60, lr=0.05)
        self.assertLess(loss_end, 0.05)
        self.assertLess(loss_end, loss0 * 0.2)

    def test_train_eval_determinism_and_checkpoint_parity(self) -> None:
        cfg = TrainConfig(seed=42, epochs=4, batch_size=16, lr=0.03)
        cfg.validate()

        def run_once() -> tuple[TabularMLP, float, float]:
            seed_everything(cfg.seed)
            tr_loader, va_loader = make_synthetic_loader(seed=cfg.seed, batch_size=cfg.batch_size)
            model = TabularMLP(in_features=6, hidden_dim=32, num_classes=2)
            opt = torch.optim.AdamW(model.parameters(), lr=cfg.lr)
            crit = nn.CrossEntropyLoss()
            val_loss = 999.0
            val_acc = 0.0
            for _ in range(cfg.epochs):
                train_one_epoch(model, tr_loader, opt, crit, device="cpu", max_grad_norm=cfg.max_grad_norm, amp_enabled=False)
                val_loss, val_acc = evaluate_epoch(model, va_loader, crit, device="cpu")
            return model, val_loss, val_acc

        m1, vl1, va1 = run_once()
        m2, vl2, va2 = run_once()
        self.assertAlmostEqual(vl1, vl2, places=6)
        self.assertGreater(va1, 0.70)
        self.assertFalse(m1.training)  # evaluate_epoch must leave model in eval() mode

        probe = torch.randn(5, 6)
        with torch.no_grad():
            out_before = m1(probe)

        with tempfile.TemporaryDirectory() as tmp:
            ckpt_path = Path(tmp) / "best.pt"
            save_checkpoint(ckpt_path, m1, epoch=4, val_loss=vl1, config=cfg)

            reloaded = TabularMLP(in_features=6, hidden_dim=32, num_classes=2)
            meta = load_checkpoint_for_inference(ckpt_path, reloaded, device="cpu")
            self.assertEqual(meta["epoch"], 4)
            self.assertFalse(reloaded.training)
            with torch.no_grad():
                out_after = reloaded(probe)
            self.assertTrue(torch.allclose(out_before, out_after, atol=1e-6))


if __name__ == "__main__":
    unittest.main()

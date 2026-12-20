"""Model, metrics, AMP/CPU pipeline, and learner-explanation tests for Portfolio Project 1."""

from __future__ import annotations

import importlib.util
import json
from pathlib import Path
import tempfile
import unittest

HAS_TORCH = importlib.util.find_spec("torch") is not None
HAS_TORCHVISION = importlib.util.find_spec("torchvision") is not None

from src.metrics import compute_classification_metrics, compute_confusion_matrix, compute_ece  # noqa: E402

if HAS_TORCH:
    import torch
    from src.dataset import compute_train_channel_stats
    from src.model import ScratchSmallCNN, build_classifier
    from src.train import (
        TrainRunConfig,
        resolve_device_and_amp,
        run_training_pipeline,
        validate_learner_explanation,
    )


class TestMetricsPure(unittest.TestCase):
    def test_confusion_matrix_macro_f1_and_ece(self) -> None:
        y_true = [0, 0, 1, 1, 2, 2]
        y_pred = [0, 1, 1, 1, 2, 2]
        cm = compute_confusion_matrix(y_true, y_pred, num_classes=3)
        self.assertEqual(cm, [[1, 1, 0], [0, 2, 0], [0, 0, 2]])

        metrics = compute_classification_metrics(y_true, y_pred, num_classes=3)
        self.assertAlmostEqual(float(metrics["accuracy"]), 5 / 6, places=4)
        self.assertGreater(float(metrics["macro_f1"]), 0.75)

        probs = [
            [0.9, 0.05, 0.05],
            [0.4, 0.5, 0.1],
            [0.05, 0.9, 0.05],
            [0.1, 0.85, 0.05],
            [0.05, 0.05, 0.9],
            [0.05, 0.05, 0.9],
        ]
        ece = compute_ece(probs, y_true, n_bins=5)
        self.assertGreaterEqual(ece, 0.0)
        self.assertLess(ece, 0.30)


@unittest.skipUnless(HAS_TORCH, "PyTorch chưa được cài đặt trong môi trường .venv tối giản")
class TestVisionPipelineTorch(unittest.TestCase):
    def test_scratch_cnn_and_train_channel_stats(self) -> None:
        model = ScratchSmallCNN(num_classes=3)
        x = torch.randn(2, 3, 32, 32)
        out = model(x)
        self.assertEqual(tuple(out.shape), (2, 3))

        batch = torch.zeros(4, 3, 8, 8)
        batch[:, 0, :, :] = 0.5
        mean, std = compute_train_channel_stats(batch)
        self.assertAlmostEqual(mean[0], 0.5, places=4)
        self.assertGreater(std[0], 0.0)

    @unittest.skipUnless(HAS_TORCHVISION, "torchvision chưa được cài đặt")
    def test_transfer_backbone_offline_head_replacement(self) -> None:
        resnet = build_classifier("resnet18", num_classes=4, pretrained=False, freeze_backbone=True)
        out = resnet(torch.randn(2, 3, 64, 64))
        self.assertEqual(tuple(out.shape), (2, 4))
        trainable = [p for p in resnet.parameters() if p.requires_grad]
        self.assertGreater(len(trainable), 0)
        self.assertLess(len(trainable), len(list(resnet.parameters())))
        bn_layers = [m for m in resnet.modules() if isinstance(m, torch.nn.BatchNorm2d)]
        self.assertTrue(all(not m.training for m in bn_layers))

    def test_device_resolution_and_learner_explanation_guard(self) -> None:
        dev, amp = resolve_device_and_amp("cpu", prefer_amp=True)
        self.assertEqual((dev, amp), ("cpu", False))

        ok_bad, weak = validate_learner_explanation({"zero_grad_purpose": "TODO"})
        self.assertFalse(ok_bad)
        self.assertGreater(len(weak), 0)

        ok_good, missing = validate_learner_explanation(
            {
                "zero_grad_purpose": "Xóa gradient tích lũy từ batch trước để bước tối ưu không cộng dồn sai hướng.",
                "amp_unscale_order": "Phải unscale gradient về thang đo thực trước khi cắt norm để ngưỡng clipping có ý nghĩa.",
                "eval_no_grad_purpose": "Tắt dropout/batchnorm update và bỏ đồ thị tính toán để giảm VRAM và cho kết quả nhất quán.",
                "leakage_prevention": "Tách group_id trước khi chia và chỉ tính mean/std chuẩn hóa cũng như augmentation trên tập train.",
            }
        )
        self.assertTrue(ok_good)
        self.assertEqual(missing, [])

    def test_end_to_end_synthetic_smoke_training(self) -> None:
        cfg = TrainRunConfig(backbone="scratch_cnn", epochs=6, batch_size=8, device="cpu", num_workers=0, seed=42)
        summary = run_training_pipeline(cfg)
        self.assertEqual(summary["data_mode"], "SYNTHETIC_SANITY_BASELINE")
        self.assertGreater(float(summary["test_accuracy"]), 0.70)
        self.assertGreater(float(summary["latency_ms_per_image"]), 0.0)
        self.assertIn("confusion_matrix", summary)

    def test_local_image_folder_color_jitter_and_training_explanation_output(self) -> None:
        from src.dataset import SyntheticVisionDataset, load_image_folder_records

        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            classes = [("cats", (220, 30, 30)), ("dogs", (30, 220, 30)), ("cars", (30, 30, 220))]
            for cls_name, (r, g, b) in classes:
                cdir = root / "imgs" / cls_name
                cdir.mkdir(parents=True, exist_ok=True)
                for gid in range(4):
                    for k in range(2):
                        p = cdir / f"g{gid}_s{k}.ppm"
                        header = "P6\n16 16\n255\n".encode("ascii")
                        body = bytes([r, g, b]) * (16 * 16)
                        p.write_bytes(header + body)

            records, names = load_image_folder_records(root / "imgs")
            self.assertEqual(names, ["cars", "cats", "dogs"])
            self.assertEqual(len(records), 24)

            tr_ds = SyntheticVisionDataset(records[:4], "train", [0.5, 0.5, 0.5], [0.2, 0.2, 0.2], image_size=16, seed=7)
            va_ds = SyntheticVisionDataset(records[:4], "val", [0.5, 0.5, 0.5], [0.2, 0.2, 0.2], image_size=16, seed=7)
            x_tr, _ = tr_ds[1]
            x_va, _ = va_ds[1]
            self.assertFalse(torch.allclose(x_tr, x_va))

            expl_path = root / "training_explanation.json"
            summary = run_training_pipeline(
                TrainRunConfig(
                    backbone="scratch_cnn",
                    epochs=2,
                    batch_size=4,
                    image_size=16,
                    device="cpu",
                    data_dir=str(root / "imgs"),
                    explanation_output_path=str(expl_path),
                    explanation_payload={
                        "zero_grad_purpose": "Xóa gradient tích lũy ở bước tối ưu trước.",
                        "amp_unscale_order": "Unscale gradient trước khi clip_grad_norm_ để đo norm chính xác.",
                        "eval_no_grad_purpose": "Tắt BatchNorm/Dropout update và tắt đồ thị autograd để suy luận đúng.",
                        "leakage_prevention": "Chia theo group_id và tính thống kê mean/std chỉ trên tập train.",
                    },
                )
            )
            self.assertEqual(summary["data_mode"], "LOCAL_IMAGE_FOLDER")
            self.assertTrue(expl_path.exists())
            saved = json.loads(expl_path.read_text(encoding="utf-8"))
            self.assertIn("leakage_prevention", saved)


if __name__ == "__main__":
    unittest.main()

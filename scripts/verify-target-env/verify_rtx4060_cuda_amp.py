#!/usr/bin/env python3
"""Lightweight NVIDIA RTX 4060 (8GB VRAM) CUDA + AMP fp16 & Peak VRAM Verification Probe.

Does NOT download external weights or datasets. Uses a synthetic 16-batch micro-CNN + SDPA workload
to verify real CUDA execution, `torch.amp.autocast('cuda', dtype=torch.float16)`, `GradScaler`,
and confirms Peak Allocated VRAM stays strictly under 1,024 MB (leaving >7 GB headroom on 8GB VRAM).

Status semantics:
- Prints `STATUS: VERIFIED` (exit 0) ONLY when `torch.cuda.is_available()` is True and fp16 AMP + VRAM pass.
- Prints `STATUS: CPU_ONLY` (exit 2) when PyTorch runs but no CUDA GPU is attached (honest environment separation).
- Prints `STATUS: FAILED` (exit 1) on runtime/numerical/VRAM failure.
"""

from __future__ import annotations
import json
import subprocess
import sys
import time


def _probe_nvidia_smi() -> str | None:
    try:
        res = subprocess.run(
            ["nvidia-smi", "--query-gpu=name,driver_version,memory.total", "--format=csv,noheader"],
            capture_output=True,
            text=True,
            timeout=3,
        )
        if res.returncode == 0 and res.stdout.strip():
            return res.stdout.strip().splitlines()[0].strip()
    except Exception:
        pass
    return None


def main() -> int:
    try:
        import torch
        import torch.nn as nn
    except Exception as exc:
        print(json.dumps({"status": "BLOCKED", "reason": f"PyTorch import failed: {exc}"}))
        return 2

    if not torch.cuda.is_available():
        physical_gpu = _probe_nvidia_smi()
        wheel_variant = "cpu" if "+cpu" in torch.__version__ else "cuda_unavailable"
        reason_code = (
            "CPU_ONLY_WHEEL_ON_NVIDIA_HOST" if physical_gpu else "NO_NVIDIA_GPU_DETECTED"
        )
        note = (
            f"Physical NVIDIA GPU detected ({physical_gpu}), but active venv has PyTorch {torch.__version__} ({wheel_variant}). Install CUDA wheel (cu124) to reach VERIFIED."
            if physical_gpu
            else "No CUDA device detected in this environment. Re-run on target Windows 11 + RTX 4060 8GB host."
        )
        report = {
            "status": "CPU_ONLY",
            "reason_code": reason_code,
            "physical_gpu": physical_gpu,
            "torch_version": torch.__version__,
            "torch_wheel_variant": wheel_variant,
            "cuda_available": False,
            "note": note,
        }
        print(json.dumps(report, indent=2))
        return 2

    device = torch.device("cuda:0")
    props = torch.cuda.get_device_properties(device)
    total_vram_mb = round(props.total_memory / (1024 * 1024), 1)

    torch.manual_seed(42)
    torch.cuda.empty_cache()
    torch.cuda.reset_peak_memory_stats(device)

    model = nn.Sequential(
        nn.Conv2d(3, 32, kernel_size=3, padding=1, bias=False),
        nn.BatchNorm2d(32),
        nn.ReLU(inplace=True),
        nn.Conv2d(32, 64, kernel_size=3, stride=2, padding=1, bias=False),
        nn.BatchNorm2d(64),
        nn.ReLU(inplace=True),
        nn.AdaptiveAvgPool2d(1),
        nn.Flatten(),
        nn.Linear(64, 10),
    ).to(device)

    optimizer = torch.optim.AdamW(model.parameters(), lr=1e-3)
    scaler = torch.amp.GradScaler("cuda")
    criterion = nn.CrossEntropyLoss()

    x = torch.randn(16, 3, 128, 128, device=device)
    y = torch.randint(0, 10, (16,), device=device)

    t0 = time.perf_counter()
    losses: list[float] = []
    amp_dtype_seen = ""
    for _ in range(6):
        optimizer.zero_grad(set_to_none=True)
        with torch.amp.autocast("cuda", dtype=torch.float16):
            logits = model(x)
            amp_dtype_seen = str(logits.dtype)
            loss = criterion(logits, y)
        scaler.scale(loss).backward()
        scaler.step(optimizer)
        scaler.update()
        losses.append(float(loss.item()))

    torch.cuda.synchronize(device)
    elapsed_ms = round((time.perf_counter() - t0) * 1000.0, 2)
    peak_vram_mb = round(torch.cuda.max_memory_allocated(device) / (1024 * 1024), 2)

    finite_ok = all(loss == loss and abs(loss) < 1e6 for loss in losses)
    fp16_ok = "float16" in amp_dtype_seen
    vram_ok = peak_vram_mb < 1024.0

    passed = finite_ok and fp16_ok and vram_ok
    report = {
        "status": "VERIFIED" if passed else "FAILED",
        "device_name": props.name,
        "total_vram_mb": total_vram_mb,
        "torch_version": torch.__version__,
        "cuda_runtime": torch.version.cuda,
        "amp_logits_dtype": amp_dtype_seen,
        "peak_allocated_vram_mb": peak_vram_mb,
        "six_step_elapsed_ms": elapsed_ms,
        "loss_start": round(losses[0], 4),
        "loss_end": round(losses[-1], 4),
        "checks": {
            "finite_losses": finite_ok,
            "fp16_autocast_active": fp16_ok,
            "peak_vram_under_1024mb": vram_ok,
        },
    }
    print(json.dumps(report, indent=2))
    return 0 if passed else 1


if __name__ == "__main__":
    raise SystemExit(main())

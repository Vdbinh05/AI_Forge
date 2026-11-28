# Windows 11 Setup & Hardware Guide (RTX 4060 8GB / 16GB RAM)

This guide covers setting up Python `.venv`, optional CUDA PyTorch wheels, and 16GB RAM discipline on Windows 11 for AI Forge V2.

## 1. PowerShell Syntax Note
In Windows PowerShell 5.1, `&&` is not supported as a command separator. Always use `;` (or `if ($LASTEXITCODE -eq 0) { ... }`):

```powershell
npm.cmd run sync:assets; npm.cmd run build
```

## 2. Local Python `.venv` (Never Pollute Global Python)

Verify Python 3.13 is available, then create an isolated `.venv` in the workspace root:

```powershell
python --version
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
```

Verify core stdlib & examples cleanly using `.venv`:

```powershell
.\.venv\Scripts\python.exe scripts\check-examples\verify.py
```

## 3. Optional Scientific & RTX 4060 CUDA Packages (inside `.venv`)

Minimal Python stdlib runs all Phase 0–2, Phase 8 RAG baseline (`project-3-rag-system`), and statistical research tools (`research-extension`) without external packages. When working on Phase 3–11 or Portfolio Projects 1–2 locally:

```powershell
# CPU scientific stack + Windows FAISS
.\.venv\Scripts\python.exe -m pip install numpy pandas scikit-learn pillow fastapi uvicorn faiss-cpu

# Optional PyTorch + TorchVision (select CUDA build matching your NVIDIA driver via pytorch.org/get-started/locally/)
# Example CUDA 12.x wheel command:
.\.venv\Scripts\python.exe -m pip install torch torchvision --index-url https://download.pytorch.org/whl/cu124
```

- Note on `faiss-gpu`: Official `pip` wheels for `faiss-gpu` do not target native Windows 11; use `faiss-cpu` on Windows or WSL2 if GPU ANN indexing is needed.
- Always set `num_workers=0` (or `1..2` inside `if __name__ == "__main__":`) in PyTorch `DataLoader` on Windows 11 to avoid spawning excessive Python processes against 16GB system RAM.
- Enable mixed precision (`torch.amp.autocast("cuda")` + `GradScaler`) in Project 1 / CNN labs to keep estimated VRAM under `~6.5 GB` on an RTX 4060 Laptop 8GB GPU.

## 4. Verifying Local PyTorch/GPU Coding Exercises (`AUD-01`)

When a lesson exercise is marked `LOCAL_RTX4060_GPU` or `LOCAL_PYTHON_CPU`, write your solution `.py` file and run:

```powershell
npm.cmd run verify:exercise -- ex-p05-01-debug-zero-grad path\to\solution.py
```

If all `testCases` pass and all `negativeMutants` fail, the CLI outputs an `AIFORGE-RECEIPT-V1:...` token. Paste that token into the **"Xác nhận kết quả chạy cục bộ (Local Receipt)"** box in the exercise UI to unlock `PRACTICED` / `MASTERED`.

## 5. 16GB RAM & Optional WSL2 / Docker (NVIDIA TAO / Milvus Standalone)

For `LOCAL_WSL2_DOCKER` labs/extensions (Phase 7 Milvus Standalone or Phase 10 NVIDIA TAO Toolkit containers):
1. Do not run Next.js dev builds, Playwright Chromium, and Docker containers simultaneously on 16GB RAM (cap heavy processes to 2–3 concurrent workloads).
2. Create `%UserProfile%\.wslconfig` to prevent WSL2 vmmem from starving Windows:
   ```ini
   [wsl2]
   memory=8GB
   processors=6
   swap=4GB
   ```
3. Restart WSL (`wsl --shutdown`) before starting Docker Desktop with NVIDIA Container Toolkit.

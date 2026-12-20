#Requires -Version 5.1
<#
.SYNOPSIS
  AI Forge V3 Target Host Verification Script for Windows 11 + 16GB RAM + RTX 4060 8GB.
.DESCRIPTION
  Runs full local verification on Windows PowerShell, saves structured logs under `logs/target-verify/`,
  and separates VERIFIED, CPU_ONLY, and NOT_RUN states honestly.
#>
$ErrorActionPreference = "Stop"
$RepoRoot = Resolve-Path (Join-Path $PSScriptRoot "..\..")
Set-Location $RepoRoot

$LogDir = Join-Path $RepoRoot "logs\target-verify"
New-Item -ItemType Directory -Force -Path $LogDir | Out-Null
$Stamp = Get-Date -Format "yyyyMMdd_HHmmss"

Write-Host "=== [1/4] AI Forge Inventory & Content Verification ==="
& npm.cmd run audit:inventory | Tee-Object -FilePath (Join-Path $LogDir "${Stamp}_01_inventory.log")
if ($LASTEXITCODE -ne 0) {
  throw "audit:inventory failed with exit code $LASTEXITCODE."
}
& npm.cmd run verify:all | Tee-Object -FilePath (Join-Path $LogDir "${Stamp}_02_verify_all.log")
if ($LASTEXITCODE -ne 0) {
  throw "verify:all failed with exit code $LASTEXITCODE."
}

Write-Host "=== [2/4] RTX 4060 8GB CUDA + AMP fp16 Probe ==="
$PyExe = (& node scripts/resolve-python.mjs --print --profile cuda | Select-Object -First 1).Trim()
if (-not $PyExe) {
  $PyExe = "python"
}
& $PyExe scripts/verify-target-env/verify_rtx4060_cuda_amp.py | Tee-Object -FilePath (Join-Path $LogDir "${Stamp}_03_cuda_amp.json")
$CudaExit = $LASTEXITCODE
if ($CudaExit -eq 0) {
  Write-Host "GPU Status: VERIFIED on local CUDA device."
} elseif ($CudaExit -eq 2) {
  Write-Host "GPU Status: CPU_ONLY / BLOCKED (install CUDA-enabled PyTorch wheel in .venv to reach VERIFIED)."
} else {
  throw "CUDA AMP probe reported FAILED (exit $CudaExit)."
}

Write-Host "=== [3/4] WSL2 + Docker Check (Non-Destructive) ==="
if (Get-Command docker -ErrorAction SilentlyContinue) {
  cmd.exe /c "docker info >nul 2>nul"
  if ($LASTEXITCODE -eq 0) {
    docker info --format "{{json .ServerVersion}}" | Tee-Object -FilePath (Join-Path $LogDir "${Stamp}_04_docker.log")
  } else {
    "STATUS: BLOCKED (docker daemon not running)" | Tee-Object -FilePath (Join-Path $LogDir "${Stamp}_04_docker.log")
  }
} else {
  "STATUS: NOT_RUN (docker CLI not found in PATH)" | Tee-Object -FilePath (Join-Path $LogDir "${Stamp}_04_docker.log")
}

Write-Host "=== [4/4] Done. Logs saved in $LogDir ==="

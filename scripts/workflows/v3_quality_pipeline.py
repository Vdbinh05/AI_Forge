"""
AI Forge V3 — Repeatable Multi-Agent Quality Verification Pipeline (`run_workflow`).
Implements Protocol Section 3.4 stages with checkpoint/resume, bounded concurrency,
and zero hardcoded PASS verdicts.
"""

import json
import os
import shutil
import subprocess
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(WORKSPACES[0]) if WORKSPACES else Path(__file__).resolve().parents[2]
SCRATCH_DIR = Path(
    args.get(
        "scratch_dir",
        str(ROOT / ".cache" / "workflow-scratch"),
    )
)
SCRATCH_DIR.mkdir(parents=True, exist_ok=True)

WORKFLOW_CKPT = SCRATCH_DIR / "run_workflow_pipeline_checkpoint.json"
AUDIT71_CKPT = SCRATCH_DIR / "audit_71_workflow_checkpoint.json"
AUDIT71_OUT = SCRATCH_DIR / "audit_71_workflow_output.json"
REPORT_OUT = ROOT / "docs" / "v3" / "reviews" / "WORKFLOW_EXECUTION_REPORT.json"


def resolve_git_state(repo_root: Path):
    head_file = repo_root / ".git" / "HEAD"
    if head_file.exists():
        raw_head = head_file.read_text(encoding="utf-8").strip()
        if raw_head.startswith("ref: "):
            ref_rel = raw_head[5:].strip()
            branch = ref_rel.replace("refs/heads/", "")
            ref_file = repo_root / ".git" / ref_rel
            if ref_file.exists():
                return branch, ref_file.read_text(encoding="utf-8").strip()
            packed = repo_root / ".git" / "packed-refs"
            if packed.exists():
                for line in packed.read_text(encoding="utf-8").splitlines():
                    if line and not line.startswith("#") and line.endswith(f" {ref_rel}"):
                        return branch, line.split()[0]
            return branch, "UNKNOWN_HEAD"
        return "DETACHED", raw_head
    return "UNKNOWN_BRANCH", "UNKNOWN_HEAD"


def resolve_node_exe():
    candidates = [
        shutil.which("node"),
        os.path.expandvars(r"%LOCALAPPDATA%\Programs\nodejs\node.exe"),
        r"C:\Program Files\nodejs\node.exe",
    ]
    for c in candidates:
        if c and Path(c).exists():
            return str(c)
    return None


def load_checkpoint():
    if WORKFLOW_CKPT.exists():
        try:
            data = json.loads(WORKFLOW_CKPT.read_text(encoding="utf-8"))
            if isinstance(data, dict):
                data.setdefault("completed_stages", {})
                data.setdefault("shards", {})
                return data
        except Exception:
            pass
    return {"completed_stages": {}, "shards": {}}


def save_checkpoint(state):
    state["updated_at"] = datetime.now(timezone.utc).isoformat()
    WORKFLOW_CKPT.parent.mkdir(parents=True, exist_ok=True)
    WORKFLOW_CKPT.write_text(
        json.dumps(state, ensure_ascii=False, indent=2), encoding="utf-8"
    )


def is_quota_error(exc: BaseException) -> bool:
    msg = str(exc).lower()
    return any(tok in msg for tok in ("429", "quota", "rate limit", "resource_exhausted"))


resume_enabled = bool(args.get("resume", True))
max_concurrency = max(1, min(4, int(args.get("concurrency", 3))))
state = load_checkpoint()

# ---------------------------------------------------------------------------
# Stage 1-4: Discover, Load Checkpoint, Validate Source Artifacts & Collect Issues
# ---------------------------------------------------------------------------
phase("Stage 1-4: Discover, Checkpoint & Disk Audit")
log(f"Workspace root: {ROOT}")

git_branch, git_head = resolve_git_state(ROOT)
log(f"Verified branch={git_branch} HEAD={git_head}")

if state.get("git_head") and state.get("git_head") != git_head:
    log(f"Checkpoint git_head changed ({state.get('git_head')} -> {git_head}); invalidating stale shard cache.")
    state["shards"] = {}
    state["completed_stages"] = {}
state["git_branch"] = git_branch
state["git_head"] = git_head

node_exe = resolve_node_exe()
if node_exe:
    audit_cmd = [
        node_exe,
        str(ROOT / "scripts" / "validate-content" / "audit-71-minor-fixes.mjs"),
        "--checkpoint",
        str(AUDIT71_CKPT),
        "--resume",
        "--concurrency",
        str(max_concurrency),
        "--out",
        str(AUDIT71_OUT),
    ]
    audit_proc = subprocess.run(
        audit_cmd, cwd=str(ROOT), capture_output=True, text=True, check=False
    )
    log(f"audit-71-minor-fixes.mjs ({node_exe}) exit={audit_proc.returncode}")
    if audit_proc.returncode != 0:
        raise RuntimeError(f"audit-71-minor-fixes failed: {audit_proc.stderr}")
else:
    log("node.exe not on default path; relying on pure-Python live disk audit below.")

# Compute exact live exercise & mutant metrics directly from content/exercises/*.json
ex_dir = ROOT / "content" / "exercises"
total_exercises = 0
coding_exercises = 0
two_tc_coding = 0
three_plus_tc_coding = 0
total_mutants = 0
two_tc_by_lesson = {}
human_reviewed_leaks = []

for jf in sorted(ex_dir.glob("*.json")):
    raw_txt = jf.read_text(encoding="utf-8")
    if "HUMAN_REVIEWED" in raw_txt:
        human_reviewed_leaks.append(str(jf.relative_to(ROOT)))
    data = json.loads(raw_txt)
    for ex in data.get("exercises", []):
        total_exercises += 1
        tcs = ex.get("testCases") or []
        muts = ex.get("negativeMutants") or []
        total_mutants += len(muts)
        ex_kind = ex.get("modality") or ex.get("exerciseType") or ex.get("type")
        if ex_kind in ("FILL_BLANK", "DEBUG_REPAIR", "COLD_START", "CODE_FILL", "CODE_DEBUG"):
            coding_exercises += 1
            if len(tcs) <= 2:
                two_tc_coding += 1
                two_tc_by_lesson.setdefault(ex["lessonId"], []).append(ex["id"])
            else:
                three_plus_tc_coding += 1

matrix_data = json.loads(
    (ROOT / "docs" / "v3" / "LESSON_AUDIT_MATRIX.json").read_text(encoding="utf-8")
)
all_matrix_lessons = matrix_data.get("lessons", [])
approved_lessons = [
    l for l in all_matrix_lessons if l.get("verdict") == "APPROVED"
]
minor_lessons = [
    l for l in all_matrix_lessons if l.get("verdict") == "APPROVED_WITH_MINOR_FIXES"
]
minor_lessons_now_zero_2tc = [
    l["lessonId"]
    for l in minor_lessons
    if l["lessonId"] not in two_tc_by_lesson
    and (
        "<= 2" in json.dumps(l.get("assessmentIssues") or [], ensure_ascii=False)
        or "2 test" in json.dumps(l.get("assessmentIssues") or [], ensure_ascii=False)
    )
]

disk_metrics = {
    "git_branch": git_branch,
    "git_head": git_head,
    "total_exercises": total_exercises,
    "coding_exercises": coding_exercises,
    "three_plus_tc_coding": three_plus_tc_coding,
    "two_tc_coding": two_tc_coding,
    "lessons_with_two_tc_coding": len(two_tc_by_lesson),
    "total_negative_mutants": total_mutants,
    "approved_lessons_count": len(approved_lessons),
    "minor_lessons_count": len(minor_lessons),
    "minor_lessons_resolved_2tc_on_disk": minor_lessons_now_zero_2tc,
    "human_reviewed_leaks_in_exercises": human_reviewed_leaks,
}
state["completed_stages"]["stage_1_4_discover"] = disk_metrics
state.pop("last_error", None)
save_checkpoint(state)
log(f"Live disk metrics: {json.dumps(disk_metrics, ensure_ascii=False)}")

# ---------------------------------------------------------------------------
# Stage 5-10: Bounded-Concurrency Multi-Angle Verification Shards
# ---------------------------------------------------------------------------
phase("Stage 5-10: Parallel Academic, Learning UX & Grader Evidence Shards")

SHARD_SCHEMA = {
    "type": "object",
    "properties": {
        "shard_id": {"type": "string"},
        "status": {"type": "string", "enum": ["VERIFIED", "ISSUES_FOUND", "PARTIAL"]},
        "checked_files": {"type": "array", "items": {"type": "string"}},
        "verified_facts": {"type": "array", "items": {"type": "string"}},
        "open_discrepancies": {"type": "array", "items": {"type": "string"}},
    },
    "required": [
        "shard_id",
        "status",
        "checked_files",
        "verified_facts",
        "open_discrepancies",
    ],
}

shards_spec = [
    {
        "id": "academic_minor_fixes_shard",
        "role": "Workflow Professor Re-Review",
        "prompt": (
            "READ-ONLY VERIFICATION TASK in e:\\AI_Forge (DO NOT edit any files or run destructive commands).\n"
            "Set shard_id to 'academic_minor_fixes_shard' in your JSON output.\n"
            f"Live disk scan shows minor_lessons_resolved_2tc_on_disk={minor_lessons_now_zero_2tc} "
            f"(approved={len(approved_lessons)}, minor={len(minor_lessons)}).\n"
            "Inspect docs/v3/LESSON_AUDIT_MATRIX.json, docs/v3/reviews/MINOR_FIXES_71_TRACKING.md, "
            "content/exercises/phase-00-02.json, and content/exercises/phase-03-06.json for the 11 recently upgraded exercises "
            "(ex-p02-03-coldstart-parse-reqs, ex-p02-06-coldstart-pandas-agg, ex-p02-07-coldstart-plot-curve, ex-p02-09-sqlite-agg, "
            "ex-p03-01-linear-combo, ex-p03-02-coldstart-two-layer, ex-p03-05-coldstart-multiclass-bayes, ex-p03-08-debug-gd-sign, "
            "ex-p03-08-coldstart-vec-gd, ex-p04-01-coldstart-group-leak, ex-p05-06-custom-dataset).\n"
            "Check whether each has >=3 test cases + valid negativeMutants, and identify which lessons in LESSON_AUDIT_MATRIX.json / MINOR_FIXES_71_TRACKING.md "
            "have stale text or can be truthfully updated (never promote a lesson to APPROVED if it still has other open academic/pedagogical notes!).\n"
            "Call finish with the JSON result matching the schema."
        ),
    },
    {
        "id": "learning_ux_consistency_shard",
        "role": "Workflow Learner & UX Auditor",
        "prompt": (
            "READ-ONLY VERIFICATION TASK in e:\\AI_Forge (DO NOT edit any files or run destructive commands).\n"
            "Set shard_id to 'learning_ux_consistency_shard' in your JSON output.\n"
            "Inspect docs/v3/reviews/SWARM_CROSS_REVIEW.md, docs/v3/reviews/SWARM_LEARNER_VERIFICATION.md, "
            "src/components/AssessmentRunnerClient.tsx, src/app/playground/page.tsx, and src/components/ProjectStudioClient.tsx.\n"
            "Verify: (1) p02-q6 / requiredPackages wiring in AssessmentRunnerClient.tsx, (2) NumPy support in playground/page.tsx, "
            "(3) localized Vietnamese blueprint labels and 2x2 ablation summary in ProjectStudioClient.tsx, and "
            "(4) whether AI-simulation limitations (0 HUMAN_REVIEWED) are honestly preserved.\n"
            "Call finish with the JSON result matching the schema."
        ),
    },
    {
        "id": "grader_and_handoff_provenance_shard",
        "role": "Workflow Grader & Handoff Auditor",
        "prompt": (
            "READ-ONLY VERIFICATION TASK in e:\\AI_Forge (DO NOT edit any files or run destructive commands).\n"
            "Set shard_id to 'grader_and_handoff_provenance_shard' in your JSON output.\n"
            "Inspect docs/v3/reviews/BOOST_DEEP_INVESTIGATION.md, HANDOFF.md, docs/v3/KNOWN_LIMITATIONS.md, "
            "docs/v3/BUG_REGISTER.md, and docs/v3/TECHNICAL_TEST_REPORT.md.\n"
            f"Compare documented numbers against current live disk metrics: {json.dumps(disk_metrics, ensure_ascii=False)}.\n"
            "List every stale count or newly resolved bug (from SWARM and BOOST) that Final Audit must synchronize across HANDOFF.md and docs/v3/*.md|json.\n"
            "Call finish with the JSON result matching the schema."
        ),
    },
]

cached_shards = state.get("shards", {}) if resume_enabled else {}
pending_shards = [s for s in shards_spec if s["id"] not in cached_shards]

if pending_shards:
    log(
        f"Executing {len(pending_shards)}/{len(shards_spec)} shards "
        f"(resumed {len(shards_spec) - len(pending_shards)} from checkpoint, max_concurrency={max_concurrency})"
    )
    try:
        for start_idx in range(0, len(pending_shards), max_concurrency):
            batch_specs = pending_shards[start_idx : start_idx + max_concurrency]
            batch_results = await parallel(
                batch_specs,
                lambda s: agent(
                    prompt=s["prompt"],
                    schema=SHARD_SCHEMA,
                    role=s["role"],
                    type_name="self",
                    workspace="inherit",
                    model="flash",
                ),
            )
            for spec_item, sr in zip(batch_specs, batch_results):
                normalized_sr = dict(sr)
                normalized_sr["canonical_shard_id"] = spec_item["id"]
                state["shards"][spec_item["id"]] = normalized_sr
                log(
                    f"Shard {spec_item['id']} -> {normalized_sr['status']} "
                    f"({len(normalized_sr['open_discrepancies'])} sync items)"
                )
            save_checkpoint(state)
    except Exception as exc:
        state["last_error"] = {
            "stage": "stage_5_10_shards",
            "quota_blocked": is_quota_error(exc),
            "message": str(exc),
            "failed_at": datetime.now(timezone.utc).isoformat(),
        }
        save_checkpoint(state)
        raise
else:
    log(f"Resumed all {len(shards_spec)}/3 verification shards from checkpoint {WORKFLOW_CKPT}")

shard_results = [state["shards"][s["id"]] for s in shards_spec]

# ---------------------------------------------------------------------------
# Stage 11-13: Sequential Acceptance Synthesis & Handoff Artifact
# ---------------------------------------------------------------------------
phase("Stage 11-13: Evidence Validation & Acceptance Decision")

SYNTHESIS_SCHEMA = {
    "type": "object",
    "properties": {
        "pipeline_verdict": {
            "type": "string",
            "enum": ["READY_FOR_FINAL_GATE_AND_SYNC", "BLOCKED_BY_DEFECT"],
        },
        "lessons_eligible_for_promotion": {"type": "array", "items": {"type": "string"}},
        "lessons_needing_note_refresh_only": {"type": "array", "items": {"type": "string"}},
        "required_doc_sync_targets": {"type": "array", "items": {"type": "string"}},
        "summary_vi": {"type": "string"},
    },
    "required": [
        "pipeline_verdict",
        "lessons_eligible_for_promotion",
        "lessons_needing_note_refresh_only",
        "required_doc_sync_targets",
        "summary_vi",
    ],
}

cached_synthesis = (
    state.get("completed_stages", {}).get("stage_11_13_synthesis")
    if resume_enabled and not pending_shards
    else None
)

if cached_synthesis:
    synthesis = cached_synthesis
    log("Resumed Stage 11-13 synthesis from checkpoint.")
else:
    try:
        synthesis = await agent(
            prompt=(
                "READ-ONLY SYNTHESIS TASK in e:\\AI_Forge (DO NOT edit any files).\n"
                f"Synthesize the 3 verification shard outputs and disk metrics below without hardcoding PASS:\n"
                f"Disk metrics: {json.dumps(disk_metrics, ensure_ascii=False)}\n"
                f"Shard outputs: {json.dumps(shard_results, ensure_ascii=False)}\n"
                "Determine strictly from evidence: (1) whether any lesson in minor_lessons_resolved_2tc_on_disk had ONLY the <=2 test-case issue "
                "(eligible for promotion) vs had other remaining minor notes (note refresh only), and (2) exact docs/v3/* and HANDOFF.md sync targets for Final Audit.\n"
                "Call finish with the JSON result matching the schema."
            ),
            schema=SYNTHESIS_SCHEMA,
            role="Workflow Acceptance Synthesizer",
            type_name="self",
            workspace="inherit",
            model="flash",
        )
    except Exception as exc:
        state["last_error"] = {
            "stage": "stage_11_13_synthesis",
            "quota_blocked": is_quota_error(exc),
            "message": str(exc),
            "failed_at": datetime.now(timezone.utc).isoformat(),
        }
        save_checkpoint(state)
        raise

final_payload = {
    "workflow": "scripts/workflows/v3_quality_pipeline.py",
    "executed_at": datetime.now(timezone.utc).isoformat(),
    "checkpoint_path": str(WORKFLOW_CKPT),
    "disk_metrics": disk_metrics,
    "shard_results": shard_results,
    "synthesis": synthesis,
}

REPORT_OUT.parent.mkdir(parents=True, exist_ok=True)
REPORT_OUT.write_text(
    json.dumps(final_payload, ensure_ascii=False, indent=2), encoding="utf-8"
)
state["completed_stages"]["stage_11_13_synthesis"] = synthesis
state.pop("last_error", None)
save_checkpoint(state)

log(f"Saved workflow execution report to {REPORT_OUT}")
print(json.dumps(synthesis, ensure_ascii=False, indent=2))

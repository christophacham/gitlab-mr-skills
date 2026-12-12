#!/usr/bin/env python3
"""Read a GitLab MR in the current target checkout. Never modifies GitLab."""

import argparse
import json
import subprocess
import sys
import time


PENDING = {"created", "waiting_for_resource", "preparing", "pending", "running", "scheduled"}
CHECKING = {"checking", "unchecked", "preparing", "approvals_syncing", "ci_still_running"}


def classify(mr):
    """Return exit code and a reason. Eligibility still needs a final human/agent check."""
    state = mr.get("state")
    if state == "merged":
        return 0, "already_merged"
    if state != "opened":
        return 1, state or "unknown_mr_state"
    if mr.get("draft") or mr.get("work_in_progress"):
        return 1, "draft"
    if mr.get("has_conflicts"):
        return 1, "conflict"
    status = mr.get("detailed_merge_status")
    if status not in CHECKING | {"mergeable"}:
        return 1, status or "unknown_merge_status"
    head = mr.get("sha")
    pipeline = mr.get("head_pipeline") or {}
    if not head or not pipeline.get("id"):
        return 1, "missing_head_or_pipeline"
    if pipeline.get("sha") != head:
        return 1, "verify_stale_or_merged_results_pipeline"
    if pipeline.get("source") != "merge_request_event":
        return 1, "verify_pipeline_source"
    ci = pipeline.get("status")
    if ci in PENDING:
        return 3, "pipeline_pending"
    if ci != "success":
        return 1, "pipeline_" + (ci or "unknown")
    if status in CHECKING:
        return 3, "mergeability_pending"
    return 0, "recheck_required"


def read_mr(iid):
    result = subprocess.run(
        ["glab", "api", "--method", "GET", f"projects/:id/merge_requests/{iid}"],
        check=True, timeout=30, text=True, capture_output=True,
    )
    mr = json.loads(result.stdout)
    if not isinstance(mr, dict) or mr.get("iid") != iid or not mr.get("project_id"):
        raise ValueError("unexpected MR response")
    return mr


def watch(iid, seconds):
    deadline = time.monotonic() + seconds
    original = None
    previous = None
    while True:
        mr = read_mr(iid)
        identity = tuple(mr.get(k) for k in ("project_id", "target_branch", "source_project_id", "source_branch", "sha"))
        if original is None:
            original = identity
        code, reason = classify(mr)
        if identity != original:
            code, reason = 1, "mr_changed"
        pipeline = mr.get("head_pipeline") or {}
        result = {
            "url": mr.get("web_url"), "sha": mr.get("sha"), "state": mr.get("state"),
            "target": mr.get("target_branch"), "merge_status": mr.get("detailed_merge_status"),
            "pipeline": pipeline.get("id"), "pipeline_sha": pipeline.get("sha"),
            "pipeline_status": pipeline.get("status"), "result": reason,
        }
        if previous != result:
            print(json.dumps(result), flush=True)
            previous = result
        remaining = deadline - time.monotonic()
        if code != 3 or remaining <= 0:
            return code
        time.sleep(min(30, remaining))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("iid", type=int, help="Project-local MR number, without !")
    parser.add_argument("--wait", action="store_true", help="Wait for pending CI outside T3")
    parser.add_argument("--timeout", type=int, default=900, help="Maximum wait in seconds (default 900)")
    args = parser.parse_args()
    if args.iid <= 0 or args.timeout < 0:
        parser.error("use a positive IID and nonnegative timeout")
    try:
        return watch(args.iid, args.timeout if args.wait else 0)
    except (OSError, subprocess.SubprocessError, ValueError, TypeError, AttributeError):
        print("Cannot read this MR. Check the target checkout, glab authentication and IID.", file=sys.stderr)
        return 2


if __name__ == "__main__":
    sys.exit(main())

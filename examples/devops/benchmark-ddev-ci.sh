#!/usr/bin/env bash
set -euo pipefail

if [[ $# -lt 3 ]]; then
  echo "Usage: $0 <owner/repo> <baseline_workflow_file> <warpbuild_workflow_file> [runs]"
  exit 1
fi

REPO="$1"
BASELINE_WORKFLOW="$2"
WARPBUILD_WORKFLOW="$3"
RUNS="${4:-20}"

fetch_runs() {
  local workflow="$1"
  gh api "repos/$REPO/actions/workflows/$workflow/runs?status=completed&per_page=$RUNS" \
    --jq '.workflow_runs[]
      | [.conclusion, ((.updated_at|fromdateiso8601)-(.run_started_at|fromdateiso8601))]
      | @tsv'
}

# Times come from successful runs. Cancelled and skipped runs count for nothing.
calc_stats() {
  awk '
  $1 == "success" { a[++n] = $2; }
  $1 == "failure" || $1 == "timed_out" || $1 == "startup_failure" { failed++; }
  END {
    rate = (n + failed) ? 100 * failed / (n + failed) : 0;
    if (n == 0) { printf "count=0 p50=0 p95=0 failed=%d failure_rate=%.1f%%\n", failed, rate; exit; }
    for (i = 1; i <= n; i++) {
      for (j = i + 1; j <= n; j++) {
        if (a[i] > a[j]) {
          tmp = a[i]; a[i] = a[j]; a[j] = tmp;
        }
      }
    }
    p50_i = int((n + 1) * 0.50); if (p50_i < 1) p50_i = 1; if (p50_i > n) p50_i = n;
    p95_i = int((n + 1) * 0.95); if (p95_i < 1) p95_i = 1; if (p95_i > n) p95_i = n;
    printf "count=%d p50=%d p95=%d failed=%d failure_rate=%.1f%%\n", n, a[p50_i], a[p95_i], failed, rate;
  }'
}

echo "Benchmarking $REPO with last $RUNS completed runs"
echo

echo "Baseline workflow: $BASELINE_WORKFLOW"
fetch_runs "$BASELINE_WORKFLOW" | calc_stats

echo "WarpBuild workflow: $WARPBUILD_WORKFLOW"
fetch_runs "$WARPBUILD_WORKFLOW" | calc_stats

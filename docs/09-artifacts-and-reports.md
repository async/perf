# Artifacts and reports

## Run records

`perf` writes measured records under `.perf`.

```txt
.perf/runs/<run-id>/
```

This is allowed even though it is a dot directory because measured perf records are the product output.

## Tool metadata

Temporary and ignored tool metadata goes under `.async/perf`.

```txt
.async/perf/cache/
.async/perf/tmp/
.async/perf/chrome-user-data/
.async/perf/discovered/
```

## Scenario artifact folder

```txt
.perf/runs/<run-id>/<scenario>/
  trace.json
  trace-meta.json
  browser-console.json
  event-timing.json
  long-tasks.json
  layout-shifts.json
  user-timing.json
  performance-metrics-before.json
  performance-metrics-after.json
  perf-findings.json
  perf-report.md
  codex-fix-packet.md
```

## Run-level summary

```txt
.perf/runs/<run-id>/perf-summary.json
```

Example:

```json
{
  "version": 1,
  "runId": "2026-06-26T20-01-00Z",
  "passed": false,
  "scenarioCount": 1,
  "failedScenarioCount": 1,
  "scenarios": [
    {
      "name": "dashboard-hot-path",
      "passed": false,
      "summaryPath": ".perf/runs/2026-06-26T20-01-00Z/dashboard-hot-path/perf-findings.json",
      "reportPath": ".perf/runs/2026-06-26T20-01-00Z/dashboard-hot-path/perf-report.md",
      "packetPath": ".perf/runs/2026-06-26T20-01-00Z/dashboard-hot-path/codex-fix-packet.md",
      "worstInteractionMs": 286,
      "totalBlockingMs": 430,
      "budgetFailureCount": 2
    }
  ]
}
```

## Findings JSON

See `schemas/perf-findings.schema.json`.

Key sections:

```txt
metadata
summary
budgetFailures
findings
artifacts
```

## Markdown report

Human-oriented report.

Required sections:

```txt
# Perf report
Summary
Budget failures
Worst actions
Top findings
Top source locations
Raw artifacts
Repro
```

## Codex fix packet

Agent-oriented report.

Required sections:

```txt
# Codex perf fix packet
Objective
Repro
Budgets
Current failure
Top findings
Top source locations
Likely cause
Fix direction
Constraints
Verification
Artifacts
```

## Retention policy

Initial policy:

```txt
keep all .perf/runs locally
allow user/pipeline to prune
```

Optional future command:

```bash
perf prune --keep 20
```

If implemented, prune only `.perf/runs/*`. Never prune `.async/perf` or `.async/locks` as part of run record cleanup.

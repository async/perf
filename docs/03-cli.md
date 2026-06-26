# CLI spec

## Binary

```bash
perf <command> [flags]
```

During development:

```bash
node ./packages/perf/bin/perf.js <command> [flags]
```

## Commands

### `perf init`

Creates starter files:

```txt
perf.config.mjs
.async/perf/README.md
.perf/README.md
```

Flags:

```txt
--force          overwrite existing starter files
--minimal        only create perf.config.mjs
```

### `perf run`

Runs one or more scenarios and analyzes them.

Examples:

```bash
perf run --scenario dashboard-hot-path
perf run --all
perf run --scenario dashboard-hot-path --json
perf run --scenario dashboard-hot-path --output .perf/runs/manual-001
```

Flags:

```txt
--config <path>          default perf.config.mjs
--scenario <name>        run one scenario
--all                    run all configured scenarios
--output <path>          write to a specific run folder
--run-id <id>            use a specific run ID
--json                   print machine-readable summary to stdout
--headless               override browser.headless=true
--headed                 override browser.headless=false
--no-start               do not start app command; require app to already be running
--trace-only             capture raw trace but skip analysis
--analyze-only           invalid for run; use perf analyze instead
```

Default output:

```txt
.perf/runs/<run-id>/
.perf/runs/latest -> <run-id>
```

### `perf analyze`

Analyzes an existing trace.

Examples:

```bash
perf analyze --trace .perf/runs/latest/dashboard-hot-path/trace.json
perf analyze --run .perf/runs/latest --scenario dashboard-hot-path
```

Flags:

```txt
--trace <path>
--run <path>
--scenario <name>
--config <path>
--json
```

### `perf gate`

Checks budgets for an existing run.

Examples:

```bash
perf gate --run .perf/runs/latest
perf gate --run .perf/runs/latest --scenario dashboard-hot-path
```

Exit code `0` means pass. Exit code `1` means budget failure.

### `perf packet`

Generates or regenerates Codex fix packets from findings.

Examples:

```bash
perf packet --run .perf/runs/latest --scenario dashboard-hot-path
perf packet --findings .perf/runs/latest/dashboard-hot-path/perf-findings.json
```

### `perf compare`

Compares two runs.

Examples:

```bash
perf compare --base .perf/runs/baseline --target .perf/runs/latest
perf compare --base .perf/runs/001 --target .perf/runs/002 --scenario dashboard-hot-path
```

Outputs:

```txt
perf-compare.json
perf-compare.md
```

### `perf report`

Prints a human summary and optionally regenerates Markdown report files.

Examples:

```bash
perf report --run .perf/runs/latest
perf report --run .perf/runs/latest --scenario dashboard-hot-path
```

### `perf list-scenarios`

Prints configured scenarios.

Examples:

```bash
perf list-scenarios
perf list-scenarios --json
```

## Exit codes

```txt
0   success / budgets passed
1   budget failure
2   invalid config or CLI args
3   app failed to start or ready URL timed out
4   browser or trace capture failed
5   scenario failed
6   analysis failed
7   compare failed
8   lock conflict
```

Budget failure is not a tool crash. It is an expected machine-readable result.

## Stdout policy

Human mode should print short summaries only.

JSON mode should print one JSON object to stdout and put logs on stderr.

Example JSON:

```json
{
  "ok": true,
  "passed": false,
  "runId": "2026-06-26T20-01-00Z",
  "runPath": ".perf/runs/2026-06-26T20-01-00Z",
  "summaryPath": ".perf/runs/2026-06-26T20-01-00Z/perf-summary.json"
}
```

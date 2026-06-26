# `perf` spec bundle

This bundle is a repo-ready specification for a local Chrome performance profiling tool named `perf`.

`perf` is intentionally **not** the owner of the repair loop. It runs deterministic browser scenarios, records Chrome traces, analyzes the traces, gates performance budgets, and emits Codex-ready fix packets. Another orchestrator can manage the loop: Codex, `async/pipeline`, GitHub Actions, an MCP server, or a higher-level Async control plane.

## Core decision

Use this boundary:

```txt
perf owns:
  scenario execution
  Chrome trace capture
  trace analysis
  budget gate
  report generation
  Codex fix packet generation

external manager owns:
  deciding to call Codex
  applying patches
  rerunning perf
  comparing multiple iterations
  deciding when to stop
```

The tool can still expose machine-readable outputs that make external looping easy.

## Naming and artifact policy

The CLI/package is called `perf`.

Use these paths:

```txt
.perf/                         measured run records and trace artifacts
.async/perf/                   perf tool metadata, cache, temp files, generated local state
.async/locks/perf/             @async/lock runtime leases, if locking is used
```

Examples:

```txt
.perf/runs/2026-06-26T20-01-00Z/dashboard-hot-path/trace.json
.perf/runs/latest/perf-summary.json
.async/perf/cache/source-map-index.json
.async/perf/tmp/trace-stream-chunks/
.async/perf/chrome-user-data/
.async/locks/perf/run.lease.json
```

Ignored perf tool state should live under `.async/perf/{thing}`. Measured records belong under `.perf`, and any runtime locks should be `@async/lock` leases under `.async/locks/perf`.

## Bundle contents

```txt
docs/                         full implementation specs and gotchas
schemas/                      JSON schemas for config, findings, summaries
prompts/                      prompts for Codex to build/extend the tool
templates/                    example config, packet, report, and gitignore templates
examples/scenarios/           deterministic scenario examples
examples/pipelines/           async/pipeline runtime examples
packages/perf/                starter package skeleton
.async/perf/README.md          dot namespace policy placeholder
.perf/README.md                records/artifacts policy placeholder
```

## Recommended implementation order

1. Implement config loading and validation.
2. Implement deterministic scenario execution with Playwright.
3. Add CDP trace capture with streamed output.
4. Inject in-page observers for long tasks and event timings.
5. Write raw artifacts to `.perf/runs/<run-id>/<scenario>/`.
6. Build the analyzer for long tasks, slow interactions, script/layout/paint costs.
7. Add budget gating and stable JSON outputs.
8. Add source-map attribution.
9. Add Markdown reports and Codex fix packets.
10. Wire `async/pipeline` examples to call `perf run`, `perf gate`, `perf compare`, and `perf packet`.

## Quick target CLI

```bash
node ./packages/perf/bin/perf.js init
node ./packages/perf/bin/perf.js run --scenario dashboard-hot-path
node ./packages/perf/bin/perf.js analyze --trace .perf/runs/latest/dashboard-hot-path/trace.json
node ./packages/perf/bin/perf.js gate --run .perf/runs/latest
node ./packages/perf/bin/perf.js packet --run .perf/runs/latest --scenario dashboard-hot-path
node ./packages/perf/bin/perf.js compare --base .perf/runs/baseline --target .perf/runs/latest
```

No `perf loop` command is required for the MVP. The docs include external-loop patterns using `async/pipeline`.

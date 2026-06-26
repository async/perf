# Prompt: implement `perf` analyzer

Implement the analyzer layer for `packages/perf`.

Read:

```txt
docs/07-analysis-engine.md
docs/08-source-maps.md
schemas/perf-findings.schema.json
templates/perf-findings.example.json
```

Input artifacts:

```txt
trace.json
trace-meta.json
event-timing.json
long-tasks.json
layout-shifts.json
user-timing.json
performance-metrics-before.json
performance-metrics-after.json
perf.config.mjs
```

Output artifacts:

```txt
perf-findings.json
perf-summary.json
perf-report.md
codex-fix-packet.md
```

Implement:

```txt
src/trace/parse-trace.mjs
src/trace/action-windows.mjs
src/trace/main-thread.mjs
src/analyzer/long-tasks.mjs
src/analyzer/interactions.mjs
src/analyzer/layout-paint.mjs
src/analyzer/scripts.mjs
src/analyzer/budgets.mjs
src/analyzer/rank-findings.mjs
src/analyzer/analyze-run.mjs
```

Rules:

- Be tolerant of missing trace fields.
- Do not overfit to a single Chrome event name.
- Budget failure is not an exception.
- A task over 50ms is a long task.
- Blocking time is `max(0, durationMs - 50)`.
- Attribute events to action windows where possible.
- If source maps are unavailable, report generated locations.
- Generate template-based likely causes and fix directions.
- Keep raw trace out of Codex packet.

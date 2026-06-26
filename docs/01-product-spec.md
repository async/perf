# Product spec

## One-sentence product

`perf` is a deterministic Chrome runtime performance profiler that turns interaction traces into ranked, source-attributed, Codex-ready fix packets.

## Users

Primary user:

- A developer or coding agent trying to make a web app interaction faster.

Secondary users:

- CI pipelines that need a performance budget gate.
- Agent orchestration systems that need compact, structured performance evidence.
- Framework authors trying to diagnose route/render/signal/template costs.

## Jobs to be done

### Diagnose a known slow flow

As a developer, I want to script a browser flow, record it, and get a concise report explaining why it is slow.

Acceptance criteria:

- I can define a scenario in `perf.config.mjs`.
- I can run it with `perf run --scenario <name>`.
- The output names the slowest action and the likely source files.

### Feed Codex a performance problem

As a developer, I want a generated Markdown packet that Codex can use without reading the entire trace.

Acceptance criteria:

- The packet has a repro command.
- It lists failing budgets.
- It lists top findings and source files.
- It tells Codex what not to do.
- It references raw artifacts instead of inlining them.

### Gate performance in automation

As a pipeline, I want stable JSON and exit codes so I can stop on budget failure.

Acceptance criteria:

- `perf run --json` writes machine-readable output.
- `perf gate --run .perf/runs/latest` exits non-zero on budget failure.
- `perf-summary.json` includes pass/fail and key metrics.

### Compare before and after

As an external loop manager, I want to know whether a patch improved or regressed a scenario.

Acceptance criteria:

- `perf compare --base <run> --target <run>` reports deltas.
- Regressions beyond budget are visible in JSON and Markdown.
- Comparison does not require rerunning Chrome.

## Functional requirements

### Config

- Load `perf.config.mjs` from project root by default.
- Support `--config <path>` override.
- Validate required fields.
- Print actionable errors.

### App server

- Support reusing an existing server.
- Optionally start the app with `app.startCommand`.
- Wait for `app.readyUrl`.
- Do not own process supervisors beyond the single local run.

### Browser

- Launch Chrome with Playwright.
- Use a stable viewport, locale, timezone, and device scale factor.
- Support a persistent user-data directory under `.async/perf/chrome-user-data` when configured.

### Scenario execution

- Run steps in order.
- Add action markers before and after each step.
- Use stable pacing after each action.
- Repeat scenarios for repeatability.
- Support warmup runs that are not counted in final metrics.

### Trace capture

- Use CDP streamed trace output.
- Preserve the raw trace as `trace.json`.
- Write trace metadata.
- Capture console logs and in-page observer outputs.

### Analysis

- Attribute slow work to action windows.
- Detect long tasks.
- Detect slow interactions.
- Compute blocking time.
- Compute script/layout/style/paint totals.
- Source-map JS hotspots when possible.
- Rank findings by user impact and repeatability.

### Reporting

- Write stable JSON.
- Write human Markdown.
- Write Codex packet Markdown.
- Keep raw trace separate.

## Non-functional requirements

- Deterministic by default.
- Minimal dependencies.
- Clear logs.
- Works locally first.
- CI-compatible, but local Chrome should be the first-class workflow.
- No hidden agent behavior.

## Default success metrics

A run passes if all configured budgets pass.

Recommended starting budgets:

```txt
worst interaction <= 200ms
max long task <= 100ms
total blocking per scenario <= 300ms
layout per action <= 50ms
script per action <= 150ms
regression <= 10%
```

Use project-specific budgets once a baseline exists.

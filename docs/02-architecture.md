# Architecture

## Package layout

```txt
packages/perf/
  bin/
    perf.js
  src/
    cli/
      main.js
      commands/
        init.js
        run.js
        analyze.js
        gate.js
        packet.js
        compare.js
        report.js
        list-scenarios.js
    config/
      load-config.js
      validate-config.js
      defaults.js
    app/
      start-app.js
      wait-for-ready-url.js
    browser/
      launch-browser.js
      cdp-tracing.js
      injected-observers.js
      run-scenario.js
      action-runner.js
      pacing.js
    trace/
      parse-trace.js
      action-windows.js
      main-thread.js
      cpu-profile.js
      source-maps.js
      network.js
      user-timing.js
    analyzer/
      analyze-run.js
      long-tasks.js
      interactions.js
      layout-paint.js
      scripts.js
      budgets.js
      rank-findings.js
    reports/
      write-artifacts.js
      write-summary.js
      write-findings-json.js
      write-report-md.js
      write-codex-packet.js
    compare/
      compare-runs.js
    util/
      paths.js
      json.js
      child-process.js
      logger.js
```

## Data flow

```txt
perf.config.mjs
  -> config loader
  -> app server readiness
  -> Playwright Chrome
  -> CDP tracing
  -> scenario runner
  -> raw artifacts
  -> trace parser
  -> analyzer
  -> budget gate
  -> reports and fix packet
```

## Key modules

### CLI

The CLI should be thin. It should parse args, call application services, handle exit codes, and print short summaries.

Do not put trace parsing or browser orchestration directly in CLI files.

### Config

Config loading should merge defaults, validate required fields, and normalize paths.

### Browser

Browser code owns Playwright page setup, CDP session creation, injected observers, and scenario execution.

### Trace

Trace modules are low-level. They turn raw trace events into normalized intermediate structures.

### Analyzer

Analyzer modules convert normalized events into findings, budget failures, and summaries.

### Reports

Report modules should be pure-ish: input findings/summary, output files.

## Process boundary

`perf` may start an app server for a run, but it should not be a durable daemon.

Recommended app lifecycle:

```txt
if reuseExistingServer:
  wait for readyUrl
else:
  spawn startCommand
  wait for readyUrl
  run scenario
  terminate child process
```

## External loop boundary

Do not add `perf loop` initially.

External systems can do this:

```txt
perf run
perf gate
if failed:
  read codex-fix-packet.md
  call Codex
  npm test
  npm run build
  perf run
  perf compare
```

That flow belongs in `async/pipeline`, not in `packages/perf`.

## Locking

Use `@async/lock` if a caller needs to prevent concurrent perf runs. Runtime locks should be leases, not ad hoc files.

Default runtime lease path:

```txt
.async/locks/perf/run.lease.json
```

`perf` itself can refuse to run when it detects an active `@async/lock` lease, but it should not invent `.perf.lock`, `.async/perf.lock`, or raw lock files under `async/lock`.

## Records

Use `.perf` for run records because those records are the product output, not hidden tool cache.

Use `.async/perf` for temporary working files, cache, local browser user data, and generated state that should be ignored.

# Implementation guide

This document explains how Codex should write the `perf` code.

## Coding rules

- Node.js v24+.
- ESM only.
- Use `async/await`.
- Use `node:` prefixes for Node core modules.
- Do not add dotenv; callers can add `node --env-file=.env` when a project provides one.
- Do not use Express.
- Do not use Axios.
- Do not use Python or Java.
- Keep modules small and testable.
- Do not put business logic in CLI argument parsing files.
- Use 2-space indentation in JavaScript.

## Step 1: package skeleton

Create:

```txt
packages/perf/package.json
packages/perf/bin/perf.js
packages/perf/src/cli/main.js
```

`bin/perf.js` should only import and call `main()`.

```js
#!/usr/bin/env node

import { main } from "../src/cli/main.js";

await main(process.argv.slice(2));
```

## Step 2: config loader

Create:

```txt
src/config/load-config.js
src/config/defaults.js
src/config/validate-config.js
```

Responsibilities:

- Resolve config path.
- Import ESM config with file URL.
- Merge defaults.
- Validate required fields.
- Normalize paths.

Do not use JSON config for the primary format; JS config is more flexible for scenarios.

## Step 3: path helpers

Create:

```txt
src/util/paths.js
```

Centralize these paths:

```js
export const perfRecordsDir = ".perf";
export const asyncPerfDir = ".async/perf";
export const asyncLocksDir = ".async/locks";
```

All modules should use these helpers rather than hard-coding random paths.

## Step 4: app readiness

Create:

```txt
src/app/start-app.js
src/app/wait-for-ready-url.js
```

Use `node:child_process` for spawning.

Use global `fetch` in Node v24 for readiness checks.

Do not add Axios.

## Step 5: browser launcher

Create:

```txt
src/browser/launch-browser.js
```

Use Playwright.

Input:

```ts
type BrowserConfig = {
  channel?: string;
  headless?: boolean;
  viewport?: { width: number; height: number };
  deviceScaleFactor?: number;
  locale?: string;
  timezoneId?: string;
  userDataDir?: string;
};
```

Output:

```ts
type BrowserSession = {
  browser: Browser;
  context: BrowserContext;
  page: Page;
  client: CDPSession;
  close: () => Promise<void>;
};
```

## Step 6: injected observers

Create:

```txt
src/browser/injected-observers.js
```

Export a string or function that installs:

```txt
longtask observer
event observer
layout-shift observer
mark/measure snapshot helpers
```

The page global should be:

```txt
window.__ASYNC_PERF__
```

## Step 7: CDP tracing

Create:

```txt
src/browser/cdp-tracing.js
```

Functions:

```js
export async function startTracing(client, options) {}
export async function stopTracing(client, outputPath) {}
export async function readProtocolStream(client, streamHandle) {}
```

`stopTracing` should wait for the `Tracing.tracingComplete` event.

## Step 8: scenario runner

Create:

```txt
src/browser/run-scenario.js
src/browser/action-runner.js
src/browser/pacing.js
```

The runner should:

- navigate to URLs
- run clicks/fills/presses/hovers/waits/evaluates
- add action marks
- collect observer data after scenario
- write observer artifacts

## Step 9: trace parser

Create:

```txt
src/trace/parse-trace.js
src/trace/action-windows.js
src/trace/main-thread.js
```

Keep parsing tolerant. Missing optional fields should not crash analysis.

## Step 10: analyzers

Create:

```txt
src/analyzer/long-tasks.js
src/analyzer/interactions.js
src/analyzer/layout-paint.js
src/analyzer/scripts.js
src/analyzer/budgets.js
src/analyzer/rank-findings.js
src/analyzer/analyze-run.js
```

`analyze-run.js` should orchestrate the other analyzers and return:

```ts
type AnalysisResult = {
  passed: boolean;
  summary: PerfSummary;
  budgetFailures: BudgetFailure[];
  findings: Finding[];
};
```

## Step 11: reports

Create:

```txt
src/reports/write-summary.js
src/reports/write-findings-json.js
src/reports/write-report-md.js
src/reports/write-codex-packet.js
```

Report generation should not mutate analysis data.

## Step 12: compare

Create:

```txt
src/compare/compare-runs.js
```

Compare run summaries and scenario findings.

## Step 13: async/pipeline examples

Do not add an internal `loop` command.

Put repair-loop orchestration in:

```txt
examples/pipelines/perf-external-repair-loop.pipeline.ts
```

## Minimal command implementation order

1. `perf list-scenarios`
2. `perf run --trace-only`
3. `perf analyze`
4. `perf run` with analysis
5. `perf gate`
6. `perf packet`
7. `perf compare`
8. `perf report`
9. `perf init`

## Error handling

Throw typed errors internally, map to exit codes at CLI boundary.

Example:

```js
export class PerfConfigError extends Error {
  code = "PERF_CONFIG_ERROR";
  exitCode = 2;
}
```

## Logging

Use a tiny local logger.

Human logs should go to stderr. JSON output should be stdout-only.

## Testing strategy

Unit test pure modules first:

- config validation
- action label creation
- budget evaluation
- finding ranking
- report generation

Then integration test:

- a static fixture app
- one scenario
- trace capture smoke test

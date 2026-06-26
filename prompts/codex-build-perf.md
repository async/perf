# Prompt: build `perf`

Build a local Node.js v24+ ESM CLI package named `perf` under `packages/perf`.

Read these docs first:

```txt
SPEC.md
docs/00-overview.md
docs/01-product-spec.md
docs/02-architecture.md
docs/03-cli.md
docs/04-config.md
docs/05-scenarios.md
docs/06-chrome-tracing.md
docs/07-analysis-engine.md
docs/10-codex-fix-packets.md
docs/11-async-pipeline-runtime.md
docs/12-dotfile-policy.md
docs/14-implementation-guide.md
```

Hard requirements:

- Use Node.js v24+ compatible APIs.
- Use ESM.
- Use async/await.
- Prefix Node core imports with `node:`.
- Do not use dotenv; commands should work with `node --env-file=.env`.
- Do not add Express.
- Do not add Axios.
- Do not add Python or Java.
- Use Playwright to drive Chrome.
- Use raw Chrome DevTools Protocol through Playwright CDPSession for tracing.
- Preserve the raw Chrome trace as `trace.json`.
- Do not feed or paste the full trace into `codex-fix-packet.md`.
- Do not implement an internal `perf loop` command. External loops belong in `async/pipeline`.
- Use `.async/perf/{thing}` for ignored tool state.
- Use `@async/lock` leases under `.async/locks/perf/{name}.lease.json` for locks.
- Use `.perf/{thing}` for measured run records.

Implement these commands:

```txt
perf init
perf list-scenarios
perf run
perf analyze
perf gate
perf packet
perf compare
perf report
```

MVP acceptance criteria:

1. `perf list-scenarios` loads `perf.config.mjs` and prints scenario names.
2. `perf run --scenario <name>` starts or reuses the app, launches Chrome, captures a raw trace, runs the scenario, writes artifacts under `.perf/runs/<run-id>/<scenario>/`, analyzes the run, and writes `perf-summary.json`.
3. `perf gate --run .perf/runs/latest` exits `0` when budgets pass and `1` when budgets fail.
4. `perf packet --run .perf/runs/latest --scenario <name>` writes `codex-fix-packet.md`.
5. `perf compare --base <run> --target <run>` writes compare JSON/Markdown.
6. Unit tests cover config loading, scenario validation, budget failures, finding ranking, and report generation.

Implementation order:

1. Package skeleton and CLI dispatch.
2. Config loader and validation.
3. Path helpers for `.perf`, `.async/perf`, and `.async/locks`.
4. Scenario listing.
5. App readiness.
6. Browser launch.
7. CDP trace capture.
8. Scenario runner with action markers.
9. Observer artifact capture.
10. Analyzer MVP.
11. Budget gate.
12. Reports and Codex packet.
13. Compare.
14. Tests.

Keep the code small and inspectable. Prefer straightforward modules over clever abstractions.

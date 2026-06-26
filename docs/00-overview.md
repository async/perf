# Overview

`perf` is a local performance profiler for web apps. It turns browser behavior into a small, repeatable, agent-readable debugging packet.

The design is intentionally boring:

```txt
configured scenario -> Chrome trace -> local analyzer -> budget gate -> report + fix packet
```

## Why this exists

Chrome traces are useful but too large and too noisy for a coding agent to consume directly. A trace can contain thousands or millions of events, many with browser-internal names. Codex needs a compact explanation:

```txt
The slow click is this selector.
It exceeded this budget.
The expensive work happened inside this action window.
The top source-mapped files are these.
The likely fix is this class of change.
Rerun this command to verify.
```

`perf` creates that explanation.

## Boundary

`perf` measures and reports. Another system decides how many times to repeat the repair cycle.

Good external managers:

- `async/pipeline`
- Codex CLI orchestration
- GitHub Actions
- an MCP server
- an Async control plane
- a local shell script

Bad boundary for `perf`:

- applying patches
- deciding which model to use
- owning task queues
- mutating Git state beyond writing artifacts
- hiding build/test failures

## Preferred feedback loop

```txt
1. Human or pipeline runs `perf run --scenario dashboard-hot-path`.
2. `perf` writes `.perf/runs/latest/.../perf-findings.json`.
3. `perf` writes `.perf/runs/latest/.../codex-fix-packet.md`.
4. External manager gives the packet to Codex.
5. Codex patches source code.
6. External manager runs tests/build.
7. External manager runs `perf run` again.
8. External manager runs `perf compare`.
9. Stop when budgets pass or a regression/build failure occurs.
```

## Naming

Use `perf`, not `perfloop`.

The loop is a documented usage pattern, not the package name and not an internal command.

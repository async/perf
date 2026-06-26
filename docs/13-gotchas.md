# Gotchas

## Raw traces are too large for Codex

A Chrome trace is an artifact, not the prompt. Always summarize it into ranked findings and source locations first.

## Zero-wait clicking creates bad attribution

Clicking as fast as possible sounds useful, but fully overlapping actions make it hard to identify which interaction caused which long task. Use `as-fast-as-stable` by default and keep stress mode separate.

## Dev mode can lie

Vite/dev server, HMR, source maps, and unminified code can create costs that do not exist in production. Production builds can also hide source maps.

Support both:

```txt
local-dev profile
production-build profile
```

Document which profile produced each run.

## First run is often noisy

Cold caches, JIT warmup, route initialization, and dev-server compilation can dominate the first run.

Use:

```txt
warmup: 1
repeat: 3
```

## Headless and headed differ

Headless Chrome can behave differently from headed Chrome, especially around rendering, compositing, fonts, and GPU. Store browser mode in trace metadata.

## CI machines are noisy

Shared CI runners can have unstable CPU and GPU characteristics. CI should gate broad regressions, but local runs are better for detailed trace analysis.

## Source maps may be missing or misleading

A generated bundle location is still valid evidence. If original source maps are unavailable, report generated URLs and say so.

## Chrome trace event names change

Do not hard-code a single event name. Use classifiers with aliases and fallbacks.

## PerformanceObserver support varies

If event timing or long task observers are unavailable, continue with trace-derived metrics. Mark missing observer data explicitly.

## User timing markers are essential

Without action markers, trace analysis becomes vague. Always mark scenario actions.

## Layout costs need interpretation

Layout events do not always identify the exact source line. The likely code issue is often a DOM read after a DOM write, broad invalidation, or measuring many nodes.

## Network can be adjacent, not causal

A network request near an action window does not prove it blocked the interaction. Report it as correlated unless you can prove blocking behavior.

## Browser extensions can pollute traces

Use a clean Chrome profile under `.async/perf/chrome-user-data` or a fresh context.

## Persistent auth state is tricky

If the app requires login, prefer a controlled auth setup step or storage state. Do not manually rely on a personal browser profile.

## Screenshots can bloat artifacts

Keep screenshots off by default.

## Trace categories can be expensive

CPU profiling and stack categories increase overhead. Keep categories configurable and document the overhead.

## Regressions need thresholds

Small metric changes are often noise. Use a regression threshold such as 10% unless the metric is critical.

## Budget failure is not a crash

Exit code `1` means measurement succeeded but budgets failed. Pipelines must distinguish this from tool errors.

## Do not invent a second pipeline system

If an automated repair loop is needed, implement it with `async/pipeline` runtime code.

## Keep paths predictable

Use:

```txt
.async/perf/*
.async/locks/perf/*
.perf/*
```

Do not scatter hidden files around the repo.

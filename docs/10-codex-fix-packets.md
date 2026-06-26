# Codex fix packet spec

The Codex packet is the most important output for agent repair workflows.

## Rule

Do not paste the raw trace into the packet.

The packet should be small, ranked, and source-attributed.

## Packet path

```txt
.perf/runs/<run-id>/<scenario>/codex-fix-packet.md
```

## Required content

```md
# Codex perf fix packet

## Objective

Fix the measured performance failure in `<scenario>`.

## Repro

Run:

```bash
node ./packages/perf/bin/perf.js run --scenario <scenario>
```

## Budgets

- Worst interaction: <= 200ms
- Total blocking per scenario: <= 300ms
- Max long task: <= 100ms

## Current failure

Scenario: `<scenario>`
Step: `<step>`
Selector: `<selector>`
Measured: ...

## Top findings

1. ...

## Top source locations

1. `src/file.tsx:88`

## Likely cause

...

## Fix direction

...

## Constraints

...

## Verification

...

## Artifacts

- Raw trace: `.../trace.json`
- Findings: `.../perf-findings.json`
- Report: `.../perf-report.md`
```

## Constraints to include

Always include project coding constraints relevant to the repo.

For this project family:

```txt
- Use Node.js v24+ compatible APIs.
- Use ESM.
- Use async/await.
- Prefix Node core imports with `node:`.
- Do not use dotenv; callers can add `node --env-file=.env` when a project provides one.
- Do not add Express.
- Do not add Axios.
- Do not add Python or Java.
- Keep behavior unchanged.
- Prefer small, targeted changes.
- Add/update tests only when behavior changes or a regression test is practical.
```

For Qwik code, include:

```txt
- Use `class`, not `className`.
- Use `useVisibleTask$`, not `useClientEffect$`.
- For multiple event handlers, use an array of `$((event, target) => handler)` functions when applicable.
```

For `async/framework` code, include project-specific runtime constraints when known.

## Anti-patterns

Do not tell Codex:

```txt
make it faster generally
optimize everything
read the entire trace and figure it out
rewrite the dashboard
use Lighthouse only
```

Do tell Codex:

```txt
This specific scenario/step exceeded this budget.
These source locations dominate the action window.
Make the smallest behavior-preserving change.
Verify with this exact command.
```

## Packet size target

Target:

```txt
2-8 KB for normal cases
```

Large enough to be useful, small enough to keep Codex focused.

## Finding explanation templates

### Expensive script

```txt
The action window is dominated by synchronous JavaScript. The top source location is `<file>:<line>`. Prefer moving non-visible work out of the event path, caching derived data, or splitting unavoidable work after first paint.
```

### Expensive layout

```txt
The action window contains layout/style work above budget. Look for DOM reads after writes, broad class changes, measuring many elements, or synchronous geometry reads such as `getBoundingClientRect`, `offsetWidth`, `offsetHeight`, or `getComputedStyle`.
```

### Route transition

```txt
The route transition exceeded budget. Check route loader work, synchronous state setup, initial render, template swaps, and framework-level resume/hydration work.
```

### GC pressure

```txt
The action window includes notable garbage collection. Look for large temporary arrays/objects, repeated serialization, unstable object shapes, and per-render allocations.
```

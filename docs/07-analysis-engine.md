# Analysis engine spec

The analyzer turns raw traces and observer output into findings.

## Inputs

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

## Outputs

```txt
perf-findings.json
perf-summary.json
perf-report.md
codex-fix-packet.md
```

## Normalization stages

### 1. Parse trace

Read raw JSON and extract trace events.

Expected top-level trace shape often includes:

```json
{
  "traceEvents": []
}
```

The parser should not assume every trace has exactly the same metadata fields.

### 2. Build action windows

Use user timing marks/measures named:

```txt
perf:action:start:<scenario>:<step>
perf:action:end:<scenario>:<step>
perf:action:<scenario>:<step>
```

Each window gets:

```json
{
  "scenario": "dashboard-hot-path",
  "step": "click-project-row",
  "startTs": 123456789,
  "endTs": 123556789,
  "durationMs": 100
}
```

### 3. Identify main-thread events

Group events by process/thread where possible.

Main event classes:

```txt
RunTask
Task
EventDispatch
FunctionCall
EvaluateScript
TimerFire
FireAnimationFrame
RequestAnimationFrame
UpdateLayoutTree
RecalculateStyles
Layout
Paint
CompositeLayers
MinorGC
MajorGC
```

Chrome event names may vary. Keep event matching configurable.

### 4. Attribute events to action windows

If an event overlaps an action window, assign all or proportional duration to that action.

Default MVP policy:

- If event start is inside the action window, assign the event to that action.
- Later improve with overlap percentage.

### 5. Compute metrics

Per action:

```txt
interaction duration
long task count
max long task
blocking ms
script ms
style recalc ms
layout ms
paint ms
gc ms
network count near window
```

Per scenario:

```txt
worst interaction
total blocking ms
long task count
max long task
script total
layout total
paint total
gc total
budget failures
```

## Long task rule

A task over 50ms is a long task.

Blocking time for a task:

```txt
max(0, taskDurationMs - 50)
```

## Slow interaction rule

Use in-page event timing records when available. Otherwise use action window duration as a fallback.

A slow interaction finding is created when:

```txt
event duration > maxInteractionMs
or action duration > maxInteractionMs
```

## Finding kinds

```txt
long-task
slow-interaction
expensive-script
expensive-layout
expensive-style-recalc
expensive-paint
network-blocked-interaction
hydration-or-resume-cost
route-transition-cost
gc-pressure
regression
```

## Ranking

Rank by user impact and repeatability.

Default formula:

```txt
score =
  blockingMs * 4
  + interactionMs * 3
  + layoutMs * 2
  + scriptSelfMs
  + regressionPenalty
  + repeatabilityBonus
```

Repeatability bonus:

```txt
if seen in all counted repeats: +100
if seen in most counted repeats: +50
```

Severity:

```txt
critical: exceeds budget by >= 100% or blocks scenario completion
high: exceeds budget by >= 50%
medium: exceeds budget by > 0%
low: notable but under budget
```

## Source locations

Add source locations if CPU profile and source maps are available.

Fields:

```json
{
  "file": "src/routes/dashboard/project-list.tsx",
  "line": 88,
  "column": 12,
  "functionName": "computeVisibleProjects",
  "selfTimeMs": 92,
  "totalTimeMs": 144
}
```

## Likely cause generation

The first version can use templates, not AI.

Examples:

```txt
High script cost inside click action. Top source is <file>:<line>. Likely synchronous work in event path.
```

```txt
Layout exceeded budget after DOM writes. Check for layout reads such as getBoundingClientRect, offsetWidth, offsetHeight, scrollTop, or computed style after mutations.
```

```txt
Large route transition window. Check route loader, synchronous rendering, template swaps, and signal flushes.
```

## Budget failures

Budget failures should be explicit and machine-readable:

```json
{
  "budget": "maxInteractionMs",
  "actual": 286,
  "limit": 200,
  "delta": 86,
  "scenario": "dashboard-hot-path",
  "step": "click-project-row"
}
```

## Analyzer gotcha

Do not overfit to one Chrome trace event name. The analyzer should classify by a set of aliases and be tolerant of missing events.

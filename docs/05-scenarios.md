# Scenario spec

Scenarios are deterministic browser flows. They are the unit of measurement.

## Scenario shape

```ts
type PerfScenario = {
  name: string;
  description?: string;
  repeat?: number;
  warmup?: number;
  tags?: string[];
  steps: PerfStep[];
};
```

## Step shape

```ts
type PerfStep =
  | { type: "goto"; path: string; label?: string }
  | { type: "click"; selector: string; label?: string }
  | { type: "fill"; selector: string; value: string; label?: string }
  | { type: "press"; selector: string; key: string; label?: string }
  | { type: "hover"; selector: string; label?: string }
  | { type: "waitForSelector"; selector: string; state?: "attached" | "detached" | "visible" | "hidden"; label?: string }
  | { type: "waitForUrl"; pattern: string; label?: string }
  | { type: "evaluate"; expression: string; label?: string };
```

## Labels

Every step should have a stable action ID.

If the user provides `label`, use it. Otherwise generate one from the step:

```txt
goto-root
click-nav-dashboard
fill-search-input
press-search-input-enter
```

Action IDs should be safe for filenames and trace marker names.

## Action markers

Before and after every action, inject marks into the page:

```js
performance.mark("perf:action:start:dashboard-hot-path:click-project-row");

// Playwright action happens here.

performance.mark("perf:action:end:dashboard-hot-path:click-project-row");
performance.measure(
  "perf:action:dashboard-hot-path:click-project-row",
  "perf:action:start:dashboard-hot-path:click-project-row",
  "perf:action:end:dashboard-hot-path:click-project-row"
);
```

This makes trace analysis actionable because browser work can be scoped to named scenario steps.

## Pacing

Avoid naive zero-wait clicking. It creates overlapping interactions and makes attribution weaker.

Default mode:

```txt
as-fast-as-stable
```

After each action:

1. Wait for configured animation frames.
2. Drain immediate microtasks/macrotasks naturally.
3. Wait until no new long task appears for the settle window.
4. Continue.

Optional stress mode:

```txt
stress
```

Stress mode dispatches actions as quickly as the browser can accept them. Use it to discover meltdown states, not as the default fix loop.

## Warmups and repeats

Use warmups to allow JIT, route cache, and dev-server cold paths to stabilize.

Example:

```js
{
  name: "dashboard-hot-path",
  warmup: 1,
  repeat: 3,
  steps: []
}
```

Only counted repeats should feed the final summary.

## Stable selectors

Prefer:

```txt
[data-perf='project-row']
[data-testid='project-row']
button[aria-label='Open settings']
```

Avoid selectors tied to generated CSS classes, visual layout, or text that changes often.

## Exploratory mode

Exploratory clicking can find slow unknown paths, but it should output deterministic scenarios.

Policy:

- Click visible interactive elements only.
- Prefer `[data-perf]` and `[data-testid]`.
- Skip destructive actions by text and role.
- Limit depth and total clicks.
- Reset between branches if configured.
- Save discovered paths as scenario files.

Output:

```txt
.async/perf/discovered/dashboard.generated.perf-scenario.mjs
```

Discovered paths live under `.async/perf` until reviewed. Once accepted, move them into source-controlled scenario files.

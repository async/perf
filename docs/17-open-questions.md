# Open questions

These are intentionally left for implementation-time decisions.

## Trace parser depth

MVP can focus on action windows, long tasks, layout, paint, and top script events. Full CPU profile stack reconstruction can come later.

## Baseline storage

Options:

```txt
.perf/baselines/main/perf-summary.json
.perf/baselines/main/<scenario>/perf-findings.json
```

Raw traces should usually not be committed.

## Production vs dev profile

Should the default config run against dev server, preview server, or production build?

Recommended:

```txt
dev profile for debugging
preview/production profile for budget gates
```

## Auth

Should `perf` own login flows or require pre-authenticated storage state?

Recommended MVP:

```txt
scenario setup steps or Playwright storage state path
```

## Visual output

Screenshots and flame-chart previews are useful, but they are not required for the MVP.

## Agent packet variants

Future packet profiles:

```txt
codex
claude
cursor
generic-agent
```

MVP can write one Codex-friendly packet.

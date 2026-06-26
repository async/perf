# `@async/perf`

Local Chrome runtime performance profiler.

This is a starter package skeleton. The full implementation spec is in the root docs.

## Development command

```bash
node ./packages/perf/bin/perf.js list-scenarios
node ./packages/perf/bin/perf.js run --scenario dashboard-hot-path --trace-only --json
```

## Package boundary

This package does not own the repair loop. Use `async/pipeline` examples for loops.

## Paths

```txt
.perf/                         measured run records
.async/perf/                   ignored tool state
.async/locks/perf/             @async/lock runtime leases, if locking is used
```

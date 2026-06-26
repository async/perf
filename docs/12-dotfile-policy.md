# Dotfile, lock, and record policy

## Rule

All ignored perf tool state must use the async namespace:

```txt
.async/perf/{thing}
```

Runtime locks use `@async/lock` leases:

```txt
.async/locks/{domain}/{name}.lease.json
```

Measured run records use:

```txt
.perf/{thing}
```

## Allowed paths

### `.async/perf`

Use for ignored, local, generated, non-record tool state.

Examples:

```txt
.async/perf/cache/source-maps/
.async/perf/cache/source-map-index.json
.async/perf/tmp/trace-stream-chunks/
.async/perf/chrome-user-data/
.async/perf/discovered/
.async/perf/pipeline/
.async/perf/debug/
```

### `.async/locks`

Use only through `@async/lock` for runtime leases.

Examples:

```txt
.async/locks/perf/run.lease.json
.async/locks/perf/pipeline.lease.json
.async/locks/perf/chrome.lease.json
```

### `.perf`

Use for measured run records and reports.

Examples:

```txt
.perf/runs/<run-id>/
.perf/runs/latest
.perf/baselines/main/
.perf/compare/<compare-id>/
```

## Disallowed paths

Do not create:

```txt
.perfloop/
.chrome-perf/
.perf-cache/
.cache/perf/
.tmp/perf/
.codex-perf/
.perf-lock
.async/perf.lock
async/lock/*.lock
```

## Git ignore recommendation

Use the template in:

```txt
templates/gitignore.perf.example
```

Recommended ignored paths:

```txt
.async/perf/cache/
.async/perf/tmp/
.async/perf/chrome-user-data/
.async/perf/discovered/
.async/perf/pipeline/
.async/perf/debug/
.async/locks/
.perf/runs/
.perf/compare/
```

Whether `.perf/baselines/` is ignored is project-specific. For stable perf baselines, committing compact baseline summaries can be useful. Do not commit raw traces unless intentionally needed.

## File ownership

`packages/perf` may create:

```txt
.perf/runs
.async/perf/cache
.async/perf/tmp
.async/perf/chrome-user-data
.async/perf/discovered
```

`async/pipeline` may create:

```txt
.async/perf/pipeline
.async/locks/perf/pipeline.lease.json
```

Neither should create random dot namespaces.

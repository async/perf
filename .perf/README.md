# `.perf`

This directory is for measured `perf` records and artifacts.

Use:

```txt
.perf/runs/<run-id>/
.perf/runs/latest
.perf/baselines/
.perf/compare/
```

Raw traces can be large. Most repos should ignore `.perf/runs/` and commit only compact baselines if needed.

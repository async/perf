# `async/pipeline` runtime integration

`perf` should not own the repair loop. Use `async/pipeline` runtime code for pipelines that run perf, gate budgets, call Codex, and compare results.

## Boundary

`perf` command responsibilities:

```txt
perf run
perf gate
perf packet
perf compare
```

`async/pipeline` responsibilities:

```txt
start orchestration
acquire an @async/lock lease if concurrent repair loops must be prevented
run tests/build if needed
run perf
read .perf/runs/latest/perf-summary.json
publish artifacts
call Codex or another agent if configured
rerun perf
compare runs
release the @async/lock lease
```

## Expected runtime style

Use actual `async/pipeline` runtime imports from the repo. The examples use this expected shape:

```ts
import { definePipeline, shell, readJson, writeJson, artifact, fail } from "@async/pipeline/runtime";
import { acquireLease } from "@async/lock";
```

If the real runtime names differ, adapt the import and helpers, but keep the orchestration in pipeline files rather than adding a `perf loop` command.

## Pipeline artifact rules

Pipeline state:

```txt
.async/perf/pipeline/
```

Run records:

```txt
.perf/runs/
```

Runtime leases:

```txt
.async/locks/perf/pipeline.lease.json
```

## Simple perf gate pipeline

See:

```txt
examples/pipelines/perf-gate.pipeline.ts
```

High-level behavior:

```txt
run perf
read summary
publish .perf/runs/latest
fail pipeline if budgets failed
```

## External repair loop pipeline

See:

```txt
examples/pipelines/perf-external-repair-loop.pipeline.ts
```

High-level behavior:

```txt
acquire @async/lock lease for domain `perf`, name `pipeline`
run baseline perf
if pass, stop
write packet path to pipeline output
call configured Codex command
run verification commands
run perf again
compare baseline/latest
stop on pass, regression, verification failure, or max iterations
release the lease
```

The important point: this belongs in `async/pipeline`, not in `packages/perf`.

## Recommended pipeline inputs

```ts
type PerfPipelineInputs = {
  scenario: string;
  maxIterations?: number;
  allowDirty?: boolean;
  codexCommand?: string;
  verificationCommands?: string[];
};
```

## Recommended pipeline outputs

```ts
type PerfPipelineOutputs = {
  passed: boolean;
  runPath: string;
  packetPath?: string;
  comparePath?: string;
  failedBudgetCount: number;
};
```

## Exit-code handling

`perf run` may exit `1` for budget failure. The pipeline should treat that as a valid measurement result, not a tool crash.

Pseudo-policy:

```txt
exit 0: perf succeeded and budgets passed
exit 1: perf succeeded and budgets failed
exit >=2: tool/runtime failure
```

## Why this split matters

Keeping the loop outside `perf` makes the CLI simpler and lets other orchestrators manage policy:

- how many iterations
- which agent command to use
- whether dirty Git state is allowed
- whether to revert regressions
- how to publish artifacts
- how to notify humans

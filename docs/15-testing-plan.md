# Testing plan

## Test categories

### Unit tests

Config:

- loads default `perf.config.mjs`
- supports `--config`
- rejects missing `app.baseUrl`
- rejects duplicate scenario names
- merges defaults

Scenarios:

- validates supported step types
- generates stable labels
- rejects unsupported selectors only at runtime, not config time

Paths:

- run records go under `.perf`
- cache/tmp/chrome user data go under `.async/perf`
- any lock paths follow `@async/lock` lease conventions under `.async/locks`

Budgets:

- pass when all metrics under limit
- fail when one metric exceeds limit
- budget failures include actual, limit, delta, scenario, step

Ranking:

- high blocking beats low blocking
- repeatable findings outrank one-offs
- regression penalty moves regression findings upward

Reports:

- Markdown report includes required sections
- Codex packet does not inline raw trace
- Codex packet includes repro command

### Fixture trace tests

Create small trace fixtures in:

```txt
packages/perf/test/fixtures/traces/
```

Fixtures:

```txt
long-task-basic.json
slow-click-with-layout.json
script-hotspot-with-source-map.json
missing-source-map.json
empty-trace.json
```

### Browser smoke tests

Use a tiny static fixture app:

```txt
packages/perf/test/fixtures/apps/basic/
```

Scenarios:

- goto page
- click button that blocks for 120ms
- analyzer reports long task and budget failure

### Integration tests

- run `perf run` against fixture app
- confirm artifacts exist
- confirm `perf-summary.json` is valid
- confirm exit code `1` on budget failure
- confirm exit code `0` when budgets pass

### Compare tests

- compare baseline and latest summaries
- detect improvement
- detect regression
- write compare Markdown and JSON

## CI notes

CI browser tests can be flaky. Keep them small and mark heavyweight trace tests separately.

Suggested scripts:

```json
{
  "scripts": {
    "test": "node --test",
    "test:perf-smoke": "node --test packages/perf/test/integration/*.test.mjs"
  }
}
```

## Golden files

Use golden files for Markdown reports sparingly. Markdown formatting changes should not make tests brittle. Prefer checking required sections and key content.

## What not to test

Do not assert exact Chrome trace event counts across Chrome versions. Assert normalized output behavior instead.

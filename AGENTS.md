# @async/perf Working Guide

## Package Conventions

- Use Node.js v24+.
- Keep package source ESM as `.js` because `packages/perf/package.json` declares `"type": "module"`.
- Keep `perf.config.mjs` as the user-facing config filename.
- Use explicit `.js` import extensions in package source.
- Prefer `pnpm` for dependency installation and lockfile updates.

## Product Boundary

- `perf` owns measurement, trace capture, trace analysis, budget gates, reports, and fix packet files.
- External orchestration owns repeated repair loops, source edits, verification retries, and stop policy.
- Do not add a `perf loop` command unless a later architecture decision changes that boundary.

## Path Policy

- Measured run records belong under `.perf/`.
- Ignored tool state belongs under `.async/perf/`.
- If `perf` or an example needs locking, use `@async/lock` rather than ad hoc lock files.
- Runtime leases should use the `@async/lock` default local lease path under `.async/locks/perf/`.
- Keep generated run records, temporary files, leases, and browser profile data out of commits.

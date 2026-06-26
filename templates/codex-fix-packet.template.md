# Codex perf fix packet

## Objective

Fix the measured performance failure in `{{scenario}}`.

Make the smallest behavior-preserving source change that brings the scenario under budget.

## Repro

```bash
node ./packages/perf/bin/perf.js run --scenario {{scenario}}
```

## Budgets

{{budgets}}

## Current failure

Scenario: `{{scenario}}`
Step: `{{step}}`
Selector: `{{selector}}`

Measured:

{{measurements}}

## Top findings

{{findings}}

## Top source locations

{{sourceLocations}}

## Likely cause

{{likelyCause}}

## Fix direction

{{fixDirection}}

## Constraints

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

## Verification

```bash
npm test
npm run build
node ./packages/perf/bin/perf.js run --scenario {{scenario}}
```

## Artifacts

- Raw trace: `{{tracePath}}`
- Findings: `{{findingsPath}}`
- Report: `{{reportPath}}`

import { promises as fsPromises } from "node:fs";

export async function writeCodexPacket({ outputPath, findings }) {
  const topFinding = findings.findings?.[0];
  const budgetLines = findings.budgetFailures.map((failure) => {
    return `- ${failure.budget}: actual ${failure.actual}ms, limit ${failure.limit}ms, delta ${failure.delta}ms`;
  });

  const sourceLines = (topFinding?.topSourceLocations || []).map((location, index) => {
    return `${index + 1}. \`${location.file}:${location.line}:${location.column}\` ${location.functionName || ""} self=${location.selfTimeMs || 0}ms total=${location.totalTimeMs || 0}ms`;
  });

  const markdown = `# Codex perf fix packet

## Objective

Fix the measured performance failure in \`${findings.scenario}\`.

Make the smallest behavior-preserving source change that brings the scenario under budget.

## Repro

\`\`\`bash
node ./packages/perf/bin/perf.js run --scenario ${findings.scenario}
\`\`\`

## Budgets

${budgetLines.join("\n") || "No budget failures."}

## Current failure

Scenario: \`${findings.scenario}\`
Step: \`${topFinding?.step || "unknown"}\`
Selector: \`${topFinding?.selector || "unknown"}\`

Measured:

- Duration: ${topFinding?.durationMs ?? "unknown"}ms
- Blocking: ${topFinding?.blockingMs ?? "unknown"}ms

## Top findings

${(findings.findings || []).slice(0, 5).map((finding, index) => `${index + 1}. ${finding.kind} / ${finding.severity}: ${finding.likelyCause || "No likely cause available."}`).join("\n")}

## Top source locations

${sourceLines.join("\n") || "Source locations unavailable."}

## Likely cause

${topFinding?.likelyCause || "Unknown. Inspect the findings JSON and raw trace if needed."}

## Fix direction

${topFinding?.suggestedFixDirection || "Make a small targeted change and rerun perf."}

## Constraints

- Use Node.js v24+ compatible APIs.
- Use ESM.
- Use async/await.
- Prefix Node core imports with \`node:\`.
- Do not use dotenv; callers can add \`node --env-file=.env\` when a project provides one.
- Do not add Express.
- Do not add Axios.
- Do not add Python or Java.
- Keep behavior unchanged.
- Prefer small, targeted changes.

## Verification

\`\`\`bash
npm test
npm run build
node ./packages/perf/bin/perf.js run --scenario ${findings.scenario}
\`\`\`

## Artifacts

- Raw trace: \`${findings.artifacts?.tracePath || "trace.json"}\`
- Findings: \`${findings.artifacts?.findingsPath || "perf-findings.json"}\`
- Report: \`${findings.artifacts?.reportPath || "perf-report.md"}\`
`;

  await fsPromises.writeFile(outputPath, markdown, "utf8");

  return {
    outputPath
  };
}

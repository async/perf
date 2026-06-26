import assert from "node:assert/strict";
import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { evaluateBudgets } from "../src/analyzer/budgets.js";
import { writeCodexPacket } from "../src/reports/write-codex-packet.js";
import {
  asyncPerfDir,
  asyncLocksDir,
  getAsyncPerfCacheDir,
  getChromeUserDataDir,
  getPerfRunLeasePath,
  getScenarioDir,
  perfRecordsDir
} from "../src/util/paths.js";

test("path helpers keep records, state, and leases in their namespaces", () => {
  assert.equal(perfRecordsDir, ".perf");
  assert.equal(asyncPerfDir, ".async/perf");
  assert.equal(asyncLocksDir, ".async/locks");
  assert.equal(getScenarioDir("run-1", "scenario-a"), ".perf/runs/run-1/scenario-a");
  assert.equal(getAsyncPerfCacheDir(), ".async/perf/cache");
  assert.equal(getChromeUserDataDir(), ".async/perf/chrome-user-data");
  assert.equal(getPerfRunLeasePath(), ".async/locks/perf/run.lease.json");
});

test("evaluateBudgets reports explicit failures", () => {
  const result = evaluateBudgets({
    budgets: {
      maxInteractionMs: 200,
      maxLayoutMsPerAction: 50,
      maxLongTaskMs: 100,
      maxScriptMsPerAction: 150,
      maxTotalBlockingMsPerScenario: 300
    },
    scenario: "dashboard-hot-path",
    summary: {
      maxLayoutMsPerAction: 25,
      maxLongTaskMs: 180,
      maxScriptMsPerAction: 175,
      totalBlockingMs: 350,
      worstInteractionMs: 210,
      worstInteractionStep: "click-first-project"
    }
  });

  assert.equal(result.passed, false);
  assert.deepEqual(
    result.failures.map((failure) => failure.budget),
    [
      "maxLongTaskMs",
      "maxTotalBlockingMsPerScenario",
      "maxInteractionMs",
      "maxScriptMsPerAction"
    ]
  );
  assert.equal(result.failures[2].step, "click-first-project");
});

test("writeCodexPacket writes compact repro and artifact references", async () => {
  const dir = await mkdtemp(join(tmpdir(), "async-perf-packet-"));
  const outputPath = join(dir, "codex-fix-packet.md");

  await writeCodexPacket({
    outputPath,
    findings: {
      artifacts: {
        findingsPath: ".perf/runs/latest/dashboard/perf-findings.json",
        reportPath: ".perf/runs/latest/dashboard/perf-report.md",
        tracePath: ".perf/runs/latest/dashboard/trace.json"
      },
      budgetFailures: [
        {
          actual: 240,
          budget: "maxInteractionMs",
          delta: 40,
          limit: 200
        }
      ],
      findings: [
        {
          blockingMs: 190,
          durationMs: 240,
          kind: "slow-interaction",
          likelyCause: "Synchronous work in click handler.",
          selector: "#open",
          severity: "high",
          step: "click-open",
          suggestedFixDirection: "Move non-visible work after first paint.",
          topSourceLocations: [
            {
              column: 5,
              file: "src/dashboard.js",
              functionName: "openDashboard",
              line: 42,
              selfTimeMs: 90,
              totalTimeMs: 140
            }
          ]
        }
      ],
      scenario: "dashboard"
    }
  });

  const markdown = await readFile(outputPath, "utf8");

  assert.match(markdown, /maxInteractionMs/);
  assert.match(markdown, /src\/dashboard\.js:42:5/);
  assert.doesNotMatch(markdown, /traceEvents/);
});

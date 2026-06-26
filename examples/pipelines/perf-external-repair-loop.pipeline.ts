import { definePipeline, shell, readJson, writeJson, artifact, fail } from "@async/pipeline/runtime";
import { acquireLease } from "@async/lock";

export default definePipeline({
  id: "perf.external-repair-loop",
  description: "External perf repair loop using async/pipeline. perf itself does not own the loop.",
  inputs: {
    scenario: {
      type: "string",
      default: "dashboard-hot-path"
    },
    maxIterations: {
      type: "number",
      default: 3
    },
    codexCommand: {
      type: "string",
      default: "codex exec --full-auto"
    },
    verificationCommands: {
      type: "array",
      default: ["npm test", "npm run build"]
    }
  },
  async run(ctx) {
    const scenario = ctx.inputs.scenario;
    const maxIterations = ctx.inputs.maxIterations;
    const statePath = ".async/perf/pipeline/external-repair-loop-state.json";
    let lease: Awaited<ReturnType<typeof acquireLease>> | null = null;

    await shell(ctx, {
      command: "mkdir",
      args: ["-p", ".async/perf/pipeline"],
      cwd: ctx.workspace.root
    });

    lease = await acquireLease({
      cwd: ctx.workspace.root,
      domain: "perf",
      name: "pipeline",
      resource: ".perf/runs and .async/perf/pipeline",
      reason: "Prevent concurrent perf repair loops",
      owner: {
        package: "@async/perf",
        tool: "@async/pipeline",
        command: "perf.external-repair-loop"
      },
      ttlMs: 24 * 60 * 60 * 1000,
      heartbeat: {
        intervalMs: 30_000,
        staleAfterMs: 120_000
      }
    });

    try {
      let previousRunPath = null;

      for (let iteration = 1; iteration <= maxIterations; iteration += 1) {
        const runResult = await shell(ctx, {
          command: "node",
          args: [
            "./packages/perf/bin/perf.js",
            "run",
            "--scenario",
            scenario,
            "--json"
          ],
          cwd: ctx.workspace.root,
          allowFailure: true
        });

        if (runResult.exitCode >= 2) {
          await fail(ctx, `perf run failed with exit code ${runResult.exitCode}`);
        }

        const summary = await readJson(ctx, ".perf/runs/latest/perf-summary.json");
        const scenarioSummary = summary.scenarios.find((item) => item.name === scenario);

        await artifact(ctx, {
          name: `perf-run-${iteration}`,
          path: ".perf/runs/latest"
        });

        await writeJson(ctx, statePath, {
          iteration,
          scenario,
          passed: summary.passed,
          latestRunPath: ".perf/runs/latest",
          previousRunPath,
          packetPath: scenarioSummary?.packetPath
        });

        if (summary.passed) {
          return {
            passed: true,
            iteration,
            runPath: ".perf/runs/latest"
          };
        }

        if (!scenarioSummary?.packetPath) {
          await fail(ctx, `No Codex packet generated for ${scenario}`);
        }

        const packetPath = scenarioSummary.packetPath;
        const escapedPacketPath = packetPath.replaceAll("'", "'\\''");
        const escapedCommand = String(ctx.inputs.codexCommand).replaceAll("'", "'\\''");

        await shell(ctx, {
          command: "sh",
          args: ["-lc", `PERF_PACKET='${escapedPacketPath}' ${escapedCommand} "$(cat '${escapedPacketPath}')"`],
          cwd: ctx.workspace.root
        });

        for (const command of ctx.inputs.verificationCommands) {
          await shell(ctx, {
            command: "sh",
            args: ["-lc", command],
            cwd: ctx.workspace.root
          });
        }

        if (previousRunPath) {
          await shell(ctx, {
            command: "node",
            args: [
              "./packages/perf/bin/perf.js",
              "compare",
              "--base",
              previousRunPath,
              "--target",
              ".perf/runs/latest",
              "--scenario",
              scenario
            ],
            cwd: ctx.workspace.root,
            allowFailure: true
          });
        }

        previousRunPath = ".perf/runs/latest";
      }

      await fail(ctx, `Perf budgets did not pass within ${maxIterations} iterations`);
    } finally {
      if (lease) {
        await lease.release({ summary: "perf external repair loop finished" });
      }
    }
  }
});

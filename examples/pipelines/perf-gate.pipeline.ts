import { definePipeline, shell, readJson, artifact, fail } from "@async/pipeline/runtime";

export default definePipeline({
  id: "perf.gate",
  description: "Run a perf scenario and fail if budgets fail.",
  inputs: {
    scenario: {
      type: "string",
      default: "dashboard-hot-path"
    }
  },
  async run(ctx) {
    const scenario = ctx.inputs.scenario;

    const result = await shell(ctx, {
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

    if (result.exitCode >= 2) {
      await fail(ctx, `perf failed with exit code ${result.exitCode}`);
    }

    const summary = await readJson(ctx, ".perf/runs/latest/perf-summary.json");

    await artifact(ctx, {
      name: "perf-latest-run",
      path: ".perf/runs/latest"
    });

    if (!summary.passed) {
      await fail(ctx, `Perf budgets failed for ${scenario}`);
    }

    return {
      passed: true,
      runPath: ".perf/runs/latest"
    };
  }
});

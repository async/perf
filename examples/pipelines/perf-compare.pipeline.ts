import { definePipeline, shell, artifact, fail } from "@async/pipeline/runtime";

export default definePipeline({
  id: "perf.compare",
  description: "Compare two perf runs.",
  inputs: {
    base: { type: "string" },
    target: { type: "string", default: ".perf/runs/latest" },
    scenario: { type: "string", default: "dashboard-hot-path" }
  },
  async run(ctx) {
    const result = await shell(ctx, {
      command: "node",
      args: [
        "./packages/perf/bin/perf.js",
        "compare",
        "--base",
        ctx.inputs.base,
        "--target",
        ctx.inputs.target,
        "--scenario",
        ctx.inputs.scenario
      ],
      cwd: ctx.workspace.root,
      allowFailure: true
    });

    if (result.exitCode !== 0) {
      await fail(ctx, `perf compare failed with exit code ${result.exitCode}`);
    }

    await artifact(ctx, {
      name: "perf-compare",
      path: ".perf/compare"
    });

    return {
      compared: true
    };
  }
});

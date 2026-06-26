import { loadConfig } from "../config/load-config.js";
import { runTraceOnly } from "../commands/run.js";

const exitCodes = {
  ok: 0,
  budgetFailure: 1,
  invalidArgs: 2,
  appFailure: 3,
  traceFailure: 4,
  scenarioFailure: 5,
  analysisFailure: 6,
  compareFailure: 7,
  lockConflict: 8
};

export async function main(argv) {
  const [command, ...args] = argv;

  try {
    switch (command) {
      case "init":
        return await notImplemented(command);
      case "list-scenarios":
        return await listScenarios(args);
      case "run":
        return await run(args);
      case "analyze":
      case "gate":
      case "packet":
      case "compare":
      case "report":
        return await notImplemented(command);
      case undefined:
      case "help":
      case "--help":
      case "-h":
        printHelp();
        return;
      default:
        console.error(`Unknown command: ${command}`);
        process.exitCode = exitCodes.invalidArgs;
    }
  } catch (error) {
    console.error(error?.stack || error?.message || String(error));
    process.exitCode = error?.exitCode || exitCodes.analysisFailure;
  }
}

async function listScenarios(args) {
  const configPath = getFlagValue(args, "--config") || "perf.config.mjs";
  const json = args.includes("--json");
  const config = await loadConfig({ configPath });
  const scenarios = config.scenarios.map((scenario) => ({
    name: scenario.name,
    description: scenario.description || "",
    stepCount: scenario.steps.length
  }));

  if (json) {
    console.log(JSON.stringify({ scenarios }, null, 2));
    return;
  }

  for (const scenario of scenarios) {
    console.log(`${scenario.name}\t${scenario.stepCount} steps\t${scenario.description}`);
  }
}

async function run(args) {
  if (!args.includes("--trace-only")) {
    console.error("Only perf run --trace-only is implemented in this slice.");
    process.exitCode = exitCodes.invalidArgs;
    return;
  }

  const configPath = getFlagValue(args, "--config") || "perf.config.mjs";
  const scenarioName = getFlagValue(args, "--scenario");
  const runId = getFlagValue(args, "--run-id");
  const outputPath = getFlagValue(args, "--output");
  const json = args.includes("--json");
  const all = args.includes("--all");
  const headless = args.includes("--headless") ? true : args.includes("--headed") ? false : undefined;

  if (!scenarioName && !all) {
    console.error("perf run --trace-only requires --scenario <name> or --all.");
    process.exitCode = exitCodes.invalidArgs;
    return;
  }

  const result = await runTraceOnly({
    all,
    configPath,
    headless,
    outputPath,
    runId,
    scenarioName
  });

  if (json) {
    console.log(JSON.stringify(result, null, 2));
    return;
  }

  console.error(`Trace-only run written to ${result.runPath}`);
}

async function notImplemented(command) {
  console.error(`Command not implemented yet: ${command}`);
  process.exitCode = exitCodes.invalidArgs;
}

function getFlagValue(args, name) {
  const index = args.indexOf(name);

  if (index === -1) {
    return undefined;
  }

  return args[index + 1];
}

function printHelp() {
  console.log(`perf

Commands:
  init
  list-scenarios
  run
  analyze
  gate
  packet
  compare
  report

Development:
  node ./packages/perf/bin/perf.js list-scenarios
`);
}

import { promises as fsPromises } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { loadConfig } from "../config/load-config.js";
import { waitForReadyUrl } from "../app/wait-for-ready-url.js";
import { launchBrowserSession } from "../browser/launch-browser.js";
import { getInjectedObserversScript } from "../browser/injected-observers.js";
import { runScenario } from "../browser/run-scenario.js";
import { startTracing, stopTracing } from "../browser/cdp-tracing.js";
import { getRunDir, getRunsDir } from "../util/paths.js";

export async function runTraceOnly({
  all = false,
  configPath = "perf.config.mjs",
  headless,
  outputPath,
  runId,
  scenarioName
} = {}) {
  const config = await loadConfig({ configPath });
  const selectedScenarios = selectScenarios({ all, config, scenarioName });
  const effectiveRunId = runId || createRunId();
  const runPath = outputPath || getRunDir(effectiveRunId);
  const absoluteRunPath = resolve(process.cwd(), runPath);
  const browserConfig = {
    ...config.browser,
    headless: headless ?? config.browser?.headless ?? true
  };

  await fsPromises.mkdir(absoluteRunPath, { recursive: true });
  await waitForReadyUrl({
    timeoutMs: config.app.readinessTimeoutMs,
    url: config.app.readyUrl
  });

  const runStartedAt = new Date().toISOString();
  const scenarioResults = [];
  let session;

  try {
    session = await launchBrowserSession(browserConfig);
    await session.context.addInitScript(getInjectedObserversScript());

    for (const scenario of selectedScenarios) {
      const scenarioResult = await runTraceOnlyScenario({
        browserConfig,
        config,
        runId: effectiveRunId,
        runPath: absoluteRunPath,
        scenario,
        session
      });
      scenarioResults.push(scenarioResult);
    }
  } finally {
    if (session) {
      await session.close();
    }
  }

  const runEndedAt = new Date().toISOString();
  const runMeta = {
    version: 1,
    configPath,
    runId: effectiveRunId,
    startedAt: runStartedAt,
    endedAt: runEndedAt,
    traceOnly: true,
    scenarios: scenarioResults.map((scenario) => scenario.name)
  };
  const runMetaPath = join(absoluteRunPath, "run-meta.json");
  await writeJson(runMetaPath, runMeta);

  const summary = {
    version: 1,
    runId: effectiveRunId,
    passed: true,
    traceOnly: true,
    scenarioCount: scenarioResults.length,
    failedScenarioCount: 0,
    scenarios: scenarioResults.map((scenario) => ({
      name: scenario.name,
      passed: true,
      traceOnly: true,
      artifactDir: scenario.artifactDir,
      tracePath: scenario.tracePath,
      traceMetaPath: scenario.traceMetaPath,
      summaryPath: "",
      reportPath: "",
      packetPath: "",
      budgetFailureCount: 0
    }))
  };
  const summaryPath = join(absoluteRunPath, "perf-summary.json");
  await writeJson(summaryPath, summary);

  if (!outputPath) {
    await updateLatestRun({ runPath: absoluteRunPath });
  }

  return {
    ok: true,
    passed: true,
    traceOnly: true,
    runId: effectiveRunId,
    runPath: toDisplayPath(absoluteRunPath),
    runMetaPath: toDisplayPath(runMetaPath),
    summaryPath: toDisplayPath(summaryPath),
    scenarios: scenarioResults.map((scenario) => ({
      name: scenario.name,
      tracePath: scenario.tracePath,
      traceMetaPath: scenario.traceMetaPath
    }))
  };
}

async function runTraceOnlyScenario({ browserConfig, config, runId, runPath, scenario, session }) {
  const scenarioDir = join(runPath, scenario.name);
  const tracePath = join(scenarioDir, "trace.json");
  const traceMetaPath = join(scenarioDir, "trace-meta.json");
  const consolePath = join(scenarioDir, "browser-console.json");
  const longTasksPath = join(scenarioDir, "long-tasks.json");
  const eventTimingPath = join(scenarioDir, "event-timing.json");
  const layoutShiftsPath = join(scenarioDir, "layout-shifts.json");
  const userTimingPath = join(scenarioDir, "user-timing.json");
  const beforeMetricsPath = join(scenarioDir, "performance-metrics-before.json");
  const afterMetricsPath = join(scenarioDir, "performance-metrics-after.json");
  const consoleMessages = [];

  await fsPromises.mkdir(scenarioDir, { recursive: true });
  session.page.on("console", (message) => {
    consoleMessages.push({
      location: message.location(),
      text: message.text(),
      type: message.type()
    });
  });

  const startedAt = new Date().toISOString();
  const beforeMetrics = await getPerformanceMetrics(session.client);
  await writeJson(beforeMetricsPath, beforeMetrics);

  await startTracing(session.client, config.tracing);
  const scenarioRun = await runScenario({ config, page: session.page, scenario });
  const traceResult = await stopTracing(session.client, tracePath);
  const afterMetrics = await getPerformanceMetrics(session.client);
  const observerSnapshot = await collectObserverSnapshot(session.page);
  const endedAt = new Date().toISOString();

  await writeJson(afterMetricsPath, afterMetrics);
  await writeJson(consolePath, consoleMessages);
  await writeJson(longTasksPath, observerSnapshot.longTasks || []);
  await writeJson(eventTimingPath, observerSnapshot.events || []);
  await writeJson(layoutShiftsPath, observerSnapshot.layoutShifts || []);
  await writeJson(userTimingPath, {
    marks: observerSnapshot.marks || [],
    measures: observerSnapshot.measures || []
  });

  const traceMeta = {
    version: 1,
    browser: {
      channel: browserConfig.channel,
      headless: browserConfig.headless
    },
    tracing: {
      categories: config.tracing?.categories || [],
      streamFormat: "json",
      transferMode: "ReturnAsStream"
    },
    runId,
    scenario: scenario.name,
    startedAt,
    endedAt,
    traceBytes: traceResult.byteLength,
    actions: scenarioRun.actionResults,
    artifacts: {
      browserConsolePath: toDisplayPath(consolePath),
      eventTimingPath: toDisplayPath(eventTimingPath),
      layoutShiftsPath: toDisplayPath(layoutShiftsPath),
      longTasksPath: toDisplayPath(longTasksPath),
      performanceMetricsAfterPath: toDisplayPath(afterMetricsPath),
      performanceMetricsBeforePath: toDisplayPath(beforeMetricsPath),
      tracePath: toDisplayPath(tracePath),
      userTimingPath: toDisplayPath(userTimingPath)
    }
  };
  await writeJson(traceMetaPath, traceMeta);

  return {
    artifactDir: toDisplayPath(scenarioDir),
    name: scenario.name,
    traceMetaPath: toDisplayPath(traceMetaPath),
    tracePath: toDisplayPath(tracePath)
  };
}

function selectScenarios({ all, config, scenarioName }) {
  if (all) {
    return config.scenarios;
  }

  const scenario = config.scenarios.find((item) => item.name === scenarioName);

  if (!scenario) {
    throw new PerfScenarioError(`Unknown scenario: ${scenarioName}`);
  }

  return [scenario];
}

async function getPerformanceMetrics(client) {
  try {
    const result = await client.send("Performance.getMetrics");
    return result.metrics || [];
  } catch {
    return [];
  }
}

async function collectObserverSnapshot(page) {
  return await page.evaluate(() => {
    if (typeof window.__ASYNC_PERF_SNAPSHOT__ !== "function") {
      return {};
    }

    return window.__ASYNC_PERF_SNAPSHOT__();
  });
}

async function updateLatestRun({ runPath }) {
  const runsDir = resolve(process.cwd(), getRunsDir());
  const latestPath = join(runsDir, "latest");

  try {
    await fsPromises.mkdir(runsDir, { recursive: true });
    await fsPromises.rm(latestPath, { force: true, recursive: true });
    await fsPromises.symlink(basename(runPath), latestPath, "dir");
  } catch {
    await writeJson(join(runsDir, "latest.json"), {
      runPath: toDisplayPath(runPath)
    });
  }
}

function createRunId(date = new Date()) {
  return date.toISOString().replaceAll(":", "-");
}

async function writeJson(path, value) {
  await fsPromises.mkdir(dirname(path), { recursive: true });
  await fsPromises.writeFile(path, `${JSON.stringify(value, null, 2)}\n`, "utf8");
}

function toDisplayPath(path) {
  const relative = path.startsWith(process.cwd()) ? path.slice(process.cwd().length + 1) : path;
  return relative || ".";
}

export class PerfScenarioError extends Error {
  constructor(message) {
    super(message);
    this.name = "PerfScenarioError";
    this.code = "PERF_SCENARIO_ERROR";
    this.exitCode = 5;
  }
}

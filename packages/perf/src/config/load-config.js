import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { defaultConfig } from "./defaults.js";

export async function loadConfig({ configPath = "perf.config.mjs" } = {}) {
  const absolutePath = resolve(process.cwd(), configPath);
  let imported;

  try {
    imported = await import(pathToFileURL(absolutePath).href);
  } catch (error) {
    throw new PerfConfigError(`Unable to load config file: ${configPath}. ${error.message}`);
  }

  const userConfig = imported.default || imported.config;

  if (!userConfig) {
    throw new PerfConfigError(`Config file must export default config: ${configPath}`);
  }

  const config = mergeConfig(defaultConfig, userConfig);
  validateConfig(config);
  return config;
}

function mergeConfig(base, override) {
  return {
    ...base,
    ...override,
    app: {
      ...base.app,
      ...override.app
    },
    browser: {
      ...base.browser,
      ...override.browser,
      viewport: {
        ...base.browser?.viewport,
        ...override.browser?.viewport
      }
    },
    tracing: {
      ...base.tracing,
      ...override.tracing
    },
    pacing: {
      ...base.pacing,
      ...override.pacing
    },
    budgets: {
      ...base.budgets,
      ...override.budgets
    },
    reports: {
      ...base.reports,
      ...override.reports
    },
    scenarios: override.scenarios || []
  };
}

function validateConfig(config) {
  if (!config.app?.baseUrl) {
    throw new PerfConfigError("Missing required config: app.baseUrl");
  }

  if (!config.app?.readyUrl) {
    throw new PerfConfigError("Missing required config: app.readyUrl");
  }

  if (!Array.isArray(config.scenarios) || config.scenarios.length === 0) {
    throw new PerfConfigError("Config must include at least one scenario");
  }

  const names = new Set();

  for (const scenario of config.scenarios) {
    if (!scenario.name) {
      throw new PerfConfigError("Every scenario must have a name");
    }

    if (names.has(scenario.name)) {
      throw new PerfConfigError(`Duplicate scenario name: ${scenario.name}`);
    }

    names.add(scenario.name);

    if (!Array.isArray(scenario.steps) || scenario.steps.length === 0) {
      throw new PerfConfigError(`Scenario must have at least one step: ${scenario.name}`);
    }
  }
}

export class PerfConfigError extends Error {
  constructor(message) {
    super(message);
    this.name = "PerfConfigError";
    this.code = "PERF_CONFIG_ERROR";
    this.exitCode = 2;
  }
}

export const defaultConfig = {
  browser: {
    channel: "chrome",
    headless: false,
    viewport: {
      width: 1440,
      height: 1000
    },
    deviceScaleFactor: 1,
    locale: "en-US",
    timezoneId: "America/Los_Angeles",
    userDataDir: ".async/perf/chrome-user-data"
  },
  tracing: {
    screenshots: false,
    cpuProfile: true,
    sourceMaps: true,
    userTiming: true,
    network: true,
    layoutPaint: true,
    memory: false,
    categories: []
  },
  pacing: {
    mode: "as-fast-as-stable",
    afterActionFrames: 2,
    actionTimeoutMs: 5000,
    settleTimeoutMs: 1000
  },
  budgets: {
    maxLongTaskMs: 100,
    maxBlockingMsPerAction: 100,
    maxTotalBlockingMsPerScenario: 300,
    maxInteractionMs: 200,
    maxLayoutMsPerAction: 50,
    maxScriptMsPerAction: 150,
    maxRouteTransitionMs: 250,
    maxRegressionPercent: 10
  },
  reports: {
    writeCodexPacket: true,
    writeMarkdownReport: true,
    includeRawTracePath: true,
    includeTopSourceLocations: true
  }
};

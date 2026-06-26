export default {
  app: {
    name: "my-app",
    baseUrl: "http://localhost:5173",
    readyUrl: "http://localhost:5173",
    startCommand: "npm run dev",
    reuseExistingServer: true,
    readinessTimeoutMs: 30000
  },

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

  scenarios: [
    {
      name: "dashboard-hot-path",
      description: "Open dashboard, select first project, and switch detail tabs.",
      warmup: 1,
      repeat: 3,
      steps: [
        { type: "goto", path: "/", label: "goto-root" },
        { type: "click", selector: "[data-testid='nav-dashboard']", label: "click-dashboard-nav" },
        { type: "click", selector: "[data-testid='project-row']:first-of-type", label: "click-first-project" },
        { type: "click", selector: "[data-testid='details-tab-activity']", label: "click-activity-tab" },
        { type: "click", selector: "[data-testid='details-tab-settings']", label: "click-settings-tab" }
      ]
    }
  ],

  explore: {
    enabled: false,
    maxDepth: 3,
    maxClicks: 50,
    includeSelectors: [
      "a[href]",
      "button",
      "[role='button']",
      "[data-testid]",
      "[data-perf]"
    ],
    excludeTextPatterns: [
      "delete",
      "remove",
      "logout",
      "sign out",
      "purchase",
      "payment"
    ],
    resetBetweenClicks: true
  },

  reports: {
    writeCodexPacket: true,
    writeMarkdownReport: true,
    includeRawTracePath: true,
    includeTopSourceLocations: true
  },

  verification: {
    testCommands: [
      "npm test",
      "npm run build"
    ]
  }
};

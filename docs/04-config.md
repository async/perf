# Config spec

Default file:

```txt
perf.config.mjs
```

The config should be ESM.

## Minimal config

```js
export default {
  app: {
    baseUrl: "http://localhost:5173",
    readyUrl: "http://localhost:5173",
    startCommand: "npm run dev",
    reuseExistingServer: true
  },
  scenarios: [
    {
      name: "dashboard-hot-path",
      steps: [
        { type: "goto", path: "/" },
        { type: "click", selector: "[data-testid='nav-dashboard']" }
      ]
    }
  ]
};
```

## Full config shape

```js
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

  scenarios: [],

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
```

## Defaults

If omitted:

```js
export const defaults = {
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
  }
};
```

## Validation rules

Required:

```txt
app.baseUrl
app.readyUrl
scenarios[].name
scenarios[].steps
```

Scenario names must be unique.

Selectors should be treated as user input. If a selector fails, the scenario should fail with a clear message that includes:

```txt
scenario name
step index
step label if present
selector
current URL
screenshot path if screenshots are enabled
```

## Path normalization

Any ignored tool state should normalize under `.async/perf`.

Any run output should normalize under `.perf`.

Do not allow accidental writes outside the workspace unless the user passes an explicit absolute output path.

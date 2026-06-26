import assert from "node:assert/strict";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { loadConfig, PerfConfigError } from "../src/config/load-config.js";

test("loadConfig merges defaults and loads scenarios", async () => {
  const configPath = await writeTempConfig(`
export default {
  app: {
    baseUrl: "http://127.0.0.1:5173",
    readyUrl: "http://127.0.0.1:5173"
  },
  scenarios: [
    {
      name: "dashboard-hot-path",
      steps: [{ type: "goto", path: "/" }]
    }
  ]
};
`);

  const config = await loadConfig({ configPath });

  assert.equal(config.browser.viewport.width, 1440);
  assert.equal(config.budgets.maxLongTaskMs, 100);
  assert.equal(config.scenarios[0].name, "dashboard-hot-path");
});

test("loadConfig rejects missing app.baseUrl", async () => {
  const configPath = await writeTempConfig(`
export default {
  app: { readyUrl: "http://127.0.0.1:5173" },
  scenarios: [{ name: "broken", steps: [{ type: "goto", path: "/" }] }]
};
`);

  await assert.rejects(
    () => loadConfig({ configPath }),
    (error) => error instanceof PerfConfigError && error.message.includes("app.baseUrl")
  );
});

test("loadConfig rejects duplicate scenario names", async () => {
  const configPath = await writeTempConfig(`
export default {
  app: {
    baseUrl: "http://127.0.0.1:5173",
    readyUrl: "http://127.0.0.1:5173"
  },
  scenarios: [
    { name: "duplicate", steps: [{ type: "goto", path: "/" }] },
    { name: "duplicate", steps: [{ type: "goto", path: "/" }] }
  ]
};
`);

  await assert.rejects(
    () => loadConfig({ configPath }),
    (error) => error instanceof PerfConfigError && error.message.includes("Duplicate scenario name")
  );
});

async function writeTempConfig(source) {
  const dir = await mkdtemp(join(tmpdir(), "async-perf-config-"));
  const configPath = join(dir, "perf.config.mjs");
  await writeFile(configPath, source, "utf8");
  return configPath;
}

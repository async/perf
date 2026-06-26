import assert from "node:assert/strict";
import { createServer } from "node:http";
import { mkdtemp, readFile, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawn, spawnSync } from "node:child_process";
import test from "node:test";

const packageRoot = fileURLToPath(new URL("..", import.meta.url));
const perfBin = join(packageRoot, "bin/perf.js");

test("list-scenarios prints JSON", async () => {
  const configPath = await writeConfig({
    baseUrl: "http://127.0.0.1:5173",
    readyUrl: "http://127.0.0.1:5173"
  });
  const result = runCli(["list-scenarios", "--config", configPath, "--json"]);

  assert.equal(result.status, 0);
  assert.deepEqual(JSON.parse(result.stdout), {
    scenarios: [
      {
        description: "",
        name: "blocking-click",
        stepCount: 3
      }
    ]
  });
});

test("missing config exits with invalid config code", () => {
  const result = runCli(["list-scenarios", "--config", "missing.config.mjs"]);

  assert.equal(result.status, 2);
  assert.match(result.stderr, /Cannot find module/);
});

test("unknown command exits with invalid args code", () => {
  const result = runCli(["unknown-command"]);

  assert.equal(result.status, 2);
  assert.match(result.stderr, /Unknown command/);
});

test("run --trace-only captures browser artifacts", async () => {
  const server = await startFixtureServer();
  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;
  const configPath = await writeConfig({ baseUrl, readyUrl: baseUrl });
  const outputDir = await mkdtemp(join(tmpdir(), "async-perf-run-"));
  const runPath = join(outputDir, "manual-run");

  try {
    const result = await runCliAsync([
      "run",
      "--trace-only",
      "--scenario",
      "blocking-click",
      "--config",
      configPath,
      "--output",
      runPath,
      "--json"
    ]);

    assert.equal(result.status, 0, result.stderr);
    const parsed = JSON.parse(result.stdout);

    assert.equal(parsed.ok, true);
    assert.equal(parsed.traceOnly, true);
    assert.equal(parsed.scenarios[0].name, "blocking-click");
    await assertFile(join(runPath, "blocking-click", "trace.json"));
    await assertFile(join(runPath, "blocking-click", "trace-meta.json"));
    await assertFile(join(runPath, "blocking-click", "long-tasks.json"));
    await assertFile(join(runPath, "perf-summary.json"));

    const traceMeta = JSON.parse(await readFile(join(runPath, "blocking-click", "trace-meta.json"), "utf8"));
    assert.equal(traceMeta.scenario, "blocking-click");
    assert.equal(traceMeta.actions.length, 3);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

function runCli(args) {
  return spawnSync(process.execPath, [perfBin, ...args], {
    cwd: packageRoot,
    encoding: "utf8"
  });
}

function runCliAsync(args) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [perfBin, ...args], {
      cwd: packageRoot,
      stdio: ["ignore", "pipe", "pipe"]
    });
    let stdout = "";
    let stderr = "";

    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");
    child.stdout.on("data", (chunk) => {
      stdout += chunk;
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk;
    });
    child.on("close", (status, signal) => {
      resolve({ signal, status, stderr, stdout });
    });
  });
}

async function writeConfig({ baseUrl, readyUrl }) {
  const dir = await mkdtemp(join(tmpdir(), "async-perf-cli-config-"));
  const configPath = join(dir, "perf.config.mjs");
  await writeFile(
    configPath,
    `export default {
  app: {
    baseUrl: ${JSON.stringify(baseUrl)},
    readyUrl: ${JSON.stringify(readyUrl)},
    readinessTimeoutMs: 5000,
    reuseExistingServer: true
  },
  browser: {
    channel: "chromium",
    headless: true,
    userDataDir: ""
  },
  scenarios: [
    {
      name: "blocking-click",
      steps: [
        { type: "goto", path: "/" },
        { type: "click", selector: "#block", label: "click-block" },
        { type: "waitForSelector", selector: "body[data-done='yes']", label: "wait-done" }
      ]
    }
  ]
};
`,
    "utf8"
  );
  return configPath;
}

async function startFixtureServer() {
  const fixturePath = join(packageRoot, "test/fixtures/apps/basic/index.html");
  const html = await readFile(fixturePath, "utf8");
  const server = createServer((request, response) => {
    response.writeHead(200, {
      "content-type": "text/html; charset=utf-8"
    });
    response.end(html);
  });

  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  return server;
}

async function assertFile(path) {
  const info = await stat(path);
  assert.equal(info.isFile(), true);
}

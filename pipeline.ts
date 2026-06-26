import { definePipeline, job, sh, task, trigger } from "@async/pipeline";

const packageInputs = [
  "packages/perf/bin/**/*.js",
  "packages/perf/src/**/*.js",
  "packages/perf/test/**/*.js",
  "packages/perf/test/fixtures/**/*",
  "packages/perf/README.md",
  "packages/perf/package.json",
  "pnpm-lock.yaml",
  "README.md",
  "SPEC.md",
  "docs/**/*.md",
  "examples/**/*.ts",
  "examples/**/*.mjs",
  "prompts/**/*.md",
  "schemas/**/*.json",
  "templates/**/*",
  "AGENTS.md",
  "MANIFEST.json",
  ".gitignore"
];

const pipelineInputs = [
  "pipeline.ts",
  "package.json",
  "pnpm-workspace.yaml",
  ".github/workflows/async-pipeline.yml",
  ".locks/pipeline/github-workflow.lock.json",
  ".locks/pipeline/tasks.lock.json"
];

export default definePipeline({
  name: "perf",
  cache: "file:local",

  triggers: {
    pr: trigger.github({ events: ["pull_request"] }),
    main: trigger.github({ events: ["push"], branches: ["main"] }),
    manual: trigger.manual()
  },

  sync: {
    github: {
      nodeVersion: 24,
      cache: false,
      dependencyCache: false,
      packagePreviews: false
    },
    tasks: {
      prefix: "pipeline",
      runners: ["package"],
      targets: "root",
      jobs: ["verify"],
      tasks: ["github.check", "sync.check", "playwright.install", "test", "pack"],
      scripts: {
        "github:check": "github check",
        "github:generate": "github generate",
        "sync:check": "sync check",
        "sync:generate": "sync generate",
        "verify:force": "run verify --force"
      }
    }
  },

  namedInputs: {
    package: packageInputs,
    pipeline: pipelineInputs
  },

  tasks: {
    test: task({
      description: "Run @async/perf unit and CLI tests.",
      dependsOn: ["playwright.install"],
      inputs: ["package"],
      cache: false,
      run: sh`pnpm --dir packages/perf test`
    }),

    "playwright.install": task({
      description: "Install the Chromium runtime required by Playwright-backed CLI tests.",
      inputs: ["packages/perf/package.json", "pnpm-lock.yaml"],
      cache: false,
      run: sh`pnpm --dir packages/perf exec playwright install chromium --with-deps`
    }),

    "sync.check": task({
      description: "Confirm generated package scripts and workflow match pipeline.ts.",
      inputs: ["pipeline"],
      cache: false,
      run: sh`pnpm async-pipeline sync check`
    }),

    "github.check": task({
      description: "Confirm the generated GitHub Actions bootloader matches pipeline.ts.",
      inputs: ["pipeline"],
      cache: false,
      run: sh`pnpm async-pipeline github check`
    }),

    pack: task({
      description: "Prove the @async/perf package can be packed from the workspace.",
      dependsOn: ["test", "sync.check", "github.check"],
      inputs: ["package"],
      cache: false,
      run: sh`npm --cache .async/npm-cache pack ./packages/perf --dry-run --json --ignore-scripts`
    })
  },

  jobs: {
    verify: job({
      target: "pack",
      trigger: ["pr", "main", "manual"]
    })
  }
});

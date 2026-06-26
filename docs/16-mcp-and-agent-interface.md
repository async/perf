# Optional MCP and agent interface

`perf` can expose an MCP server later, but the CLI should come first.

## CLI-first rule

Anything the MCP server can do should be possible through the CLI.

MCP tools can wrap:

```txt
perf.listScenarios
perf.runScenario
perf.getLatestSummary
perf.getFindings
perf.getCodexPacket
perf.compareRuns
```

## MCP tool shape

### `perf_run_scenario`

Input:

```json
{
  "scenario": "dashboard-hot-path",
  "configPath": "perf.config.mjs"
}
```

Output:

```json
{
  "passed": false,
  "runPath": ".perf/runs/2026-06-26T20-01-00Z",
  "summaryPath": ".perf/runs/2026-06-26T20-01-00Z/perf-summary.json",
  "packetPath": ".perf/runs/2026-06-26T20-01-00Z/dashboard-hot-path/codex-fix-packet.md"
}
```

### `perf_get_codex_packet`

Input:

```json
{
  "runPath": ".perf/runs/latest",
  "scenario": "dashboard-hot-path"
}
```

Output:

```json
{
  "packetPath": ".perf/runs/latest/dashboard-hot-path/codex-fix-packet.md",
  "text": "..."
}
```

## Agent guidance

Agents should read:

```txt
codex-fix-packet.md
perf-findings.json
perf-report.md
```

Agents should not read `trace.json` unless explicitly needed.

## Security notes

The MCP server should not expose arbitrary file reads by default. It should read only known perf artifacts unless explicitly configured otherwise.

import { join } from "node:path";

export const perfRecordsDir = ".perf";
export const asyncPerfDir = ".async/perf";
export const asyncLocksDir = ".async/locks";

export function getRunsDir() {
  return join(perfRecordsDir, "runs");
}

export function getRunDir(runId) {
  return join(getRunsDir(), runId);
}

export function getScenarioDir(runId, scenarioName) {
  return join(getRunDir(runId), scenarioName);
}

export function getAsyncPerfCacheDir() {
  return join(asyncPerfDir, "cache");
}

export function getAsyncPerfTmpDir() {
  return join(asyncPerfDir, "tmp");
}

export function getChromeUserDataDir() {
  return join(asyncPerfDir, "chrome-user-data");
}

export function getPerfRunLeasePath() {
  return join(asyncLocksDir, "perf", "run.lease.json");
}

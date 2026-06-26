export function evaluateBudgets({ summary, budgets, scenario }) {
  const failures = [];

  checkBudget(failures, {
    budget: "maxLongTaskMs",
    actual: summary.maxLongTaskMs,
    limit: budgets.maxLongTaskMs,
    scenario
  });

  checkBudget(failures, {
    budget: "maxTotalBlockingMsPerScenario",
    actual: summary.totalBlockingMs,
    limit: budgets.maxTotalBlockingMsPerScenario,
    scenario
  });

  checkBudget(failures, {
    budget: "maxInteractionMs",
    actual: summary.worstInteractionMs,
    limit: budgets.maxInteractionMs,
    scenario,
    step: summary.worstInteractionStep
  });

  checkBudget(failures, {
    budget: "maxLayoutMsPerAction",
    actual: summary.maxLayoutMsPerAction,
    limit: budgets.maxLayoutMsPerAction,
    scenario,
    step: summary.maxLayoutStep
  });

  checkBudget(failures, {
    budget: "maxScriptMsPerAction",
    actual: summary.maxScriptMsPerAction,
    limit: budgets.maxScriptMsPerAction,
    scenario,
    step: summary.maxScriptStep
  });

  return {
    passed: failures.length === 0,
    failures
  };
}

function checkBudget(failures, { budget, actual, limit, scenario, step }) {
  if (typeof actual !== "number" || typeof limit !== "number") {
    return;
  }

  if (actual <= limit) {
    return;
  }

  failures.push({
    budget,
    actual,
    limit,
    delta: actual - limit,
    scenario,
    step
  });
}

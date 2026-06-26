export async function runScenario({ page, config, scenario }) {
  const baseUrl = config.app.baseUrl.replace(/\/$/, "");
  const actionResults = [];

  for (const [index, step] of scenario.steps.entries()) {
    const label = step.label || createStepLabel(step, index);
    const actionId = `${scenario.name}:${label}`;

    await mark(page, `perf:action:start:${actionId}`);
    const startedAt = performance.now();

    await runStep({ page, baseUrl, step });

    await mark(page, `perf:action:end:${actionId}`);
    const measured = await measure(page, `perf:action:${actionId}`, `perf:action:start:${actionId}`, `perf:action:end:${actionId}`);
    await waitForPacing(page, config.pacing);

    actionResults.push({
      actionId,
      index,
      label,
      measured,
      type: step.type,
      durationMs: performance.now() - startedAt
    });
  }

  return {
    actionResults
  };
}

async function runStep({ page, baseUrl, step }) {
  switch (step.type) {
    case "goto":
      await page.goto(`${baseUrl}${step.path}`);
      return;
    case "click":
      await page.click(step.selector);
      return;
    case "fill":
      await page.fill(step.selector, step.value);
      return;
    case "press":
      await page.press(step.selector, step.key);
      return;
    case "hover":
      await page.hover(step.selector);
      return;
    case "waitForSelector":
      await page.waitForSelector(step.selector, { state: step.state || "visible" });
      return;
    case "waitForUrl":
      await page.waitForURL(new RegExp(step.pattern));
      return;
    case "evaluate":
      await page.evaluate(step.expression);
      return;
    default:
      throw new Error(`Unsupported perf step type: ${step.type}`);
  }
}

async function mark(page, name) {
  await page.evaluate((markName) => performance.mark(markName), name);
}

async function measure(page, name, startMark, endMark) {
  try {
    await page.evaluate(
      ({ measureName, startName, endName }) => performance.measure(measureName, startName, endName),
      { measureName: name, startName: startMark, endName: endMark }
    );
    return true;
  } catch (error) {
    if (error.message?.includes("does not exist")) {
      return false;
    }

    throw error;
  }
}

async function waitForPacing(page, pacing = {}) {
  const frames = pacing.afterActionFrames ?? 2;

  for (let index = 0; index < frames; index += 1) {
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => resolve())));
  }

  if (pacing.settleTimeoutMs) {
    await page.waitForTimeout(Math.min(pacing.settleTimeoutMs, 1000));
  }
}

export function createStepLabel(step, index) {
  const base = step.selector || step.path || step.key || step.type;
  const normalized = String(base).replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toLowerCase();
  return `${index + 1}-${step.type}-${normalized || "root"}`;
}

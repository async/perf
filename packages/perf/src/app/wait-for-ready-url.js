export async function waitForReadyUrl({ timeoutMs = 30000, url } = {}) {
  if (!url) {
    throw new PerfAppError("Missing app.readyUrl");
  }

  const deadline = Date.now() + timeoutMs;
  let lastError;

  while (Date.now() < deadline) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), Math.min(1000, Math.max(1, deadline - Date.now())));

    try {
      const response = await fetch(url, {
        redirect: "manual",
        signal: controller.signal
      });

      if (response.status < 500) {
        return { status: response.status, url };
      }
    } catch (error) {
      lastError = error;
    } finally {
      clearTimeout(timeout);
    }

    await new Promise((resolve) => setTimeout(resolve, 250));
  }

  const suffix = lastError ? ` Last error: ${lastError.message}` : "";
  throw new PerfAppError(`Timed out waiting for ready URL: ${url}.${suffix}`);
}

export class PerfAppError extends Error {
  constructor(message) {
    super(message);
    this.name = "PerfAppError";
    this.code = "PERF_APP_ERROR";
    this.exitCode = 3;
  }
}

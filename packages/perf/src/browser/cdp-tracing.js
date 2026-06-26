import { promises as fsPromises } from "node:fs";
import { dirname } from "node:path";

export async function startTracing(client, options = {}) {
  await client.send("Performance.enable", {
    timeDomain: "timeTicks"
  });

  const categories = options.categories?.length ? options.categories : getDefaultCategories();

  await client.send("Tracing.start", {
    transferMode: "ReturnAsStream",
    streamFormat: "json",
    traceConfig: {
      recordMode: "recordContinuously",
      enableSampling: true,
      includedCategories: categories
    }
  });
}

export async function stopTracing(client, outputPath) {
  const tracingComplete = waitForEvent(client, "Tracing.tracingComplete");
  await withTimeout(client.send("Tracing.end"), 15000, "Timed out ending Chrome tracing");

  const event = await withTimeout(tracingComplete, 15000, "Timed out waiting for Chrome tracingComplete");

  if (!event.stream) {
    throw new Error("Tracing completed without a stream handle");
  }

  const data = await readProtocolStream(client, event.stream);
  await fsPromises.mkdir(dirname(outputPath), { recursive: true });
  await fsPromises.writeFile(outputPath, data, "utf8");

  return {
    outputPath,
    byteLength: Buffer.byteLength(data)
  };
}

export async function readProtocolStream(client, stream) {
  let data = "";

  try {
    while (true) {
      const chunk = await client.send("IO.read", { handle: stream });
      data += chunk.data || "";

      if (chunk.eof) {
        break;
      }
    }
  } finally {
    await client.send("IO.close", { handle: stream }).catch(() => {});
  }

  return data;
}

function waitForEvent(client, eventName) {
  return new Promise((resolve) => {
    client.once(eventName, resolve);
  });
}

function withTimeout(promise, timeoutMs, message) {
  let timeout;
  const timeoutPromise = new Promise((resolve, reject) => {
    timeout = setTimeout(() => {
      reject(new Error(message));
    }, timeoutMs);
  });

  return Promise.race([promise, timeoutPromise]).finally(() => {
    clearTimeout(timeout);
  });
}

function getDefaultCategories() {
  return [
    "devtools.timeline",
    "v8.execute",
    "blink.user_timing",
    "loading",
    "disabled-by-default-v8.cpu_profiler",
    "disabled-by-default-devtools.timeline",
    "disabled-by-default-devtools.timeline.stack"
  ];
}

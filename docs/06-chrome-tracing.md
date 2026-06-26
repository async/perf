# Chrome tracing spec

`perf` should use Playwright for driving Chrome and Chrome DevTools Protocol for trace capture.

## Why CDP

Playwright can drive interactions reliably. CDP exposes the lower-level tracing APIs needed for raw Chrome timeline data.

## Capture lifecycle

```txt
launch browser
open page
create CDP session
inject observers
enable Performance domain
start tracing
run scenario
get Performance metrics
end tracing
wait for tracingComplete
read IO stream
write trace.json
write trace-meta.json
```

## CDP calls

Required:

```txt
Performance.enable
Performance.getMetrics
Tracing.start
Tracing.end
Tracing.tracingComplete event
IO.read
IO.close
```

Optional:

```txt
Tracing.getCategories
Runtime.evaluate
Log.enable
Network.enable
Page.enable
```

## Trace start

MVP shape:

```js
await client.send("Tracing.start", {
  transferMode: "ReturnAsStream",
  streamFormat: "json",
  traceConfig: {
    recordMode: "recordContinuously",
    enableSampling: true,
    includedCategories: [
      "devtools.timeline",
      "v8.execute",
      "blink.user_timing",
      "loading",
      "disabled-by-default-v8.cpu_profiler",
      "disabled-by-default-devtools.timeline",
      "disabled-by-default-devtools.timeline.stack"
    ]
  }
});
```

Implementation note: category names can change across Chrome versions. Support `Tracing.getCategories` and filter unsupported categories when possible.

## Stream reading

Use `transferMode: "ReturnAsStream"`, then read the stream returned by `Tracing.tracingComplete`.

Expected behavior:

```txt
Tracing.end
wait for tracingComplete
get stream handle
loop IO.read until eof
close stream
write joined data to trace.json
```

Do not buffer arbitrary amounts of temporary chunks in random directories. If chunk files are needed, use:

```txt
.async/perf/tmp/trace-stream-chunks/<run-id>/
```

## Trace metadata

Write:

```json
{
  "version": 1,
  "browser": {
    "channel": "chrome",
    "headless": false
  },
  "tracing": {
    "transferMode": "ReturnAsStream",
    "streamFormat": "json",
    "categories": []
  },
  "scenario": "dashboard-hot-path",
  "startedAt": "2026-06-26T20:01:00.000Z",
  "endedAt": "2026-06-26T20:01:05.000Z"
}
```

## In-page observers

Inject before app code when possible.

Collect:

- long tasks
- event timings
- layout shifts
- user timing marks/measures

Store the data on a private browser global:

```js
window.__ASYNC_PERF__ = {
  longTasks: [],
  events: [],
  layoutShifts: [],
  measures: [],
  marks: []
};
```

The global uses `ASYNC_PERF` to avoid a generic `__PERF__` collision.

## Console capture

Capture browser console logs separately:

```txt
browser-console.json
```

Console errors during a scenario should be visible in the report but should not automatically become perf failures unless configured.

## Screenshots

Screenshots are optional. If enabled, store under:

```txt
.perf/runs/<run-id>/<scenario>/screenshots/
```

Screenshots should not be required for normal operation.

export function getInjectedObserversScript() {
  return `
(() => {
  const state = {
    longTasks: [],
    events: [],
    layoutShifts: [],
    marks: [],
    measures: []
  };

  Object.defineProperty(window, "__ASYNC_PERF__", {
    value: state,
    configurable: false,
    enumerable: false,
    writable: false
  });

  const safePush = (key, value) => {
    if (state[key].length < 10000) {
      state[key].push(value);
    }
  };

  const observe = (type, handler) => {
    try {
      const observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          handler(entry);
        }
      });

      observer.observe({ type, buffered: true });
    } catch {
      // Observer type is not supported in this browser. Trace analysis can continue.
    }
  };

  observe("longtask", (entry) => {
    safePush("longTasks", {
      name: entry.name,
      startTime: entry.startTime,
      duration: entry.duration,
      attribution: entry.attribution || []
    });
  });

  observe("event", (entry) => {
    safePush("events", {
      name: entry.name,
      startTime: entry.startTime,
      duration: entry.duration,
      processingStart: entry.processingStart,
      processingEnd: entry.processingEnd,
      interactionId: entry.interactionId || 0
    });
  });

  observe("layout-shift", (entry) => {
    safePush("layoutShifts", {
      name: entry.name,
      startTime: entry.startTime,
      duration: entry.duration,
      value: entry.value,
      hadRecentInput: entry.hadRecentInput
    });
  });

  window.__ASYNC_PERF_SNAPSHOT__ = () => {
    state.marks = performance.getEntriesByType("mark").map((entry) => ({
      name: entry.name,
      startTime: entry.startTime,
      duration: entry.duration
    }));

    state.measures = performance.getEntriesByType("measure").map((entry) => ({
      name: entry.name,
      startTime: entry.startTime,
      duration: entry.duration
    }));

    return JSON.parse(JSON.stringify(state));
  };
})();
`;
}

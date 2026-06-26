# Source-map attribution spec

Codex needs source files, not just bundled URLs.

## Goal

Map generated JavaScript hotspot locations back to original source files and functions.

## Dependency

Use a small source-map dependency such as:

```txt
@jridgewell/trace-mapping
```

Do not add a large bundler dependency just to read source maps.

## Inputs

Potential generated locations:

```txt
http://localhost:5173/assets/dashboard.abc123.js:1821:18
http://localhost:5173/src/routes/dashboard.tsx:88:12
```

Potential source maps:

```txt
//# sourceMappingURL=dashboard.abc123.js.map
```

or dev-server served source maps.

## Source-map lookup order

1. If generated file includes `sourceMappingURL`, resolve it.
2. Try URL + `.map`.
3. Try local build output path if configured.
4. Use Vite/dev-server source maps when the URL is directly served.
5. Fall back to generated URL if no map is found.

## Cache policy

Cache downloaded or resolved source maps under:

```txt
.async/perf/cache/source-maps/
```

Cache index:

```txt
.async/perf/cache/source-map-index.json
```

Do not store source-map cache under `.perf`; `.perf` is for measured run records.

## Output grouping

Group by original source file and function.

Example:

```json
{
  "file": "src/routes/dashboard/project-list.tsx",
  "line": 88,
  "column": 12,
  "functionName": "computeVisibleProjects",
  "selfTimeMs": 92,
  "totalTimeMs": 144,
  "samples": 41,
  "generated": {
    "url": "http://localhost:5173/assets/dashboard.abc123.js",
    "line": 1821,
    "column": 18
  }
}
```

## Function names

Function names in traces are not always stable. Prefer file/line and include function name as a hint.

## Common problems

### No source maps in production build

The report should say:

```txt
Source maps unavailable. Top generated bundle locations are shown instead.
```

### Eval or inline scripts

Inline scripts may have no stable file path. Group them separately:

```txt
inline-script
anonymous-eval
```

### Framework-generated files

If source maps point to framework runtime internals, still report them. Codex needs to know whether the issue is app code or framework code.

For `async/framework`, useful categories include:

```txt
signal flush
template swap
route transition
handler dispatch
context propagation
```

---
name: Vite code-splitting
description: How to properly split bundles in this Vite 7 + pnpm monorepo; manualChunks alone is insufficient.
---

## The rule

To meaningfully reduce entry-chunk size in a Vite 7 / Rollup 4 SPA you need **both**:

1. `React.lazy()` + `Suspense` on every page component in App.tsx — creates true async chunk boundaries so Rollup can split each route.
2. `rollupOptions.output.manualChunks` for vendor library grouping — keeps shared deps (recharts, radix-ui, etc.) cached across navigations.

`manualChunks` alone does **not** work when all pages are statically imported. The entry chunk stays large because all transitively-required modules must be co-located synchronously with the entry.

**Why:** Rollup 4 keeps modules in the entry chunk when they are reachable via static imports from the entry point, even if `manualChunks` assigns them to a named chunk. Only dynamic import boundaries (`import()`) create real async split points.

**How to apply:** In any App.tsx with static `import { Page } from "@/pages/page"` at the top:
- Replace with `const Page = lazy(() => import("@/pages/page").then(m => ({ default: m.Page })))`
- Wrap all `<Route>` uses inside `<Suspense fallback={<PageLoader />}>`

## pnpm path parsing in manualChunks

pnpm uses a nested virtual store:
`.pnpm/<pkg>@<ver>/node_modules/<pkg>/dist/index.js`

The module id passed to `manualChunks` contains two `node_modules/` segments. Use:

```ts
function pkgFromId(id: string): string {
  const parts = id.split("/node_modules/");
  const last = parts[parts.length - 1];
  const segs = last.split("/");
  return last.startsWith("@") ? `${segs[0]}/${segs[1]}` : segs[0];
}
```

This reliably extracts `recharts`, `@radix-ui/react-dialog`, etc. from pnpm paths.

## Avoid circular chunk warning

Do NOT split `react` / `react-dom` into their own chunk separate from other vendor code. This causes Rollup to emit `Circular chunk: vendor -> react-vendor -> vendor`. Instead, put everything that isn't a named heavy lib into a single `chunk-vendor`.

## Results achieved (June 2026)

| Bundle | Before | After (entry only) |
|---|---|---|
| nextrade index.js | 1,733 KB | 119 KB |
| admin-portal index.js | 961 KB | 67 KB |

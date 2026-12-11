# Upstream

## Pinned commit

`packages/ui/upstream/` is a pristine copy of shadcn's Base UI sources from
`shadcn-ui/ui` at commit `c666d3cf934de461faf5ebfb24717cf06ab3bbd5`
(path `apps/v4/registry`, MIT). The commit is `UPSTREAM_COMMIT` in
`scripts/upstream.ts`; `upstream/UPSTREAM.json` records what was fetched.
The CLI is pinned to `shadcn@4.24.1`. Never edit `upstream/` by hand, and it
is excluded from lint, format and typecheck.

## Updating

1. Change `UPSTREAM_COMMIT` in `scripts/upstream.ts`.
2. Run `pnpm --filter @athene-x/ui upstream:vendor` (set `GITHUB_TOKEN` to avoid
   the unauthenticated API rate limit).
3. For each file in `src/`, do a three-way merge. The base is the old upstream
   file passed through `rewriteUpstreamImports` (get it from git history), the
   sides are the current `src/` file and the new upstream file passed through
   `rewriteUpstreamImports`.
4. Build the registry, then compare every built item with what shadcn
   publishes (needs network; it exits 1 on a difference that is not listed
   under Patches):

   ```sh
   REGISTRY_URL=https://athene-x.github.io/ui/r pnpm --filter @athene-x/ui registry:build
   pnpm --filter @athene-x/ui upstream:compare [style...]
   ```

   Find the cause of a difference in the build or in the normalization in
   `scripts/compare-upstream.ts`; do not add a file to Patches to silence it.

## Patches

Files in `src/` that differ from upstream, with the reason.

- `src/examples/chart-example.tsx`: `radialChartData[0]!.visitors` (noUncheckedIndexedAccess).
- `src/examples/field-example.tsx`: `temperature[0]!` and `temperature[1]!` in the range label (noUncheckedIndexedAccess).
- `src/examples/sidebar-icon-example.tsx`: `useState(data.teams[0]!)` (noUncheckedIndexedAccess).
- `src/examples/toggle-group-example.tsx`: `setFontWeight(value[0] ?? fontWeight)` (noUncheckedIndexedAccess).

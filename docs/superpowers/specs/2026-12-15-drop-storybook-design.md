# Drop Storybook: test like shadcn — design

Date: 2026-12-15. Branch: `rebuild/shadcn-base`. Owner decision in conversation (approach B).

## Intent

Storybook is too slow and costs too much agent usage. Today `packages/ui` has 75 `*.stories.tsx` files (~54,700 lines); every one carries `play` tests that run in Chromium in all 8 shadcn styles through `@storybook/addon-vitest`, about 9,300 tests, which dominate `pnpm check` and every implementer and fix round. Replace it with the way shadcn tests its own repo: test only code with logic of our own, in plain browser test files, one style; leave upstream behaviour to upstream.

## How shadcn does it (prior art, checked 2026-12-15)

- Registry components (button, dialog, …): no component tests. CI builds the registry for all styles, typechecks and lints.
- Components with their own logic (`packages/react`: message-scroller, questionnaire): plain `*.browser.test.tsx` files, Vitest browser mode + Playwright Chromium, render with `createRoot`, drive with `userEvent`; one style; pure logic and SSR in Node tests.
- Most tests are on the CLI and registry (schema, build, e2e `init`/`add`).

## Goals

1. `pnpm check` runs no Storybook and no per-style browser matrix: lint, typecheck, format, Node guard tests, and the browser tests in one style (nova).
2. Every behaviour of ours stays tested: the ~14 own components (data-table, date-picker, time-picker, tag-input, file-upload, stepper, masked-input, number-field, checkbox-group, timeline, description-list, page-header, and the coming kanban/gantt) and every addition we made to an upstream wrapper (e.g. Badge `appearance`, overlay `spacing`, AlertDialogAction promise handling, DatePicker reading its Field, `useEnclosingField`, warnOnce messages).
3. Per-style look and contrast are still checked, but outside `pnpm check`: a smoke suite renders each component's examples in all 8 styles and runs axe. It is run at the end of a milestone (before its final review), like `registry:test`.
4. People view components in the demo app (`apps/web`, style chosen by `STYLE`), not in Storybook.

## Non-goals

- Re-testing upstream behaviour (Base UI focus, keyboard, popup positioning; shadcn classes) in wrappers we did not change.
- Visual screenshot diffing.
- Firefox/WebKit.
- Changing any component's API or look.

## Anti-goals (a failure even if it works)

- A behaviour of ours that had a story test ends up with no test.
- The smoke suite silently skips a component or a style.
- Guards that protect D3 (no overriding upstream rules, slot reads/borrows, registry dependencies, alert waits) stop running or stop covering test files.
- `pnpm check` still takes most of its time in the browser.

## Constraints

- Vitest browser mode with `@vitest/browser-playwright` (already a dependency), Chromium, the existing `--host-resolver-rules` network lock.
- The style transform stays `scripts/vite-style-plugin.ts` (`atheneStyle`); the default browser project uses nova.
- axe via `axe-core` directly (it is what `@storybook/addon-a11y` wraps). Exceptions stay exactly as today: only `src/examples/a11y-exceptions.ts`, only for upstream's own components/examples (D5: we never patch upstream), per style, and a listed exception that no longer fails is an error (today's rule in `upstream.stories.tsx`). Our own examples get no exceptions; recipe C still applies (upstream look that fails contrast inside our component → a `hidden` container with a comment, never an override).
- D3 additive-only, no push, do not touch `main`.
- Next.js in apps/web is newer than training data: read `node_modules/next/dist/docs/` before app-router code.

## Approaches

- **A. shadcn strictly:** delete Storybook and stories; browser tests (nova) only for our logic; wrappers rely on guards and `registry:test`. Fastest; loses per-style look and contrast checks (past real finds: maia placeholder contrast, style-specific `display:none`).
- **B. A + an all-styles smoke suite outside `pnpm check` (chosen).** Same speed for `pnpm check`; style and contrast regressions are still caught, at milestone end instead of per task.
- **C. Convert every story to a plain test file 1:1.** Drops the Storybook UI but keeps ~9,300 tests; does not serve the reason for the change. Rejected.

## Design

### Files

- `src/components/<name>.browser.test.tsx` next to the component, for own components and for wrapper additions. Plain Vitest: `test`, `expect`, `userEvent` from Vitest's browser context, a shared `render()` helper.
- `src/examples/*-example.tsx` (61 files, upstream shadcn's own examples, vendored by `scripts/vendor-upstream.ts`, never edited): stay as they are. The smoke suite renders all of them in every style, replacing the generated `src/examples/upstream.stories.tsx`, with `a11y-exceptions.ts` applied as today. These cover the upstream look of every wrapper.
- `src/components/<name>.examples.tsx`: named example renders of **what is ours**: each own component (basic use plus each variant/size/option of ours), and each wrapper only for its additions (e.g. Badge `appearance`, overlay `spacing`). A wrapper with no additions has none. Examples are plain components with no test-only fixtures (they must render in the demo); they are not shipped in the registry (like stories today, they are excluded from items).
- The smoke suite = upstream examples + our `.examples.tsx`, 8 styles, axe.
- `src/internal/test.tsx` (replaces the story helpers in `src/internal/story.ts`): `render`, `settled`, `box`, `shownPopup`, alert-wait helpers, axe runner.
- Node tests (`scripts/*.test.ts`) and logic tests stay in Node.

### Vitest projects (`vitest.config.ts`)

- `browser` (in `pnpm check`): `src/**/*.browser.test.tsx`, nova only, one Chromium, Vitest's normal file parallelism; timeouts back near defaults (the 60 s was for 8 browsers at once). The addon's pointer-reset setup file goes away; `render()` moves the pointer off the page before each test instead (keep the pointer guard that `src/internal/story.stories.tsx` holds today, as a test).
- `smoke:<style>` × 8 (not in `pnpm check`; script `pnpm --filter @athene-x/ui test:smoke`): one generated test per example per style — render, wait settled, run axe, fail on any violation not in the exceptions. It also asserts every example ran (anti-goal: silent skip). The first full run must be green; today's stories already pass in all 8 styles with the same exceptions, so the migration must keep that, and fixing a component's look is out of scope (if a port reveals a real failure, report it, don't patch around it).
- `optimizeDeps.include` stays.

### What moves where (migration rule for each story file)

For each story/play assertion: if it tests behaviour or markup we added → port to the browser test (nova). If it tests per-style look or contrast → covered by the smoke suite (examples). If it re-tests upstream behaviour of an unchanged part → drop. Story-only fixtures used by the demo move to examples.

Coverage proof: each batch writes a mapping file in its workspace with one row per story (file, story name → ported test name / smoke example / dropped + one-line reason). The batch's reviewer checks the mapping against the deleted stories; a story with no row fails the review. The `legacy story table` in reports becomes this mapping.

### Guards

- `stories.test.ts` → `tests.test.ts`: `unawaitedAlertChecks` and `topLevelRedefinitions` apply to `*.browser.test.tsx` and `src/internal/test.tsx`; the "who may read `a11y-exceptions.ts`" guard moves with the smoke runner (only the runner and the vendor script may read it).
- `own.test.ts`, `registry.test.ts`, `replicas.test.ts`: every place that reads stories reads tests/examples instead; their coverage must not shrink (a guard that used to scan N story files scans the matching test/example files). Registry items keep excluding non-shipped files (`*.browser.test.tsx`, `*.examples.tsx`), with a test.
- New guard: each own component has a `.browser.test.tsx` and a `.examples.tsx`.

### Speed target

Measure `pnpm check` wall time on this machine before step 1 and after step 4 and report both. Target: the browser project takes under a third of `pnpm check`; no sharding is planned unless that misses.

### Demo gallery

`apps/web` gains a components section: one page per component rendering its `.examples.tsx` and the matching upstream examples, under the build-time `STYLE`. It imports them through the existing `@athene-x/ui/components/*` export (and a matching export for `src/examples/*` if needed); the demo's build-time style loader already transforms `packages/ui/src/**`. It replaces Storybook for viewing.

### Removal

Remove `.storybook/`, `storybook-static/`, all `*.stories.tsx`, `src/internal/story.stories.tsx`, the `storybook`/`build-storybook` scripts and the `storybook`, `@storybook/*` dependencies (and catalog entries if unused elsewhere). README, UPSTREAM.md, recipe and the M3c plan stop referring to stories.

### Order

1. Test infrastructure + helpers + smoke runner + guards, proven on two components (one own, one wrapper) while Storybook still runs.
2. Migrate the remaining components in batches (own components first, then wrappers), each batch deleting its stories.
3. Demo gallery.
4. Remove Storybook; docs; run smoke in all styles; final review.
5. Rewrite M3c Tasks 5–7 (kanban, docs, final review) to the new way, then resume M3c.

M3c is paused at Task 4 (`4d0e413`) until this lands.

## Left to the builder

- Exact helper signatures and how examples are named/exported.
- Batch sizes and grouping.
- Whether the smoke suite's axe run uses the same rule set as the addon's default (should, unless a rule needs the Storybook runtime).
- Gallery layout.

## Calls made while writing (owner to check)

- Upstream examples (`src/examples/`) and their exception list stay; the smoke suite replaces `upstream.stories.tsx`.
- `.examples.tsx` only for own components and wrapper additions; not shipped in the registry.
- Coverage proof is a per-batch mapping file checked by the batch reviewer.
- First smoke run must be green; no component look fixes in this work.
- Speed: measure before/after; browser project under a third of `pnpm check`.

## Visual check (added after the owner showed passing stories that look broken)

Passing tests do not prove the look: Storybook's accordion `InCard` story passes while its badge floats mid-row. So:

- The smoke suite also saves a screenshot of every example in every style and writes one contact-sheet HTML page per run (git-ignored), for the owner and the final reviewer to look at.
- Any task that changes how something looks attaches the screenshots of its examples (nova, plus one other style) to its report, and its reviewer opens them.
- Known look bug to carry over, not fix here: accordion `InCard` badge with `ms-auto` floats mid-row (recorded for the owner).

Owner approved removal on 2026-12-15 ("ขอร้องล่ะ เอามันออก").

## Scope cut (owner, 2026-12-15)

"ไม่ต้องใส่ test ครอบคลุมกรณีแปลกพวกนั้น เอาแบบที่ shadcn แสดงพอ": examples show what a shadcn docs page shows; browser tests cover only the main behaviour of our own components; edge-case story tests are dropped, not ported; wrappers get examples only. This replaces Goal 2's "every behaviour of ours stays tested" and the first anti-goal.

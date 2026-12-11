# Shadcn rebuild, ขั้น M0–M1: ต้นทางล้วนผ่าน registry ของเรา Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** component ฝั่ง Base UI ทั้ง 64 ตัวของ shadcn (ยังไม่แก้) แจกจาก registry ของเราแยกตาม style ทั้ง 8 ติดตั้งลงโปรเจกต์จริงได้ และผลตรงกับที่ shadcn เผยแพร่

**Architecture:** `upstream/` เก็บสำเนาต้นฉบับที่ commit ที่ pin ไว้ script `vendor-upstream` เขียนสำเนาที่แก้ import แล้วลง `src/` ชุดเดียวกันของ `buildStyleMap` + `transformStyle` ใช้ทั้งตอน dev (Vite plugin เลือก style ด้วย env) และตอน build (8 ชุดเป็น `/r/base-<style>/<name>.json`) component ปัจจุบันย้ายไป `legacy/` เป็นต้นแบบพฤติกรรมของขั้น M2

**Tech Stack:** Node 26 (รัน `.ts` ตรง), pnpm 11, shadcn CLI 4.24.1 (`shadcn/utils`), Base UI 1.9, Tailwind v4, Storybook 10 + Vitest 5 browser (Chromium), oxlint/oxfmt

**Spec:** [docs/superpowers/specs/2026-12-11-shadcn-standard-rebuild-design.md](../specs/2026-12-11-shadcn-standard-rebuild-design.md) แผนนี้ครอบ M0 และ M1 ส่วน M2, M3, M4 จะเขียนเป็นแผนแยกหลังแผนนี้เสร็จ เพราะงานแรกของ M2 (รายการ prop ที่ชน) เป็นตัวกำหนดเนื้อหาของแผนนั้น

## Global Constraints

- ต้นทาง: `shadcn-ui/ui` commit `c666d3cf934de461faf5ebfb24717cf06ab3bbd5` path `apps/v4/registry`
- `shadcn` ใน `packages/ui/package.json` pin ตรงตัว `"4.24.1"` (ไม่มี `^`)
- style: `vega`, `nova`, `maia`, `lyra`, `mira`, `luma`, `sera`, `rhea` style อ้างอิงของ test พฤติกรรมคือ `nova`
- ชื่อที่ CLI แปลงตอนติดตั้งและห้ามแปลงตอน build: `cn-menu-target`, `cn-menu-translucent`, `cn-logical-sides`, `cn-rtl-flip`, `cn-font-heading`
- ไฟล์ใน `packages/ui/upstream/` ห้ามแก้ด้วยมือ เขียนได้เฉพาะจาก `vendor-upstream`
- ที่ติดตั้งใน client: `components/athene-x`, `lib/athene-x`, `hooks/athene-x` (D2)
- URL ของ item: `${REGISTRY_URL}/base-<style>/<name>.json` และ `radix-<style>/` เป็นสำเนาของ `base-<style>/` ไม่มีไฟล์ item ที่ระดับบนสุดของ `/r` อีก ยกเว้น `registry.json` (D1)
- เวอร์ชันของ dependency ที่ item ของต้นทาง pin ไว้เป็นตัวตั้ง `package.json` ต้องใช้เวอร์ชันเดียวกัน (เช่น item `chart` pin `recharts@3.8.0`)
- กฎของต้นทางที่ไม่ผ่าน a11y: ปิดเฉพาะกฎ axe ข้อนั้นใน story นั้น และบันทึกในรายการข้อยกเว้น ห้ามเขียนกฎทับ (D5)
- ทำบน branch `rebuild/shadcn-base` ห้าม push เข้า `main` (push เข้า `main` deploy registry ทันที)
- repo เป็นสาธารณะ ห้ามใส่ชื่อโปรเจกต์ภายใน URL ภายใน หรือ secret
- ทุก task จบด้วย `pnpm check` ผ่าน (หลัง Task 2 คำสั่งนี้ไม่รวม `apps/web`)

## Review Focus

1. **client ที่ตั้ง `iconLibrary` เป็น hugeicons, phosphor หรือ remixicon** ต้องได้ไอคอน ไม่ใช่ placeholder ค้าง → Task 3 ตรวจว่าทุก `<IconPlaceholder` ใน `src` มีครบทั้ง 5 prop
2. **client ที่ใช้ style `radix-*`** ต้องได้ไฟล์ ไม่ใช่ 404 → Task 6 ตรวจว่า `radix-nova/button.json` มีและเท่ากับ `base-nova/button.json`
3. **client ที่ไม่ได้ตั้ง `rtl`** ต้องได้ class เชิงกายภาพตามต้นทาง และ client ที่ตั้งต้องได้เชิงตรรกะ → Task 8 ตรวจ `ml-auto` ใน client ไม่ตั้ง rtl และ `ms-auto` ใน client ที่ตั้ง
4. **item ชื่อซ้ำระหว่างต้นทางกับของเรา** (เช่น `utils`) ต้องไม่หายเงียบ → Task 5 กำหนดว่าของเราชนะเฉพาะชื่อในรายการที่ระบุ ชื่ออื่นที่ซ้ำให้ build ล้ม
5. **ต้นทางเพิ่ม style ที่ 9** ต้องไม่ถูกทิ้งเงียบ → Task 3 ตรวจว่า `STYLES` ตรงกับไฟล์ `upstream/styles/style-*.css` ทุกตัว

---

### Task 1: Branch, pin และสำเนาต้นฉบับ

**Files:**

- Create: `packages/ui/scripts/upstream.ts`, `packages/ui/scripts/upstream.test.ts`, `packages/ui/scripts/vendor-upstream.ts`, `packages/ui/UPSTREAM.md`
- Create (จาก script): `packages/ui/upstream/**`
- Modify: `packages/ui/package.json` (pin `shadcn`, script `upstream:vendor`), `.oxfmtrc.json` (`ignorePatterns` เพิ่ม `packages/ui/upstream/`)

**Interfaces:**

- Produces: `UPSTREAM_COMMIT: string`, `rewriteUpstreamImports(source: string): string`, `upstreamFiles(): Promise<{ from: string; to: string }[]>` (path ใน repo ต้นทาง → path ใต้ `upstream/`) จาก `scripts/upstream.ts` และคำสั่ง `pnpm --filter @athene-x/ui upstream:vendor`

- [ ] **Step 1: สร้าง branch** `git switch -c rebuild/shadcn-base` (ต้องมี working tree สะอาดก่อน ถ้ายังมีไฟล์ที่ยังไม่ commit ให้หยุดถามเจ้าของงาน)

- [ ] **Step 2: เขียน test ที่ fail** ใน `scripts/upstream.test.ts`

```ts
test("rewriteUpstreamImports maps upstream paths to the package", () => {
  assert.equal(
    rewriteUpstreamImports(
      [
        'import { Button } from "@/registry/bases/base/ui/button"',
        'import { useIsMobile } from "@/registry/bases/base/hooks/use-mobile"',
        'import { loadHighlighter } from "@/registry/bases/base/lib/highlighter"',
        'import { Example } from "@/registry/bases/base/components/example"',
        'import { IconPlaceholder } from "@/app/(create)/components/icon-placeholder"',
        'import { cn } from "cn"',
      ].join("\n")
    ),
    [
      'import { Button } from "@athene-x/ui/components/button"',
      'import { useIsMobile } from "@athene-x/ui/hooks/use-mobile"',
      'import { loadHighlighter } from "@athene-x/ui/lib/highlighter"',
      'import { Example } from "@athene-x/ui/internal/example"',
      'import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"',
      'import { cn } from "cn"',
    ].join("\n")
  )
})

test("rewriteUpstreamImports leaves imports it does not know", () => {
  const source = 'import Image from "next/image"'
  assert.equal(rewriteUpstreamImports(source), source)
})
```

- [ ] **Step 3: รัน** `cd packages/ui && node --test scripts/upstream.test.ts` คาดว่า FAIL (ไม่มี module)

- [ ] **Step 4: เขียน `scripts/upstream.ts`** ตามตารางใน test, `UPSTREAM_COMMIT` ตาม Global Constraints และ `upstreamFiles()` ที่ list ไฟล์ด้วย GitHub contents API (`?ref=<commit>`) แล้วคืนรายการ:
  - `bases/base/ui/*.tsx` และ `_registry.ts` → `upstream/base/ui/`
  - `bases/base/hooks/*` → `upstream/base/hooks/`, `bases/base/lib/*` → `upstream/base/lib/`
  - `bases/base/components/example.tsx` → `upstream/base/components/`, `bases/base/examples/*` → `upstream/base/examples/`
  - `styles/style-*.css` → `upstream/styles/`, `LICENSE.md` ที่ root ของ repo → `upstream/LICENSE.md`
    (ไม่มี `gh` บนเครื่อง ใช้ `fetch` ตรง ส่ง header `Accept: application/vnd.github+json` และอ่าน token จาก `GITHUB_TOKEN` ถ้ามี)

- [ ] **Step 5: รัน test ซ้ำ** คาดว่า PASS

- [ ] **Step 6: เขียน `scripts/vendor-upstream.ts`** ดาวน์โหลดทุกไฟล์จาก `raw.githubusercontent.com/shadcn-ui/ui/<commit>/…` ลบ `upstream/` เดิมก่อนเขียนใหม่ แล้วเขียน `upstream/UPSTREAM.json` = `{ "repo": "shadcn-ui/ui", "commit": "<sha>", "path": "apps/v4/registry", "fetchedAt": "<ISO>" }` ลงทะเบียนเป็น script `upstream:vendor` แล้วรัน

- [ ] **Step 7: ตรวจผล** `ls packages/ui/upstream/base/ui/*.tsx | wc -l` ได้ 64 และ `ls packages/ui/upstream/styles` ได้ 8 ไฟล์ตามรายชื่อ style

- [ ] **Step 8: เขียน `UPSTREAM.md`** สามหัวข้อ: commit ที่ pin, วิธีอัปเดต (รัน vendor กับ commit ใหม่, merge สามทางโดยใช้ `rewriteUpstreamImports(ต้นฉบับเก่า)` เป็นฐาน, รัน Task 7) และ "Patches" (รายการไฟล์ใน `src` ที่ต่างจากต้นฉบับพร้อมเหตุผล ตอนนี้ว่าง)

- [ ] **Step 9: pin `shadcn` เป็น `"4.24.1"`, `pnpm install`, `pnpm check` ผ่าน แล้ว commit**

```bash
git add packages/ui/upstream packages/ui/scripts/upstream.ts packages/ui/scripts/upstream.test.ts packages/ui/scripts/vendor-upstream.ts packages/ui/UPSTREAM.md packages/ui/package.json .oxfmtrc.json pnpm-lock.yaml
git commit -m "chore(ui): vendor shadcn base registry at c666d3c"
```

### Task 2: สลับ component ปัจจุบันเป็นต้นทาง

**Files:**

- Move: `packages/ui/src/components/*` → `packages/ui/legacy/components/`, `src/themes/*` → `legacy/themes/`, `src/hooks/*` → `legacy/hooks/`, `src/lib/highlighter.tsx` → `legacy/lib/highlighter.tsx`
- Create (จาก script): `src/components/*.tsx` (64), `src/hooks/use-mobile.ts`, `src/hooks/use-highlighted-code.ts`, `src/lib/highlighter.tsx`, `src/internal/example.tsx`, `src/examples/*.tsx`
- Modify: `scripts/vendor-upstream.ts` (เพิ่มขั้น `--write-src`), `src/styles/globals.css`, `packages/ui/package.json`, `packages/ui/tsconfig.json`, `.oxlintrc.json`, root `package.json`

**Interfaces:**

- Consumes: `rewriteUpstreamImports` (Task 1)
- Produces: `src/` ที่มีต้นทางชุดเต็มใน path ของ package, `src/examples/<name>-example.tsx` (default export) และ `EXCLUDED_EXAMPLES` ใน `scripts/upstream.ts`

- [ ] **Step 1: `git mv` ไฟล์ตามรายการ Move** (ใช้ `git mv` เพื่อให้ประวัติตามไปได้) ไม่ย้าย `src/lib/{utils,render,refs,warn,gantt,mask,registry}.ts`

- [ ] **Step 2: เพิ่มขั้น `--write-src` ใน vendor** เขียน `oxfmt(rewriteUpstreamImports(ต้นฉบับ))` ลงปลายทางในรายการ Create ยกเว้น `upstream/base/lib/utils.ts` (ของเรามีเนื้อหาเดียวกันอยู่แล้ว) และ examples ใน `EXCLUDED_EXAMPLES`:
  - เพราะ import package นอกชุด (`ai`, `@ai-sdk/react`, `streamdown`, `next/*`, `@/lib/*`, `@/components/*`): `aspect-ratio`, `breadcrumb`, `code-block`, `item`, `message`, `message-scroller`, `navigation-menu`, `scroll-area`, `trace`
  - เพราะไม่ใช่ example ของ component เดียว: `_registry.ts`, `demo.tsx`, `component-example.tsx`

- [ ] **Step 3: ตั้งค่าให้ `legacy/` ไม่ถูกตรวจ** `tsconfig.json` เพิ่ม `"legacy"` ใน `exclude`, `.oxlintrc.json` เพิ่ม `"packages/ui/legacy/**"` ใน `ignorePatterns`, Storybook glob ยังเป็น `../src/**` จึงไม่เห็น legacy อยู่แล้ว

- [ ] **Step 4: dependency ที่ต้นทางต้องใช้** เพิ่ม `sonner` และ `next-themes` ใน `dependencies` เปลี่ยน `recharts` เป็น `"3.8.0"` ตาม item ต้นทาง

- [ ] **Step 5: ตัด `globals.css`** ลบ `--control-*`, `--surface-*`, `--popup-shadow` (ทั้ง `:root` และ `.dark`) และ `--theme-font-*` ใน `@theme inline` (`--font-sans` กลับเป็น `var(--font-app-sans, ui-sans-serif, system-ui, sans-serif)`, `--font-heading` เป็น `var(--font-sans)`) คง token มาตรฐาน, `--brand`/`--success`/`--warning`, radius scale และ keyframes ของ loading

- [ ] **Step 6: root `package.json`** `check` เป็น `turbo lint typecheck test --filter=!web && oxfmt --check` (demo app กลับเข้า check ใน M4)

- [ ] **Step 7: ตรวจ** `pnpm --filter @athene-x/ui typecheck` และ `pnpm --filter @athene-x/ui lint` ผ่าน ถ้าไฟล์ต้นทาง fail ภายใต้ `noUncheckedIndexedAccess` หรือ lint ของเรา ให้แก้น้อยที่สุดใน `src` และเพิ่มหนึ่งบรรทัดในหัวข้อ Patches ของ `UPSTREAM.md` ห้ามผ่อน flag ทั้ง package

- [ ] **Step 8: commit**

```bash
git add -A packages/ui .oxlintrc.json package.json pnpm-lock.yaml
git commit -m "refactor(ui)!: replace components with the shadcn base sources

BREAKING CHANGE: the previous components move to packages/ui/legacy and are no longer built."
```

### Task 3: Style map และ test ความครบของกฎ

**Files:**

- Create: `packages/ui/scripts/style.ts`, `packages/ui/scripts/style.test.ts`, `packages/ui/scripts/style-coverage.test.ts`

**Interfaces:**

- Produces (จาก `scripts/style.ts`):
  - `STYLES: readonly ["vega","nova","maia","lyra","mira","luma","sera","rhea"]`, `type StyleName`
  - `CLI_NAMES: ReadonlySet<string>` (5 ชื่อใน Global Constraints)
  - `buildStyleMap(upstreamCss: string, oursCss?: string): Record<string, string>`
  - `loadStyleMap(style: StyleName): Promise<Record<string, string>>` อ่าน `upstream/styles/style-<style>.css` และ `src/styles/athene/style-<style>.css` ถ้ามี (ยังไม่มีในแผนนี้)
  - `styleSource(source: string, styleMap: Record<string, string>): Promise<string>`
  - `findUnruledNames(input: { sources: string[]; upstreamSources: string[]; maps: Record<StyleName, Record<string, string>> }): { style: StyleName; name: string }[]`

- [ ] **Step 1: เขียน test ที่ fail** ใน `scripts/style.test.ts`

```ts
const upstream = `.style-x {
  .cn-a { @apply p-2; }
  .cn-b { @apply text-sm; }
}`
const ours = `.style-x {
  .cn-b { @apply text-lg; }
  .cn-c { @apply bg-brand; }
}`

test("buildStyleMap lets our rule replace an upstream rule, without mixing", () => {
  assert.deepEqual(buildStyleMap(upstream, ours), {
    "cn-a": "p-2",
    "cn-b": "text-lg",
    "cn-c": "bg-brand",
  })
})

test("styleSource inlines rules and keeps the names the CLI resolves", async () => {
  const out = await styleSource(
    'const c = cn("cn-a cn-menu-target flex")',
    buildStyleMap(upstream)
  )
  assert.match(out, /p-2/)
  assert.match(out, /cn-menu-target/)
  assert.doesNotMatch(out, /cn-a\b/)
})

test("STYLES lists every upstream style sheet", async () => {
  const files = (await readdir("upstream/styles")).sort()
  assert.deepEqual(files, [...STYLES].map((s) => `style-${s}.css`).sort())
})
```

- [ ] **Step 2: รัน** `node --test scripts/style.test.ts` คาดว่า FAIL

- [ ] **Step 3: เขียน `scripts/style.ts`** `buildStyleMap` เรียก `createStyleMap` ของ `shadcn/utils` แยกแต่ละไฟล์แล้วรวมเป็น `{ ...upstream, ...ours }` (ห้ามต่อ CSS แล้วสร้างครั้งเดียว เพราะ class จะปนกัน), `styleSource` ห่อ `transformStyle`

- [ ] **Step 4: รัน test ซ้ำ** คาดว่า PASS

- [ ] **Step 5: เขียน `scripts/style-coverage.test.ts`** สองข้อ บน `src/components/*.tsx` + `src/internal/*.tsx` จริง

```ts
test("every cn- name we add has a rule in every style", async () => {
  // Names that appear in the vendored upstream sources may be empty on
  // purpose (upstream leaves about 60 of them without a rule).
  assert.deepEqual(findUnruledNames(await loadCoverageInput()), [])
})

test("every IconPlaceholder names an icon for all five libraries", async () => {
  for (const [file, source] of await sources()) {
    for (const tag of source.match(/<IconPlaceholder\b[^>]*>/g) ?? []) {
      for (const lib of [
        "lucide",
        "tabler",
        "hugeicons",
        "phosphor",
        "remixicon",
      ]) {
        assert.match(tag, new RegExp(`\\b${lib}=`), `${file}: ${tag}`)
      }
    }
  }
})
```

`findUnruledNames` คืนชื่อที่อยู่ใน `sources` แต่ไม่อยู่ใน `upstreamSources`, ไม่อยู่ใน `CLI_NAMES` และไม่มี key ใน map ของ style นั้น ตอนนี้ต้องได้ `[]` เพราะยังไม่มีชื่อของเรา

- [ ] **Step 6: เขียน test ของ `findUnruledNames` เองด้วย fixture** ใน `style.test.ts`: ชื่อใหม่ที่ไม่มีกฎใน style หนึ่งต้องถูกรายงานพร้อมชื่อ style, ชื่อที่มีใน upstream source ไม่ถูกรายงาน, ชื่อใน `CLI_NAMES` ไม่ถูกรายงาน แล้วรันจน PASS

- [ ] **Step 7: `pnpm check` ผ่าน แล้ว commit** `git commit -m "feat(ui): style maps and rule coverage checks"`

### Task 4: สภาพแวดล้อม dev และ story จาก example ของต้นทาง

**Files:**

- Create: `packages/ui/src/internal/icon-placeholder.tsx`, `packages/ui/scripts/vite-style-plugin.ts`, `packages/ui/.storybook/preview.css`, `packages/ui/src/examples/a11y-exceptions.ts`, `packages/ui/src/examples/upstream.stories.tsx` (สร้างจาก vendor)
- Modify: `.storybook/main.ts`, `.storybook/preview.tsx`, `vitest.config.ts`, `scripts/vendor-upstream.ts`

**Interfaces:**

- Consumes: `STYLES`, `loadStyleMap`, `styleSource` (Task 3), `EXCLUDED_EXAMPLES` (Task 2)
- Produces: `atheneStyle(options: { style: StyleName }): import("vite").Plugin`, `IconPlaceholder(props: { lucide: string; tabler: string; hugeicons: string; phosphor: string; remixicon: string } & React.ComponentProps<"svg">)`, `a11yExceptions: Record<string, string[]>` (ชื่อ story → id ของกฎ axe), env `ATHENE_STYLE` (ค่าเริ่มต้น `nova`)

- [ ] **Step 1: `IconPlaceholder` สำหรับ dev** render `Tabler[props.tabler]` จาก `@tabler/icons-react` ส่ง prop ที่เหลือต่อ ถ้าไม่มีชื่อนั้นให้ throw พร้อมชื่อ (ไม่ render ว่าง) ไฟล์นี้ไม่อยู่ใน registry

- [ ] **Step 2: Vite plugin** `atheneStyle` แปลงไฟล์ที่ id อยู่ใต้ `packages/ui/src/` และลงท้าย `.tsx` ด้วย `styleSource` (cache ด้วย hash ของเนื้อหา) ไฟล์อื่นผ่านไปตรง ๆ

- [ ] **Step 3: CSS ของ dev** `.storybook/preview.css` = `@import "../src/styles/globals.css";` + `@source "../upstream/styles";` + `@source "../src/styles/athene";` (Tailwind ต้องเห็น class ใน `@apply` ของทุก style เพราะ source ใน `src` มีแต่ชื่อ `cn-*`) แล้ว `preview.tsx` import ไฟล์นี้แทน `globals.css` และ theme เดิม

- [ ] **Step 4: ต่อ plugin** `main.ts` เพิ่ม `viteFinal` ที่ใส่ `atheneStyle({ style: process.env.ATHENE_STYLE ?? "nova" })` เฉพาะเมื่อไม่ใช่ Vitest (`!process.env.VITEST`) ส่วน `vitest.config.ts` เปลี่ยน `test` เป็น `projects` 8 ตัว ชื่อ `storybook:<style>` แต่ละตัว `extends: true` และมี plugin ของ style ตัวเอง (ถ้าใส่ใน `main.ts` ด้วย style แรกจะแปลงก่อนและทุก project จะได้ style เดียวกัน)

- [ ] **Step 5: สร้าง story จาก vendor** เพิ่มขั้นที่เขียน `src/examples/upstream.stories.tsx` หนึ่ง story ต่อ example ต่อโหมด เช่น `ButtonLight` (`globals: { theme: "light" }`) และ `ButtonDark` (`globals: { theme: "dark" }`) ใส่ `parameters.a11y.config.rules` จาก `a11yExceptions[storyName]` เป็น `{ id, enabled: false }`

- [ ] **Step 6: รัน** `pnpm --filter @athene-x/ui test` บันทึก story ที่ fail ทุกตัว

- [ ] **Step 7: แยกสาเหตุของแต่ละตัวที่ fail**
  - ถ้า fail เพราะ axe จากกฎของต้นทาง (เช่น `color-contrast`) ให้เพิ่มใน `a11yExceptions` พร้อม comment ระบุ style และ selector (D5)
  - ถ้า fail เพราะ render ไม่ได้ ให้แก้ที่สภาพแวดล้อม dev (plugin, CSS, optimizeDeps) ห้ามแก้ component
  - ถ้าแก้ที่สภาพแวดล้อมไม่ได้ ให้หยุดรายงานพร้อม error

- [ ] **Step 8: รันซ้ำ** คาดว่าผ่านทั้ง 8 project และ `ATHENE_STYLE=lyra pnpm --filter @athene-x/ui storybook` เปิดได้ ปุ่มใน example ของ Button มีมุม `rounded-none`

- [ ] **Step 9: `pnpm check` ผ่าน แล้ว commit** `git commit -m "test(ui): render upstream examples in all eight styles"`

### Task 5: รวม item ของ registry

**Files:**

- Create: `packages/ui/scripts/registry-items.ts`
- Modify: `packages/ui/registry.json` (เหลือเฉพาะ item ของเรา: `utils`, `render`, `refs`, `warn`), `packages/ui/src/lib/registry.ts`, `packages/ui/scripts/registry.test.ts`

**Interfaces:**

- Produces: `loadRegistryItems(): Promise<RegistryItem[]>` (ต้นทางจาก `upstream/base/{ui,hooks,lib}/_registry.ts` + ของเราจาก `registry.json` + `tokens`), `OUR_OVERRIDES: ReadonlySet<string>` = `{"utils"}`, และ `toRegistryImports` ที่เขียน `@athene-x/ui/internal/icon-placeholder` กลับเป็น `@/app/(create)/components/icon-placeholder`

- [ ] **Step 1: เขียน test ที่ fail** ใน `scripts/registry.test.ts`

```ts
test("toRegistryImports writes the icon placeholder back to the upstream path", () => {
  assert.equal(
    toRegistryImports(
      'import { IconPlaceholder } from "@athene-x/ui/internal/icon-placeholder"'
    ),
    'import { IconPlaceholder } from "@/app/(create)/components/icon-placeholder"'
  )
})

test("loadRegistryItems maps upstream files into src and keeps our utils", async () => {
  const items = await loadRegistryItems()
  const button = items.find((item) => item.name === "button")
  assert.equal(button?.files?.[0]?.path, "src/components/button.tsx")
  assert.equal(button?.meta, undefined)
  const utils = items.filter((item) => item.name === "utils")
  assert.equal(utils.length, 1)
  assert.equal(utils[0]?.files?.[0]?.path, "src/lib/utils.ts")
})

test("loadRegistryItems rejects other duplicate names", async () => {
  await assert.rejects(
    () =>
      mergeItems(
        [{ name: "dialog", type: "registry:ui" }],
        [{ name: "dialog", type: "registry:ui" }]
      ),
    /dialog/
  )
})
```

- [ ] **Step 2: รัน** `node --test scripts/registry.test.ts` คาดว่า FAIL

- [ ] **Step 3: เขียน `scripts/registry-items.ts`** `import` ไฟล์ `_registry.ts` ของต้นทางตรง ๆ (Node ลบ type import ให้เอง), map `files[].path` จาก `ui/` → `src/components/`, `hooks/` → `src/hooks/`, `lib/` → `src/lib/`, ลบ `meta`, export `mergeItems(upstream, ours)` ที่ throw เมื่อชื่อซ้ำนอก `OUR_OVERRIDES` แล้วแก้ `toRegistryImports` ใน `src/lib/registry.ts`

- [ ] **Step 4: ปรับ test เดิม** "registry items list every package file they import" ให้อ่านจาก `loadRegistryItems()` แทน `registry.json`

- [ ] **Step 5: รัน test ซ้ำ** คาดว่า PASS ทั้งไฟล์

- [ ] **Step 6: `pnpm check` ผ่าน แล้ว commit** `git commit -m "feat(ui): merge upstream registry items with ours"`

### Task 6: Build registry ต่อ style

**Files:**

- Modify: `packages/ui/scripts/build-registry.ts`, `turbo.json` (`registry:build` inputs เพิ่ม `upstream/**`)
- Create: `packages/ui/scripts/build-registry.test.ts`

**Interfaces:**

- Consumes: `loadRegistryItems` (Task 5), `STYLES`, `loadStyleMap`, `styleSource`, `CLI_NAMES` (Task 3), `toRegistryImports`, `toRegistryTarget`
- Produces: `buildStyle(style: StyleName, items: RegistryItem[], outDir: string): Promise<void>` และโครงผลลัพธ์ `<out>/registry.json`, `<out>/base-<style>/<name>.json`, `<out>/radix-<style>/<name>.json`

- [ ] **Step 1: เขียน test ที่ fail** `scripts/build-registry.test.ts` รัน build ทั้งชุดลง temp dir ครั้งเดียวใน `before` (ตั้ง `REGISTRY_URL=https://example.test/r`)

```ts
test("writes every item for every style, and radix copies", async () => {
  for (const style of STYLES) {
    const button = await readJson(`base-${style}/button.json`)
    assert.deepEqual(await readJson(`radix-${style}/button.json`), button)
  }
  assert.equal(existsSync(path.join(out, "button.json")), false)
})

test("styles differ and resolve every cn- name", async () => {
  const nova = (await readJson("base-nova/button.json")).files[0].content
  const lyra = (await readJson("base-lyra/button.json")).files[0].content
  assert.match(nova, /rounded-lg/)
  assert.match(lyra, /rounded-none/)
  for (const name of nova.match(/\bcn-[a-z0-9-]+/g) ?? []) {
    assert.ok(CLI_NAMES.has(name), name)
  }
})

test("links dependencies inside the same style", async () => {
  const dialog = await readJson("base-maia/dialog.json")
  assert.ok(
    dialog.registryDependencies.includes(
      "https://example.test/r/base-maia/button.json"
    )
  )
  assert.match(
    dialog.files[0].content,
    /from "@\/components\/athene-x\/button"/
  )
  assert.match(
    dialog.files[0].content,
    /from "@\/app\/\(create\)\/components\/icon-placeholder"/
  )
})
```

- [ ] **Step 2: รัน** `node --test scripts/build-registry.test.ts` คาดว่า FAIL

- [ ] **Step 3: เขียน `buildStyle`** ต่อ style: คัดลอก `src/{components,hooks,lib}` ลง temp root โดยไฟล์ `.tsx` ผ่าน `styleSource`, เขียน `registry.json` ของ temp root จาก items, รัน `pnpm exec shadcn build registry.json -o <tmp-out>` ด้วย `cwd` เป็น temp root, แล้ว `finalize` ที่มีอยู่โดยเปลี่ยน URL ของ dependency เป็น `${registryUrl}/base-${style}/${name}.json` เขียนผลลง `base-<style>/` และสำเนาเดียวกันลง `radix-<style>/` คง `tokensItem()` เดิม (Task 2 ตัด token ที่ต้นทางไม่ใช้แล้ว) และลบ `themeItems()` ออก

- [ ] **Step 4: เพิ่มการตรวจตอน build** ต่อจาก leftover check เดิมของ `@athene-x/ui`: ถ้าเนื้อหา item ใดมีชื่อ `cn-*` ที่ไม่อยู่ใน `CLI_NAMES` ให้ throw พร้อมชื่อ item, style และชื่อนั้น

- [ ] **Step 5: รัน test ซ้ำ** คาดว่า PASS แล้วรัน `REGISTRY_URL=https://athene-x.github.io/ui/r pnpm --filter @athene-x/ui registry:build` คาดว่าเขียน 16 โฟลเดอร์ใต้ `apps/web/public/r`

- [ ] **Step 6: `pnpm check` ผ่าน แล้ว commit** `git commit -m "feat(ui)!: build the registry once per shadcn style" -m "BREAKING CHANGE: items move from /r/<name>.json to /r/<base-style>/<name>.json."`

### Task 7: เทียบกับที่ shadcn เผยแพร่

**Files:**

- Create: `packages/ui/scripts/compare-upstream.ts`, `packages/ui/scripts/compare-upstream.test.ts`
- Modify: `packages/ui/package.json` (script `upstream:compare`), `packages/ui/UPSTREAM.md`

**Interfaces:**

- Consumes: ผล build ของ Task 6
- Produces: `normalizeItemSource(source: string, style: string): Promise<string>` และคำสั่ง `pnpm --filter @athene-x/ui upstream:compare [style...]` (ไม่ระบุ = ทุก style)

- [ ] **Step 1: เขียน test ที่ fail** ใน `compare-upstream.test.ts`: `normalizeItemSource` ของบรรทัด `import { Button } from "@/registry/base-nova/ui/button"` (แบบของ shadcn) และ `import { Button } from "@/components/athene-x/button"` (แบบของเรา) ได้ผลเท่ากัน และผลผ่าน oxfmt แล้ว

- [ ] **Step 2: รัน** คาดว่า FAIL แล้วเขียน `normalizeItemSource` (แปลง import ระหว่างไฟล์ทั้งสองแบบเป็นรูปกลาง `@/ui/<name>` แล้ว format ด้วย oxfmt) รันซ้ำจน PASS

- [ ] **Step 3: เขียน `compare-upstream.ts`** ต่อ style ต่อ item ของต้นทาง ดึง `https://ui.shadcn.com/r/styles/base-<style>/<name>.json` เทียบเนื้อหาหลัง normalize, `dependencies` และ `registryDependencies` (ของเราตัด URL เหลือชื่อก่อนเทียบ) ไฟล์ที่อยู่ในหัวข้อ Patches ของ `UPSTREAM.md` รายงานเป็น "known" ไม่นับเป็นความต่าง จบด้วย exit code 1 เมื่อมีความต่างที่ไม่รู้

- [ ] **Step 4: รัน** `pnpm --filter @athene-x/ui upstream:compare` คาดว่าไม่มีความต่างที่ไม่รู้ ถ้ามี ให้หาสาเหตุใน build หรือ normalize ก่อน ห้ามเพิ่มไฟล์ลง Patches เพื่อให้ผ่าน

- [ ] **Step 5: เพิ่มคำสั่งนี้ในขั้นตอนอัปเดตของ `UPSTREAM.md`, `pnpm check` ผ่าน แล้ว commit** `git commit -m "test(ui): compare built items with shadcn's published registry"`

### Task 8: ทดสอบการติดตั้งจริง

**Files:**

- Modify: `packages/ui/scripts/test-registry.ts`

**Interfaces:**

- Consumes: ผล build ของ Task 6

- [ ] **Step 1: ให้ server ตอบ path ซ้อน** เปลี่ยน `path.basename(request.url)` เป็น path เต็มใต้ registry dir (กันออกนอก dir ด้วย `path.relative` ที่ไม่ขึ้นต้น `..`)

- [ ] **Step 2: client สองแบบ** ทั้งคู่ใช้ `"registries": { "@athene-x": "<server>/{style}/{name}.json" }` และติดตั้ง `@athene-x/button`, `@athene-x/dialog`, `@athene-x/dropdown-menu`:
  - **ก** CSS เปล่า, `style: "base-nova"`, `iconLibrary: "lucide"`, ไม่ตั้ง `rtl`, มี `lucide-react` ใน `dependencies`
  - **ข** มี theme ของตัวเอง (`ownThemeCss` เดิม), `style: "base-lyra"`, `iconLibrary: "tabler"`, `rtl: true`, `menuColor: "inverted"`, มี `@tabler/icons-react` ใน `dependencies`

- [ ] **Step 3: การตรวจ** แทน check เดิมที่อ้าง `aspect-ratio`, `theme-bold` และ `--brand`:
  - typecheck ผ่าน
  - ไฟล์อยู่ใน `src/components/athene-x`
  - ไม่มี `IconPlaceholder` และไม่มี `cn-[a-z]` ในไฟล์ที่ติดตั้ง
  - ก มี `ml-auto` ใน `dropdown-menu.tsx` และ import จาก `lucide-react`
  - ข มี `ms-auto` และ import จาก `@tabler/icons-react`
  - `button.tsx` ของ ก มี `rounded-lg` ของ ข มี `rounded-none`
  - ข คงทุกบรรทัดของ `ownTheme`
  - `lib/utils.ts` ของ client ไม่ถูกแตะ

- [ ] **Step 4: รัน** `pnpm --filter @athene-x/ui registry:test` คาดว่าทุกข้อ PASS

- [ ] **Step 5: commit** `git commit -m "test(ui): install per-style items into two client projects"`

### Task 9: ตรวจขั้น M1 ทั้งชุด

- [ ] **Step 1:** `pnpm check` ผ่าน (8 project ของ Storybook, unit test, lint, typecheck, format)
- [ ] **Step 2:** `REGISTRY_URL=https://athene-x.github.io/ui/r pnpm --filter @athene-x/ui registry:build` สำเร็จ
- [ ] **Step 3:** `pnpm --filter @athene-x/ui registry:test` ผ่าน
- [ ] **Step 4:** `pnpm --filter @athene-x/ui upstream:compare` ไม่มีความต่างที่ไม่รู้
- [ ] **Step 5:** รายงานจำนวนข้อยกเว้น a11y ต่อ style และรายการ Patches ใน `UPSTREAM.md` ให้เจ้าของงานดู ก่อนเริ่มเขียนแผน M2

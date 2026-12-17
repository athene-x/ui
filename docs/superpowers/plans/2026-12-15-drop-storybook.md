# เอา Storybook ออกจาก packages/ui แล้วทดสอบแบบ shadcn Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `pnpm check` ไม่มี Storybook และไม่มี matrix 8 style ใน browser: พฤติกรรมของเราอยู่ใน `*.browser.test.tsx` (nova) หน้าตาและ contrast ทุก style อยู่ใน smoke suite นอก `pnpm check` และคนดู component ใน `apps/web`

**Architecture:** สอง config ของ Vitest browser mode (Playwright Chromium, network lock เดิม, `atheneStyle`) `vitest.config.ts` มี project `browser` (nova, `src/**/*.browser.test.tsx`) ส่วน `vitest.smoke.config.ts` มี `smoke:<style>` × 8 ที่ render ทุก upstream example กับทุก export ของ `*.examples.tsx` ทั้ง light และ dark แล้วรัน axe และถ่ายภาพ ระหว่างย้าย project `storybook:<style>` ยังอยู่ใน `vitest.config.ts` จนถึง Task 10 แต่ละ batch ลบ story ของตัวเองพร้อมไฟล์ mapping ที่พิสูจน์ว่าไม่มี story ไหนหาย

**Tech Stack:** Vitest 5.1.2 + `@vitest/browser-playwright` 5.1.2, Playwright 1.65.2 (Chromium), `axe-core` 4.14.1, `@testing-library/dom` 10.4.2 (ตอนนี้มาทางอ้อมผ่าน Storybook แผนนี้เพิ่มเป็น devDependency ตรง), React 19, Next.js 16.5.1 (`apps/web`)

**Spec:** `docs/superpowers/specs/2026-12-15-drop-storybook-design.md` (อนุมัติแล้ว แผนนี้ไม่เปิดการตัดสินใจในนั้นใหม่) house rules: `docs/superpowers/plans/2026-12-15-shadcn-rebuild-m3c.md` (Global Constraints) และ `.superpowers/sdd/2026-12-15-shadcn-rebuild-m3c/recipe.md` ส่วน A

**ตรวจตอนเขียนแผน (ต่างจาก spec):** (1) มีไฟล์ story 79 ไฟล์ ไม่ใช่ 75: ของ component 75 ไฟล์ (เป็นของเรา 12 ห่อต้นทาง 63) และอีก 4 ไฟล์ `src/internal/story.stories.tsx`, `src/examples/style.stories.tsx`, `src/examples/upstream.stories.tsx`, `src/hooks/use-enclosing-field.stories.tsx` ทั้ง 79 ไฟล์มีเจ้าของในแผน (2) มี `src/examples/*-example.tsx` 57 ไฟล์ ไม่ใช่ 61 runner จึงใช้ glob ไม่ hardcode จำนวน (3) play ที่ไม่ห่อ `referencePlay` รันทุก style โดยตั้งใจ ได้แก่ `…MatchesUpstream`, `<Name>FollowsStyle`, `<Name>ClassNameWins`, `…InEveryStyle` และ hover ที่ park pointer ไว้ให้ axe ตรวจ แผนย้ายไปเป็น test ใน nova (คำถามข้อ 1 ท้ายแผน) (4) 62 ไฟล์ของตัวห่อมี replica ของต้นทาง (`// upstream-replica:`) ส่วนของเราไม่มี (5) `scripts/own.ts` กันเฉพาะ `stories|type-test` ดังนั้นไฟล์ test หรือ example ใหม่จะถูกนับเป็น component ของเรา (6) `checkPreviewCss` ผูกกับ `.storybook/preview.css` (7) upstream example 22 ไฟล์ไม่มี `"use client"`

**Workspace:** `.superpowers/sdd/2026-12-15-drop-storybook/` (git ไม่ติดตาม) ก่อน Task 1 controller เขียน `recipe.md` ตามหัวข้อ "Recipe ของแผนนี้" และเปิด `progress.md` แต่ละ batch เขียน `mapping-task-<n>.md`

**วิธีรัน:** ทีละ task ไม่มี worktree คู่ขนาน implementer ใช้ **opus** review ต่อ task ใช้ **sonnet** final review ใช้ **fable** ไม่ push ไม่แตะ `main` ทำงานบน `rebuild/shadcn-base`

**ค้างอยู่ตอนเริ่ม:** M3c หยุดหลัง Task 4 (`4d0e413`) และกลับมาทำหลัง Task 11 งาน demo D1 อยู่ที่ `92c2603` โดย fable re-review ของ commit นั้นถูกหยุดก่อนมีรายงาน **ยังเปิดอยู่** และ hydration error ใน dev จาก `SidebarInset render={<div/>}` ยังไม่ได้ยืนยัน `apps/web/AGENTS.md` ที่แก้ค้างมาจาก `next dev` ไม่ใช่งานของแผนนี้ ห้าม commit

## Global Constraints

- `pnpm check` = lint, typecheck, format, Node guard และ browser test ใน style เดียว (nova) ไม่มี Storybook ไม่มี matrix ต่อ style
- browser test: Vitest browser mode + `@vitest/browser-playwright`, Chromium, `--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1`; transform style คือ `scripts/vite-style-plugin.ts` (`atheneStyle`); project ปกติใช้ nova
- axe เรียก `axe-core` ตรง ข้อยกเว้นอยู่ที่ `src/examples/a11y-exceptions.ts` ที่เดียว ใช้กับ component หรือ example ของต้นทางเท่านั้น (D5) แยกต่อ style key เดิม (`<Name>Light`, `<Name>Dark`) และข้อยกเว้นที่ไม่ล้มแล้วต้อง error ของเราไม่มีข้อยกเว้น สูตร C ยังใช้: หน้าตาของต้นทางที่ไม่ผ่าน contrast ภายใน component ของเราให้อยู่ใน container `hidden` พร้อม comment ห้ามทับกฎ
- ห้ามแก้ `src/examples/*-example.tsx` (vendor มา) `upstream/**` `legacy/**` และห้ามเปลี่ยน API หรือหน้าตาของ component ถ้าการย้ายเจอความล้มจริง ให้รายงาน ไม่แก้อ้อม
- smoke run เต็มรอบแรกต้องเขียวทุก style
- `.examples.tsx` เป็น component ธรรมดาที่ไม่มี fixture สำหรับ test (ต้อง render ใน demo ได้) และไม่อยู่ใน registry item
- D3 เพิ่มอย่างเดียว ไม่ push ไม่แตะ `main` code docs และ commit เป็นภาษาอังกฤษ ไม่มีชื่อโปรเจกต์ภายใน
- Next.js ใน `apps/web` ใหม่กว่าความรู้ของ model: อ่าน `node_modules/next/dist/docs/` ก่อนเขียนโค้ด app router
- **บั๊กหน้าตาที่รู้แล้ว ยกไปไม่แก้:** badge ที่ใช้ `ms-auto` ใน accordion `InCard` ลอยกลางแถว ให้ย้ายตามเดิมเป็น example `InCard` บันทึกใน mapping ของ Task 7 และรายงานสุดท้าย
- **การรันระหว่าง task:** รันเฉพาะ test ที่แตะ (project `browser` + ไฟล์นั้น) กับ Node guard, typecheck, lint, format ส่วน `pnpm check` เต็มรันเฉพาะใน Task 1, 10 และ 11
- **ไฟล์กลางที่ห้ามแตะจนถึง Task 10:** `src/internal/story.ts`, `.storybook/**` และ source ของ component (`scripts/stories.test.ts` แก้ได้เฉพาะใน Task 1 ตาม Step 6) batch ที่จำเป็นต้องแตะไฟล์อื่นนอกรายการของตัวเองให้หยุดแล้วรายงาน BLOCKED
- งานที่เปลี่ยนสิ่งที่มองเห็นต้องแนบภาพของ example ตัวเอง (nova และ lyra) มาในรายงาน และ reviewer ต้องเปิดดู
- ความล้มในชุดเต็มที่รันเดี่ยวแล้วผ่าน ต้องระบุชื่อ (test, style, ข้อความ) ห้ามเรียกว่า "flake ที่รู้จัก"

## Review Focus

1. **smoke ข้ามบางตัวไปเงียบ ๆ:** glob ว่าง, export ที่ไม่ใช่ component, key ของข้อยกเว้นสะกดผิดจนไม่เคยถูกใช้ หรือ style ที่ไม่ได้รัน ทั้งหมดนี้ต้องทำให้ล้ม → `scripts/smoke.test.ts` (`expectedShots`, `missingShots`, ทุก key มี example จริง) กับการนับภาพใน `scripts/smoke.ts` (Task 1)
2. **สถานะรั่วข้าม test:** pointer ค้าง `:hover`, class `dark`, portal หรือ toast ที่ค้าง, ชุดข้อความของ `warnOnce` → `test.browser.test.tsx` คู่ `pointer left over` / `next test starts unhovered`, `dark does not leak`, `portals are removed`, `warnings reset`, `render and a real click log nothing` (Task 1)
3. **Vite cache เย็น:** dep ที่เจอระหว่างรันทำให้ Vite reload แล้ว run ล้ม (M3c Task 3 I1) → `axe-core` และ `@testing-library/dom` อยู่ใน `OPTIMIZE_DEPS` ที่ทั้งสอง config ใช้ร่วมกัน และ Task 1 ล้าง cache ก่อนรันหนึ่งครั้ง
4. **example ที่ import ของ test:** demo build พังหรือดึง vitest เข้า bundle → guard `examples import no test code` ใน `scripts/tests.test.ts` (Task 1) และ `STYLE=lyra` build (Task 9)
5. **registry แจกไฟล์ test:** item ที่ list `*.browser.test.tsx`, `*.examples.tsx` หรือ `*.stories.tsx` → `registry.test.ts` `no item ships a test, example or story file` (Task 1)

---

## Recipe ของแผนนี้ (controller เขียนลง `recipe.md` ก่อน Task 1)

ส่วน A ของ recipe M3c ยกมาทั้งหมด ยกเว้นข้อ 2, 10, 15 ที่ส่วน H ด้านล่างแทน ไม่ยกส่วน B (สูตรสร้าง component) เพราะแผนนี้ไม่สร้าง component ส่วน C ยกเฉพาะข้อเรื่อง popup (รอให้มองเห็นและ focus อยู่ข้างในก่อนกด), alert ที่หายต้องรอด้วย `waitFor`, ตัวคุมบวก, `hidden` container และ "ห้ามกลืน children" ส่วน E ยกมาโดยเปลี่ยน "legacy story table" เป็น "mapping file"

**ส่วน H: วิธีย้าย story หนึ่งไฟล์** ทำทีละไฟล์ของ batch

1. อ่านไฟล์ story ทั้งไฟล์ แต่ละ `export const` ได้หนึ่งแถวใน mapping ต้องเลือกปลายทางหนึ่งอย่าง หรือหลายอย่างโดยคั่นด้วย `;`
   - **play ที่ทดสอบพฤติกรรมหรือ markup ที่เราเพิ่ม** (ห่อ `referencePlay`) → test ใน `src/components/<name>.browser.test.tsx` assertion เดิม px ของ nova
   - **play ที่รันทุก style** (`…MatchesUpstream`, `…FollowsStyle`, `…ClassNameWins`, `…InEveryStyle`, hover ที่ park pointer) → test ใน nova ถ้าเดิมมี axe ตรวจสถานะ hover ให้เรียก `expectNoAxeViolations()` หลัง `parkPointer` ส่วน replica ของต้นทางยกมาทั้งบล็อกพร้อม comment `upstream-replica` (มี `replicas.test.ts` คุมอยู่) ใน mapping ใส่หมายเหตุ `every style → nova`
   - **render ที่แสดงสิ่งที่เป็นของเรา** (`Matrix`, variant, size, option ของเรา และ fixture ที่ demo ใช้) → export ใน `src/components/<name>.examples.tsx` ส่วน `MatrixDark = inDark(Matrix)` ไปที่ "smoke dark of `Matrix`"
   - **play ที่เปิด popup ไว้ให้ axe ตรวจทุก style** → ถ้า component รับ `defaultOpen` ให้เป็น example ที่ render เปิดอยู่ ถ้าไม่รับ ให้เป็น test ที่เปิดแล้วเรียก `expectNoAxeViolations()` (nova)
   - **markup ที่ผิดโดยตั้งใจ, warning, misuse** → test เท่านั้น ห้ามอยู่ใน example
   - **ทดสอบพฤติกรรมต้นทางซ้ำในส่วนที่เราไม่ได้แก้** หรือ render ที่ใช้แต่ prop ของต้นทาง → `dropped` พร้อมเหตุผลหนึ่งบรรทัด หรือ `upstream <Name>Example` ถ้า example ของต้นทางครอบไว้แล้ว
2. ตัวห่อที่ไม่มีอะไรของเราเพิ่ม ไม่ต้องมี `.examples.tsx` ถ้าทุกแถวเป็น `dropped`/`upstream` ก็ไม่ต้องมี `.browser.test.tsx` component ของเราต้องมีทั้งสองไฟล์ (guard)
3. รูปของ `.examples.tsx`: มีเฉพาะ `export function <PascalName>() { … }` ที่ไม่รับ argument ไม่มี default export ไม่ import จาก `vitest`, `@testing-library/*`, `vitest/browser` หรือ `../internal/test` (guard) ใช้ prop ของ component ตามชื่อปัจจุบัน
4. รูปของ test: `test("<behaviour in words>", async () => { const { canvas } = await render(<X />) … })` เป็นภาษาอังกฤษ ชื่อ test เล่าสิ่งที่ assertion พิสูจน์ ห้ามมี `.only`, `.skip`, `.todo`, `skipIf` (guard)
5. ลบไฟล์ story ด้วย `git rm` แล้วเขียนแถว mapping:

```markdown
| story file            | story                | moves to                                                                    | note               |
| --------------------- | -------------------- | --------------------------------------------------------------------------- | ------------------ |
| tag-input.stories.tsx | Paste                | test tag-input.browser.test.tsx › pastes a comma list as tags               |                    |
| tag-input.stories.tsx | Matrix               | example tag-input.examples.tsx › Matrix                                     |                    |
| badge.stories.tsx     | BadgeMatchesUpstream | test badge.browser.test.tsx › renders as upstream's badge without our props | every style → nova |
```

6. ตรวจว่าครบ (reviewer รันซ้ำ): `git show <BASE>:packages/ui/<path> | grep -c '^export const'` ต้องเท่ากับจำนวนแถวของไฟล์นั้นใน mapping

**คำสั่ง** (รันจาก root):

- test ที่แตะ: `pnpm --filter @athene-x/ui exec vitest run --project browser src/components/<name>.browser.test.tsx …`
- example ที่แตะ (nova + lyra พร้อมภาพ): `pnpm --filter @athene-x/ui exec node scripts/smoke.ts --project smoke:nova --project smoke:lyra -t "<Component>/"` (รอบบางส่วนไม่ตรวจความครบ และพิมพ์ว่า partial)
- story ที่ยังเหลือ (เฉพาะเมื่อแตะไฟล์ที่ story import ซึ่งตามกติกาไม่ควรเกิด): `pnpm --filter @athene-x/ui exec vitest run --project storybook:nova <story files>` หาไฟล์ด้วย `git -C packages/ui grep -l '<module>' -- 'src/**/*.stories.tsx'`
- Node guard: `pnpm --filter @athene-x/ui exec node --test scripts/*.test.ts`
- `pnpm --filter @athene-x/ui lint`, `pnpm --filter @athene-x/ui typecheck`, `pnpm format` แล้ว `pnpm format:check`

**รายงาน:** ลง `task-<n>-report.md` สถานะตามส่วน E path ของ mapping, ผลของคำสั่งด้านบน, path ภาพ nova/lyra, แถว `every style → nova` ทั้งหมด และความล้มที่ย้ายแล้วเจอ (รายงานเท่านั้น ไม่แก้)

---

## Tasks

### Task 1: โครงสร้าง test, smoke runner, guard พิสูจน์ด้วย `tag-input` และ `badge`

**Files:**

- Create: `packages/ui/scripts/vitest-browser.ts`, `packages/ui/vitest.smoke.config.ts`, `packages/ui/src/internal/test.tsx`, `packages/ui/src/internal/test.css`, `packages/ui/src/internal/test.browser.test.tsx`, `packages/ui/src/internal/smoke.test.tsx`, `packages/ui/scripts/examples.ts`, `packages/ui/scripts/smoke.ts`, `packages/ui/scripts/smoke.test.ts`, `packages/ui/scripts/tests.test.ts`, `packages/ui/src/components/{tag-input,badge}.{browser.test,examples}.tsx`
- Modify: `packages/ui/vitest.config.ts`, `packages/ui/package.json`, `packages/ui/scripts/{own.ts,own.test.ts,replicas.test.ts,registry.test.ts,stories.test.ts,vite-style-plugin.ts,vite-style-plugin.test.ts,vendor-upstream.ts}`, `.gitignore`, `.oxfmtrc.json`, `.oxlintrc.json`, `pnpm-lock.yaml`
- Delete: `packages/ui/src/components/{tag-input,badge}.stories.tsx`, `packages/ui/src/examples/upstream.stories.tsx`, `packages/ui/src/examples/style.stories.tsx`
- Mapping: `mapping-task-1.md` (tag-input, badge, style, upstream)

**Interfaces:**

- Produces `scripts/vitest-browser.ts`: `OPTIMIZE_DEPS: string[]` (รายการเดิมใน `vitest.config.ts` + `"axe-core"`, `"@testing-library/dom"`); `browserOptions(): BrowserConfigOptions` (playwright provider ที่มี host-resolver-rules, headless, chromium หนึ่งตัว)
- Produces `src/internal/test.tsx` (import `./test.css`; ลงทะเบียน `afterEach(cleanup)` ตอนโหลด):
  - `render(ui: React.ReactElement, options?: { theme?: "light" | "dark" }): Promise<Rendered>` ทำตามลำดับ: `releasePointer()`, `resetWarnings()`, ตั้ง class `dark` บน `<html>` ตาม theme แล้ว mount ด้วย `createRoot` ใต้ `act` ห่อด้วย `<div className="bg-background p-4 font-sans text-foreground antialiased">` (เท่ากับ decorator ของ `.storybook/preview.tsx`)
  - `type Rendered = { container: HTMLElement; canvas: BoundFunctions<typeof queries>; rerender(ui: React.ReactElement): Promise<void>; unmount(): Promise<void> }`
  - `cleanup(): Promise<void>`: unmount ทุก root, ลบทุก node ใต้ `body` ที่ไม่ได้อยู่ตั้งแต่ก่อน test แรก (portal, toast), ถอด `dark`
  - ยกจาก `story.ts` (ชื่อและพฤติกรรมเดิม แค่เปลี่ยน import): `settled`, `box`, `wait`, `resetWarnings`, `silenceWarnings`, `spyOnConsole`, `expectClosed`, `Snapshot`, `snapshot`, `expectSameSnapshot`, `parkPointer` (ไม่มีกรณี "ไม่มี pointer" ถ้า `vitest/browser` โหลดไม่ได้ให้ throw), `releasePointer` ไม่มี `referencePlay`, `inDark`, `underVitest`
  - `axeViolations(context: axe.ElementContext, disabledRules?: readonly string[]): Promise<axe.Result[]>` ใช้ default rule set ของ axe และ exclude `[data-slot="example"] > div:not([data-slot])` เสมอ; `expectNoAxeViolations(root?: Element): Promise<void>`
- แปลงจาก `storybook/test`: `canvas` → `(await render(…)).canvas`; `canvasElement` → `container`; `expect`, `vi`, `test`, `beforeEach` จาก `vitest` (matcher ของ jest-dom ใช้กับ `expect` ได้ใน browser mode); `waitFor`, `screen`, `within` จาก `@testing-library/dom`; `fn()` → `vi.fn()`; `spyOn` → `vi.spyOn`; `userEvent` จาก `vitest/browser` (event จริง) ก่อนใช้ให้ยืนยันชื่อเมธอดใน `node_modules/@vitest/browser/context.d.ts` ถ้า port ใดพึ่ง event สังเคราะห์ของ testing-library (`userEvent.setup({ pointerEventsCheck: 0 })`) ให้ใช้ `@testing-library/user-event` 14.6.13 (เพิ่ม devDependency ตอนต้องใช้ครั้งแรก) แล้วจดใน report; `beforeEach: silenceWarnings` → `beforeEach(silenceWarnings)`
- Produces `scripts/examples.ts` (pure ไม่มี side effect): `exampleName(file: string): string` (`sidebar-floating-example.tsx` → `"SidebarFloating"` ใช้กฎเดียวกับ vendor); `exampleExports(source: string): string[]` (ชื่อจาก `export function <Name>(`); `UPSTREAM_GLOB = "../examples/*-example.tsx"`, `OURS_GLOB = "../components/*.examples.tsx"`; `shotId(component: string, example: string, mode: "light" | "dark"): string`
- Produces smoke: ชื่อ test `"<Component>/<Example> <mode>"` (upstream: `"<Name>/<Name>Example <mode>"`); ภาพที่ `packages/ui/.smoke/<style>/<shotId>.png`; `scripts/smoke.ts` ส่ง argument ต่อให้ vitest
- Produces guard: `ownComponents()` ไม่นับ `*.browser.test.tsx`, `*.examples.tsx`

- [ ] **Step 1: วัดเวลาก่อนเริ่ม** `time pnpm check` ที่ HEAD ยังไม่แก้อะไร จดเวลาจริงลง `progress.md` ถ้าแดง (HEAD ยังไม่เคยผ่าน check เต็มหลัง `4d0e413` ถูก amend และหลัง commit ของ demo) ให้จดชื่อความล้มแล้วหยุด รายงาน BLOCKED
- [ ] **Step 2: guard ให้ล้มก่อน** ใน `own.test.ts` fixture เพิ่ม `timeline.browser.test.tsx`, `timeline.examples.tsx` และคาดว่าไม่ถูกนับ ใน `ownCodeFiles` ก็เช่นกัน เพิ่ม test `every own component has tests and examples, or its stories` (ระหว่างย้าย มี `<name>.stories.tsx` หรือมีครบทั้ง `.browser.test.tsx` และ `.examples.tsx`) ใน `registry.test.ts` เพิ่ม test `no item ships a test, example or story file` ที่อ่าน `registry.json` แล้ว assert ว่าไม่มี path ไหนตรง `/\.(browser\.test|examples|stories)\.tsx$/` และเปลี่ยนตัวอย่างของ `toRegistryTarget` เป็น `.browser.test.tsx` ใน `vite-style-plugin.test.ts` เพิ่มกรณีว่า `src/internal/test.css` ที่ไม่มี marker ต้อง throw รัน `node --test scripts/own.test.ts scripts/registry.test.ts scripts/vite-style-plugin.test.ts` ต้อง FAIL
- [ ] **Step 3: ให้ guard ผ่าน** `own.ts` บรรทัด 38 และ 102 กันเพิ่ม `browser\.test|examples` ส่วน `checkPreviewCss` ให้ตรวจทั้ง `.storybook/preview.css` และ `src/internal/test.css` แล้วรันซ้ำต้อง PASS
- [ ] **Step 4: เขียน `scripts/smoke.test.ts` ให้ล้มก่อน** มี test `exampleName follows vendor naming`, `exampleExports reads named function exports`, `expectedShots counts upstream and ours × 2 modes × 8 styles`, `missingShots lists every absent shot`, `every a11y exception key names an upstream example and a mode` (ทุก key ใน `a11yExceptions` ตรง `exampleName(file) + ("Light" | "Dark")` ของไฟล์ที่มีอยู่จริง), `the runner globs exactly UPSTREAM_GLOB and OURS_GLOB` และ `every examples file exports only argument-less PascalCase functions` รันต้อง FAIL
- [ ] **Step 5: เขียน `scripts/examples.ts`, `vitest-browser.ts`, `test.css`, `test.tsx`, `vitest.smoke.config.ts`, `smoke.test.tsx`, `smoke.ts`**
  - `test.css` = เนื้อหาของ `.storybook/preview.css` (import globals, `@source not` ของ `legacy` และ `upstream`, marker) โดยแก้ path ให้นับจากไฟล์นี้
  - `vitest.config.ts`: เพิ่ม project `browser` (`atheneStyle({ style: "nova" })`, `include: ["src/**/*.browser.test.tsx"]`, `browserOptions()`, `testTimeout: 60_000` จนถึง Task 10 เพราะยังรันพร้อม storybook 8 browser แล้ว Task 10 จึงกลับไปใช้ค่าปกติ) ไว้ข้าง `storybook:<style>` ที่ยังคงอยู่ ส่วน `optimizeDeps.include` ใช้ `OPTIMIZE_DEPS`
  - `vitest.smoke.config.ts`: `smoke:<style>` × `STYLES`, `include: ["src/internal/smoke.test.tsx"]`, `testTimeout: 60_000`
  - `smoke.test.tsx`: `import.meta.glob` (ตัวอักษรตรงกับค่าคงที่) แบบ eager ทุก example × `light`/`dark` → `render`, รอ `settled` ของทุก animation ใน document, `axeViolations` โดยปิดกฎของ `a11yExceptions[<Name><Mode>]` ที่ใช้กับ `__ATHENE_STYLE__` (เฉพาะ upstream) แล้ว `expect(violations).toEqual([])`, ตรวจข้อยกเว้นที่ไม่จำเป็นแล้ว (ยก `expectExceptionsNeeded` มาจาก template ใน `vendor-upstream.ts` แต่ไม่ต้องมี selector ของ Storybook) แล้ว `page.screenshot({ path })` ทั้งหน้า (ถ้าถ่ายแค่ `container` จะไม่ติด popup ที่ portal ออกไป เช่น example ที่ `defaultOpen`) นอกจากนี้มี test `renders its own style` ที่ยกตาราง `expected` และการวัด Button จาก `style.stories.tsx` มาทั้งชุด
  - `smoke.ts`: ล้าง `.smoke/` แล้วรัน `vitest run --config vitest.smoke.config.ts <args>` เมื่อไม่มี args ตรวจ `missingShots(expectedShots(…), files)` ต่อ จากนั้นเขียน `.smoke/index.html` (แถวละ example, คอลัมน์ละ style, light กับ dark) แล้ว exit ด้วยค่าที่ไม่ใช่ 0 ถ้า vitest ล้มหรือมีภาพขาด
  - `package.json`: `"test:smoke": "node scripts/smoke.ts"` และ devDependency `"@testing-library/dom": "10.4.2"`; `.gitignore`, `.oxfmtrc.json`, `.oxlintrc.json` ข้าม `packages/ui/.smoke/`; รัน `pnpm install`
  - `vendor-upstream.ts`: ใช้ `exampleName` และเลิกเขียน `upstream.stories.tsx` (ลบ `upstreamStories`)
- [ ] **Step 6: `scripts/tests.test.ts`** ยก `unawaitedAlertChecks` และ `topLevelRedefinitions` จาก `stories.test.ts` (copy ไป ห้าม import) ใช้กับ `**/*.browser.test.tsx` และ `src/internal/test.tsx` โดยชื่อที่ห้ามประกาศซ้ำมาจาก export ของ `test.tsx` และมี guard เพิ่ม: `only the smoke runner and the vendor script read a11y-exceptions`, `only test.tsx and the smoke runner import axe-core`, `no focused or skipped tests`, `examples import no test code` แต่ละ guard ต้องมีกรณีบวกและกรณีลบแบบ `stories.test.ts` ทุก glob ต้อง assert ว่าเจอไฟล์อย่างน้อยหนึ่งไฟล์ ส่วน `replicas.test.ts` ให้อ่านทั้ง `*.stories.tsx` และ `*.browser.test.tsx` และเพิ่ม `REPLICATED` (รายการ `<file> <Name…>` ของทุก marker ที่มีตอนนี้ เขียนลงไปตรง ๆ) พร้อม test `replica coverage does not shrink` ที่เทียบชุดที่เจอกับ `REPLICATED`
- [ ] **Step 6b: `scripts/stories.test.ts` ยังอยู่จนถึง Task 10 แต่ Task 1 ทำให้มันแดง** จึงต้องแก้สามจุด: (1) guard "only upstream.stories.tsx reads the a11y exceptions" ย้ายไปอยู่ใน `tests.test.ts` (Step 6) แล้วลบออกจากไฟล์นี้ (2) รายการไฟล์ที่ยกเว้นให้เขียน `a11y` ได้ เอา `examples/upstream.stories.tsx` ออก แล้วใส่ `internal/smoke.test.tsx` กับ `internal/test.tsx` แทน (3) จุดที่ assert ว่ามีไฟล์อยู่จริง (`components/button.stories.tsx`, `components/field.stories.tsx`, `components/stepper.stories.tsx`) ให้ชี้ไปที่ `internal/story.stories.tsx` ซึ่งยังอยู่จนถึง Task 10 แล้วรัน `node --test scripts/stories.test.ts` ต้อง PASS
- [ ] **Step 7: `src/internal/test.browser.test.tsx`** ยกจาก `story.stories.tsx` ได้แก่ `remote hosts are blocked`, `parkPointer needs a pointer`, คู่ `pointer left over the content` / `next test starts unhovered` (ต้องอยู่ติดกันตามลำดับ), `parkPointer waits for transitions`, `legacy classes are not generated` และเพิ่ม `dark does not leak` (test ที่ render แบบ `theme: "dark"` ตามด้วย test ที่คาดว่า `<html>` ไม่มี `dark`), `portals are removed` (test ที่ portal ลง `body` ตามด้วย test ที่คาดว่าไม่เหลือ), `warnings reset` (`warnOnce` เดิมเตือนซ้ำได้ใน test ถัดไป), `render and a real click log nothing` (`spyOnConsole` แล้ว render กับ click ด้วย `userEvent` ของ `vitest/browser` ต้องไม่มี `console.error` ถ้ามีคำเตือนเรื่อง `act` ให้ถอด `act` ออกจาก `render` เพราะ test ที่ใช้ `spyOnConsole` ต้องการ console ที่เงียบ) `story.stories.tsx` ยังอยู่ต่อจนถึง Task 10
- [ ] **Step 8: ย้าย `tag-input` และ `badge`** ตามส่วน H (`badge` มี hover ที่รันทุก style และ `BadgeMatchesUpstream` ที่มี replica) ลบไฟล์ story สองไฟล์นั้น รวมทั้ง `style.stories.tsx` และ `upstream.stories.tsx` เขียน mapping ทั้งสี่ไฟล์ (แถวของ upstream: `<Name>Light`/`Dark` → `smoke <Name>/<Name>Example <mode>`; แถวของ style: → `smoke renders its own style`)
- [ ] **Step 9: รันเขียว**
  - ล้าง cache ของ Vite/Vitest (`node_modules/.vite`, `node_modules/.vitest` ของ packages/ui) แล้ว `pnpm --filter @athene-x/ui exec vitest run --project browser` ต้อง PASS ในรอบแรก (Review Focus 3) ถ้ามีบรรทัด "new dependencies optimized" ให้เพิ่มชื่อนั้นลงใน `OPTIMIZE_DEPS` แล้วรันใหม่จาก cache เย็น (เพราะ project ใหม่ไม่ได้ React preset ของ Storybook ตัวที่น่าจะขาดคือ `react/jsx-runtime` และ `react/jsx-dev-runtime`)
  - `pnpm --filter @athene-x/ui test:smoke` เต็มรอบต้อง PASS ทุก style เพราะเป็นตัวแทนของ `upstream.stories.tsx` ที่ลบไปแล้ว ถ้าไม่มีภาพขาด ให้แนบ path ของ `.smoke/index.html` และภาพ tag-input/badge ใน nova กับ lyra
  - Node guard ทั้งหมดต้อง PASS
  - `time pnpm check` ต้อง PASS (มีทั้ง browser และ storybook ที่เหลือ) จดเวลาลง `progress.md`
- [ ] **Step 10: Commit** `git add -- <ไฟล์ใน Files>` แล้ว `git commit -m "test: run browser tests and an all-style smoke suite without Storybook"`

### Batch task (Task 2–8): ขั้นตอนเดียวกัน

แต่ละ batch ใช้ Interfaces ของ Task 1 (Consumes: `render`, ตัวช่วยของ `test.tsx`, `expectNoAxeViolations`, ส่วน H และคำสั่งของ recipe) และไม่ produce อะไรให้ task อื่น Files: Create `src/components/<name>.browser.test.tsx` และ `.examples.tsx` ตามที่ส่วน H กำหนด, Delete story ตามรายการ, Mapping `mapping-task-<n>.md`

- [ ] **Step 1:** ย้ายทีละไฟล์ตามส่วน H (test ก่อน example)
- [ ] **Step 2:** รัน test ใหม่ของ batch (project `browser`) ทุก test ต้อง PASS ถ้า test ใดผ่านตั้งแต่ครั้งแรก ให้แก้ assertion ชั่วคราวให้ล้มหนึ่งครั้ง (หรือถอด prop ของเรา) แล้วแปะผลไว้ใน report
- [ ] **Step 3:** smoke ของ example ใน batch (nova + lyra) ต้อง PASS และแนบภาพ
- [ ] **Step 4:** Node guard, lint, typecheck, format ต้อง PASS; จำนวนแถว mapping ต่อไฟล์ต้องตรงกับ `grep -c '^export const'`
- [ ] **Step 5:** `git rm` story ของ batch แล้ว commit by path `test: move <batch> stories to browser tests and examples`

### Task 2: component ของเรา: ฟอร์ม

Stories: `date-picker`, `time-picker`, `masked-input`, `number-field`, `file-upload`, `checkbox-group` (`src/components/<name>.stories.tsx`) และ `src/hooks/use-enclosing-field.stories.tsx` → `src/hooks/use-enclosing-field.browser.test.tsx` (เป็น hook จึงไม่มี examples) สำหรับ `file-upload` test อยู่คู่กับ `file-upload.tsx` ส่วน `file-upload-client.tsx` ไม่มีไฟล์ของตัวเอง `InField`/`InConnectedField` ทุกตัวเป็น test พร้อม `spyOnConsole`

### Task 3: component ของเรา: ข้อมูลและโครงหน้า

Stories: `data-table`, `stepper`, `timeline`, `description-list`, `page-header` หลัง batch นี้ guard ของ own ต้องผ่านโดยที่ไม่เหลือ story ของ component ของเรา `ListTableFeatures` ยังเป็น test ที่ไม่ import kit

### Task 4: ตัวห่อ: ปุ่มและช่องกรอก

Stories: `button`, `button-group`, `toggle`, `toggle-group`, `input`, `input-group`, `input-otp`, `textarea`, `label`, `field`, `checkbox`, `radio-group`, `switch`, `slider`, `native-select`, `select`

### Task 5: ตัวห่อ: overlay และ picker

Stories: `dialog`, `alert-dialog`, `sheet`, `drawer`, `popover`, `hover-card`, `tooltip`, `toast`, `combobox`, `calendar` (`spacing` ของ overlay และการรอ promise ของ `AlertDialogAction` เป็น test; popup ที่เปิดไว้ให้ axe ตรวจ ให้ทำตามส่วน H และเปิด modal ได้ครั้งละหนึ่งตัวต่อ example)

### Task 6: ตัวห่อ: เมนูและการนำทาง

Stories: `dropdown-menu`, `context-menu`, `menubar`, `command`, `navigation-menu`, `breadcrumb`, `pagination`, `tabs`, `sidebar`

### Task 7: ตัวห่อ: เนื้อหาและ layout

Stories: `accordion`, `alert`, `aspect-ratio`, `avatar`, `card`, `collapsible`, `empty`, `item`, `kbd`, `separator`, `skeleton`, `spinner`, `progress`, `table`, `scroll-area`, `resizable` ส่วน accordion `InCard` ให้เป็น example `InCard` ตามเดิมโดยไม่แก้ `ms-auto` และใน mapping ใส่ note `known look bug: badge floats mid-row (carried)` reviewer เปิดภาพเพื่อยืนยันว่าเหมือนเดิม ไม่ใช่เพื่อให้แก้

### Task 8: ตัวห่อ: แชต โค้ด และสื่อ

Stories: `attachment`, `bubble`, `message`, `message-scroller`, `questionnaire`, `trace`, `code-block`, `chart`, `carousel`, `direction`, `marker` หลัง batch นี้ `git ls-files 'packages/ui/src/**/*.stories.tsx'` ต้องเหลือเฉพาะ `src/internal/story.stories.tsx` (ตอนเขียนแผนตรวจแล้วว่ารายการของ Task 1–8 รวมกันเท่ากับ `ls src/components/*.stories.tsx` ทั้ง 75 ไฟล์พอดี)

### Task 9: demo gallery ใน `apps/web`

**Files:**

- Modify: `packages/ui/package.json` (export `"./examples/*": "./src/examples/*.tsx"`), `apps/web/src/components/shell/pages.ts` (หน้า "Components")
- Create: `apps/web/src/features/gallery/names.ts` (server-safe: `galleryNames: string[]`), `apps/web/src/features/gallery/catalog.tsx` (`"use client"`: `catalog: Record<string, { ours: Record<string, React.ComponentType>; upstream: React.ComponentType[] }>` ใช้ static import ทุกไฟล์), `apps/web/src/features/gallery/components/component-gallery.tsx` (`"use client"`), `apps/web/src/app/(demo)/components/page.tsx`, `apps/web/src/app/(demo)/components/[name]/page.tsx` (`generateStaticParams` จาก `galleryNames`), `packages/ui/scripts/gallery.test.ts`

**Interfaces:** Consumes ทุก `*.examples.tsx` (named exports) และ `src/examples/*-example.tsx` (default export) Produces route `/components` และ `/components/<name>`

- [ ] **Step 1:** อ่าน `node_modules/next/dist/docs/` ใน `apps/web` เรื่อง dynamic route, `params` และ `generateStaticParams` ก่อนเขียน
- [ ] **Step 2: guard ให้ล้มก่อน** `gallery.test.ts` มี `the gallery imports every examples file and every upstream example` (อ่าน `catalog.tsx` แล้วเทียบกับ glob) และ `galleryNames equals the catalog keys` รันต้อง FAIL
- [ ] **Step 3:** เขียนไฟล์ใน Files client boundary อยู่ใน `apps/web` ห้ามแก้ example ใน packages example ที่เปิด modal ไว้ตั้งแต่ต้นต้องไม่บังส่วนอื่นของหน้า (จะทำ route ย่อยหรือปุ่ม "Show" ก็ได้) layout ให้ builder เลือก
- [ ] **Step 4:** `gallery.test.ts` ต้อง PASS, `pnpm --filter web check` ต้อง PASS, `STYLE=nova pnpm --filter web build` และ `STYLE=lyra pnpm --filter web build` ต้อง PASS แล้วแนบภาพ `/components/badge` และ `/components/data-table` ใน nova กับ lyra (Playwright จาก scratch script ที่ชี้ไป `next start`)
- [ ] **Step 5:** commit by path `feat(web): show component examples in a gallery` (ห้ามรวม `apps/web/AGENTS.md`)

### Task 10: เอา Storybook ออก และแก้เอกสาร

**Files:**

- Delete: `packages/ui/.storybook/`, `src/internal/story.stories.tsx`, `src/internal/story.ts`, `scripts/stories.test.ts`; ลบ `packages/ui/storybook-static/` ที่ git ไม่ติดตาม
- Modify: `packages/ui/vitest.config.ts` (เหลือเฉพาะ `browser` โดยใช้ timeout ปกติ), `packages/ui/package.json` (ลบ script `storybook`, `build-storybook` และ dependency `storybook`, `@storybook/*`), `pnpm-workspace.yaml` (catalog ของ Storybook ถ้าไม่มีที่อื่นใช้ และ comment/กฎ `tsconfck` ถ้าตาม comment แล้วมันมาจาก Storybook เท่านั้น), `turbo.json` (`build-storybook`), `.gitignore`, `.oxfmtrc.json`, `.oxlintrc.json` (`storybook-static`), `packages/ui/tsconfig.json` (`include` เอา `.storybook` ออก), `scripts/own.ts`/`own.test.ts` (เลิกยอมรับ stories แทน), `scripts/replicas.test.ts` (glob เฉพาะ `*.browser.test.tsx`), `scripts/vite-style-plugin.ts`/`.test.ts` (เหลือ `test.css`), `src/examples/athene-style.d.ts`, `src/lib/warn.ts`, `apps/web/style-loader.mjs` (comment), `README.md`, `packages/ui/UPSTREAM.md`, `apps/web/README.md`, `pnpm-lock.yaml`; recipe ที่ git ไม่ติดตาม `.superpowers/sdd/2026-12-15-shadcn-rebuild-m3c/recipe.md`

- [ ] **Step 1:** ลบและแก้ตาม Files แล้ว `pnpm install`
- [ ] **Step 2:** แก้เอกสาร: README อธิบายวิธีทดสอบใหม่ (`browser` ใน `pnpm check`, `test:smoke` ตอนจบ milestone, contact sheet, gallery `STYLE=<style> pnpm --filter web dev`) UPSTREAM.md และ README ของ web เลิกพูดถึง story ส่วน recipe ของ M3c ให้เขียนข้อ A2, A10, A15, B1–B2, B6–B7, B10, ส่วน C ข้อที่เกี่ยวกับ story, ส่วน D และตารางของส่วน E ใหม่ตามส่วน H และคำสั่งของแผนนี้
- [ ] **Step 3:** `git grep -n -i -e storybook -e stories -e 'story\.ts'` เหลือได้เฉพาะ `docs/superpowers/**` (ประวัติ) และ `scripts/tests.test.ts` ถ้ามีคำว่า story ใน comment ที่อธิบายที่มา นอกนั้นต้องว่าง
- [ ] **Step 4:** Node guard ต้อง PASS แล้ว `time pnpm check` ต้อง PASS จดเวลาลง `progress.md`
- [ ] **Step 5:** commit by path `chore: remove Storybook`

### Task 11: เขียน M3c Task 5–7 ใหม่ ตรวจรวม และ final review

**Files:** Modify: `docs/superpowers/plans/2026-12-15-shadcn-rebuild-m3c.md`

- [ ] **Step 1: เขียนแผน M3c ใหม่เฉพาะส่วนที่มองไปข้างหน้า** Task 1–4 เก็บไว้เป็นบันทึก ย่อหน้าใต้ `## Tasks` (บรรทัด "ทุก component task (3–6)"), Global Constraints ข้อที่พูดถึง story (`referencePlay`, `stories.test.ts`, `Matrix`/`MatrixDark`, "story ทุก style"), "สิ่งที่ recipe ต้องเปลี่ยน" และชื่อใน Review Focus ให้เป็นวิธีใหม่ Task 5 ใช้ `kanban.browser.test.tsx` + `kanban.examples.tsx` แทน `kanban.stories.tsx`: story ที่มีชื่อกลายเป็นชื่อ test ภาษาอังกฤษ `KanbanFollowsStyle`/`KanbanClassNameWins`/`KanbanCardFocusRing` เป็น test ใน nova, `Matrix` เป็น example (smoke ครอบทั้งสองโหมด), การลากใช้ `userEvent` ตามที่ Task 1 กำหนด Task 6 แบบเดียวกัน (`KanbanHandleMatchesButton` เป็น test, `Matrix` เพิ่มการ์ดที่มี handle ใน example) Task 7 เพิ่ม `test:smoke` เต็มรอบพร้อม contact sheet ก่อน final review ใส่บรรทัดว่า M3c ทำต่อจาก Task 5 บนวิธีใหม่
- [ ] **Step 2: ตรวจรวม** `time pnpm check` เทียบกับเวลาของ Task 1 Step 1 และ `time pnpm --filter @athene-x/ui exec vitest run --project browser` (เป้าคือน้อยกว่าหนึ่งในสามของ `pnpm check` ถ้าไม่ถึงให้รายงาน ไม่ต้อง shard), `pnpm --filter @athene-x/ui test:smoke` เต็มรอบต้อง PASS ทุก style และไม่มีภาพขาด, `pnpm --filter @athene-x/ui registry:build` และ `registry:test` ต้อง PASS ใน `progress.md` จดเวลาทั้งสี่ค่า path ของ contact sheet และบั๊ก accordion `InCard`
- [ ] **Step 3:** commit by path `docs: move M3c's remaining tasks to browser tests`
- [ ] **Step 4: final review (fable)** ทั้งช่วงของแผนนี้ โดยให้ contact sheet, mapping ทุกไฟล์ และแถว `every style → nova` ทั้งหมด แก้รอบเดียว (opus) แล้ว re-review แบบจำกัดขอบเขต

## ลำดับ

1 → 2 → … → 11 ทีละ task Task 1 ต้องมาก่อนทุกอย่าง (helper และ guard) batch ทำ own ก่อน (2–3) แล้วจึงตัวห่อ (4–8) Task 9 ต้องรอให้มี examples ครบ Task 10 ต้องรอให้เหลือแค่ `story.stories.tsx` Task 11 ต้องรอวิธีใหม่ที่เสร็จแล้ว

## คำถามถึงเจ้าของงาน (ค่าตั้งต้นที่แผนใช้ไปก่อน)

1. **play ที่รันทุก style** (`…MatchesUpstream`, `FollowsStyle`, `ClassNameWins`, hover contrast, popup ที่เปิดไว้ให้ axe ตรวจ) จะเหลือแค่ nova ส่วนอีก 7 style ได้เพียง render + axe + ภาพของ example ค่าตั้งต้นคือ test ใน nova + `expectNoAxeViolations()` สำหรับสถานะที่ example แสดงไม่ได้ ถ้าต้องการให้ 8 style ยังเทียบค่ากับต้นทาง smoke ต้องรัน test กลุ่มนั้นด้วย (เพิ่มเวลาตอนจบ milestone)
2. spec บอกว่ามี upstream example 61 ไฟล์ แต่ไฟล์จริงมี 57 แผนใช้ glob

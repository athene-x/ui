# Athene-X UI บนมาตรฐาน shadcn: M2d (data display และ chat/AI) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** ย้ายสิ่งที่ engine ของเราเพิ่มใน component กลุ่ม data display และ chat/AI ลงบนไฟล์ของต้นทาง โดยการใช้ด้วย prop ของ shadcn อย่างเดียวยัง render เหมือนต้นทางครบ 8 style

**Architecture:** เหมือน M2b และ M2c: เพิ่มของเราลงบน `src/components/<name>.tsx` (D3 ของ spec: เพิ่มอย่างเดียว) หน้าตาเป็นชื่อ `cn-*` ใหม่ครบ 8 style พฤติกรรมยืนยันด้วย story ที่ย้ายจาก `legacy/` และ `…MatchesUpstream`

**Tech Stack:** เท่า M2c (pnpm + turbo, React 19, Base UI, Tailwind v4, Storybook 10 + Vitest browser mode)

**Spec:** `docs/superpowers/specs/2026-12-11-shadcn-standard-rebuild-design.md` และรายการ `docs/superpowers/specs/2026-12-12-m2-inventory.md` (หัวข้อ `## data display, chat/AI` อ้างตามชื่อหัวข้อ ไม่ใช่เลขบรรทัด) **ที่ใดแผนนี้ต่างจากรายการ แผนนี้ชนะ** implementer อ่านเฉพาะส่วนการตัดสินใจ, brief และ `### <name>` ของรายการ ทุกจุดที่แผนนี้ทับบรรทัด `- เพิ่ม:` ของรายการจึงเขียนไว้ใน D1–D10, "ข้อ 3 รายตัว" หรือ checkbox ของ task แล้ว

**ขอบเขต:** accordion, alert, avatar, card, carousel, chart, collapsible, empty, item, kbd, marker, pagination, progress, spinner, table, tabs, attachment, bubble, code-block, message, message-scroller, questionnaire, trace (23 ตัว) `separator` (M2b) และ `skeleton` (M2c) เสร็จแล้ว ไม่แตะ `AlertDialogAction`

**Workspace:** `.superpowers/sdd/2026-12-13-shadcn-rebuild-m2d/` (git ไม่ติดตาม): `recipe.md`, `progress.md`, รายงานต่อ task ก่อน Task 1 controller คัดลอก `recipe.md` ของ M2c มาแล้วแก้ตามหัวข้อ "สิ่งที่ recipe ต้องเปลี่ยน"

**วิธีรัน:** ยังไม่มีคำสั่งรัน แผนนี้รอเจ้าของงานตรวจ D1–D10 เงื่อนไขก่อนเริ่ม: Task 7–12 ของ M2c commit ครบ (ตอนเขียนแผน `toast` ยังไม่ commit) เมื่อรัน: subagent ทีละตัว ไม่มี worktree คู่ขนาน sonnet เป็นหลัก (Task 8 และ 12 ใช้ opus) review หนึ่งครั้งต่อ task ไม่ push ไม่แตะ `main` ประหยัด token ก่อนความเร็ว

## การตัดสินใจ (ค่าตั้งต้นชั่วคราว ให้เจ้าของงานตรวจ)

B5, B9–B12 ของ M2b และ C1, C2, C5 ของ M2c ใช้ต่อ (ไม่เพิ่ม `data-orientation`, `data-size`, `data-variant`; ไม่เพิ่ม `data-slot` บน element ของต้นทาง) ข้อ 4 และ 5 ของรายการใช้ตัวเลือก (ก)

| #   | เรื่อง                              | ค่าตั้งต้น                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       | ต้นทุนถ้ากลับ                                   |
| --- | --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------- |
| D1  | `spacing="sm"` ต่อรูปทรง (ต่อจาก C1) | ลดหนึ่งขั้นจากกฎของ style นั้นเอง **`Alert`:** `px`, `py` **`Empty`:** `p-6`→`p-4`, `p-12`→`p-8` **`Table`:** cell `p`, head `px` และ `h-10`→`h-8`, `h-12`→`h-10` **`ChartTooltipContent`:** `px-2.5 py-1.5`→`px-2 py-1` **`BubbleContent`:** `px`, `py` (`px-3.5`→`px-2.5`) **`Trace`, `Questionnaire`:** `gap` (`6→4`, `4→3`, `3→2`, `2→1.5`, `1.5→1`) และ padding ของ `outline` (D4) **ไม่มี `spacing`:** `Message` (ไม่มี padding ของตัวเอง), `Marker`, `Tabs`, `Progress`, `Kbd`                                                                                                                                                                                                                                                                   | แก้กฎต่อ style และแถวใน test                  |
| D2  | ขนาด (ข้อ 2 (ก), B2, B3, C2)       | `sm` ของเดิมเท่าค่าเริ่มต้นของต้นทางโดยประมาณ จึงไม่มี `sm`; สูงกว่าต้นทางคือ `size="lg"` ขั้นเดียว เป็น class จาก `cva` ไม่ตั้ง attribute: **`Kbd`** (`h` และ `min-w` ของ `cn-kbd` + 1), **`TabsList`** (ไม่ใช่ `TabsTrigger`: ความสูงของต้นทางอยู่ที่ list ใต้ `group-data-horizontal/tabs:h-N`), **`Progress`** (ความหนา track + 1; ชื่อ `size` ตาม C2) **`Spinner`** `size` `sm`/`lg` = `size-3.5`/`size-6` ใน component **ตัด:** ขนาดของ `Marker` (ผู้ใช้ส่ง `className="min-h-9"`), `AvatarGroupCount` `size` (ต้นทางอ่านจาก avatar ในกลุ่มแล้ว)                                                                                                                                                                                                                                 | เปลี่ยนชื่อ prop; ที่ตัดเพิ่มภายหลังได้                |
| D3  | สีเป็น `variant` (ข้อ 4 (ก))         | **`Alert`:** เพิ่ม `brand` (แทน `info` ของเดิม), `success`, `warning` **`Progress`, `AvatarBadge`:** `brand`, `success`, `warning`; ไม่ส่ง = ต้นทาง **`Card`:** `destructive`, `muted` (ชื่อที่ต้นทางใช้ใน `Alert` และ `Item`; ไม่เพิ่มชุด pilot)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            | เปลี่ยนชื่อค่า                                   |
| D4  | พื้นผิวเป็น `appearance` (ข้อ 5 (ก))   | ค่า `plain` (ไม่มีกฎ) กับ `outline` ที่ `Accordion`, `Collapsible`, `Empty`, `Trace`, `Questionnaire`, `MessageScroller`; `plain` กับ `striped` ที่ `Table`; `data-appearance` เฉพาะเมื่อส่ง `outline` = `border` + radius ของ `cn-card` + padding เท่า `--card-spacing` ของ `cn-card` ใน style นั้น บน root เท่านั้น: `Accordion` ใช้ `px`, `Empty` เพิ่มแค่ `border`, `MessageScroller` ไม่มี padding กลไก: กฎ outline ตั้งตัวแปร (`[--outline-padding:--spacing(N)]`) แล้วอ่านด้วย `p-(--outline-padding)` แบบ `cn-sheet-body`; `Trace` และ `Questionnaire` ที่ `spacing="sm"` ตั้งตัวแปรเดียวกันเป็นค่า `data-[size=sm]` ของ card ในกฎ spacing ที่เขียนหลังกฎ outline; assert ครบ 8 style ว่า padding ที่ browser คำนวณเท่าของ `Card` (`default`, `sm`) และ `className="p-0"` ของผู้ใช้ชนะ | แก้กฎต่อ style                                |
| D5  | ค่าที่ root ส่งถึงลูก                   | ไม่เพิ่ม `group/…`, attribute ใหม่ หรือ selector ที่ชนะ `className` ของลูก: (ก) prop อยู่บน part ที่ถือค่า (`BubbleContent`, `TabsList`) (ข) `Progress` ส่ง class ให้ track และ indicator ที่ตัวเอง render (ค) `table.tsx` (ต้นทางมี `"use client"`) ใช้ React context ให้ cell, head, body ใส่ `cn-*` ของตัวเองก่อน `className` (ง) ที่เหลือใช้ `[:where(&…)]:` ซึ่ง specificity เป็น 0 แบบ commit 90dce00 (ลายของ `Table`, สี title ของ `Card`)                                                                                                                                                                                                                                                                                                                              | เปลี่ยนเป็น selector แบบเมนูของ M2c + แก้ README |
| D6  | a11y fix (ข้อ 3 (ก))               | ทุกข้อพิสูจน์ใน task ด้วย test ที่ล้มกับต้นทาง (ล้ม = แก้, ผ่าน = ตัดหรือ opt-in) **คาดว่าล้ม:** `Tabs` ไม่ส่ง `orientation` ให้ `TabsPrimitive.Root` (destructure แล้วไม่ส่งต่อ: `tabs.tsx` บรรทัด 7–22) **ยังไม่รู้ผล:** `ItemSeparator` ใน `ItemGroup` ที่เป็น `role="list"`, ปุ่มลูกศรของ carousel ที่ `disabled` ขณะถือ focus, ปุ่มกระโดดของ message-scroller ที่ซ่อนขณะถือ focus                                                                                                                                                                                                                                                                                                                                                                                                    | ถอน fix, แถว README และ spec 6.4            |
| D7  | ข้อความ                            | ที่ต้นทาง hardcode เป็น prop `xxxLabel` ค่าเริ่มต้นเท่าเดิม; ที่ต้นทางรับทาง `children` หรือ `text` อยู่แล้วไม่เพิ่ม prop ซ้ำ; ที่ต้นทางไม่มีเลย: มีค่าเริ่มต้นได้เมื่อมี prop หรือ part อื่นของเราเป็นตัวเปิด (`loading` → `loadingLabel`, `empty` → `emptyLabel`, `CarouselStatus` → `positionLabel`); เมื่อ label เป็นตัวเปิดเอง ไม่มีค่าเริ่มต้น และ element ของมัน render เฉพาะเมื่อส่ง                                                                                                                                                                                                                                                                                                                                                                                                          | ใส่ค่าเริ่มต้นภายหลัง = เปลี่ยน DOM                 |
| D8  | `ThaiSeriesKey` ของ `chart`       | ยังไม่ได้รันตามที่รายการขอ (ตอนเขียนแผนมี agent อื่นทำงานใน repo) อ่านโค้ดแล้วคาดว่าผ่าน: `ChartStyle` เขียน `--color-<key>` ใต้ `[data-chart=<id>]` และ CSS รับชื่อที่ไม่ใช่ ASCII → เป็นขั้นแรกของ Task 7                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | ไม่มี                                         |
| D9  | carousel                          | ทุกอย่างที่ของเดิมทำเองเป็น opt-in แยก prop (`carouselLabel`, `slidePositionLabel`, `inertSlides`) หรือ part ใหม่ (`CarouselStatus`); RTL ใช้ `opts={{ direction: "rtl" }}` ของต้นทาง                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | รวมหรือเปลี่ยนชื่อ prop                          |
| D10 | opt-in ของเดิมที่ตัด (กติกาไม่ได้บังคับ)   | ตัดเพราะซ้ำกับทางของต้นทางหรือเป็นหน้าตาเดิม: `Alert` `icon` (ต้นทางรับ `svg` เป็นลูกตรง), `Spinner` `showLabel` และ `render` (ใช้ `decorative` กับข้อความของผู้ใช้), `Progress` `track`, การเลื่อนและตัดบรรทัดของ `TabsList`, `Message` `spacing`, ขนาดของ `Marker`, `startIcon`/`endIcon` ใน pagination, `id`/`style`/`accessibilityLayer` ของ tooltip และ legend ใน chart, re-export จาก `recharts`, div ภายในและ animation ความสูงของ collapsible, การย้าย `CardAction` เมื่อแคบ                                                                                                                                                                                                                                                                                   | เพิ่มภายหลังได้ทุกข้อ                             |

### ข้อ 3 รายตัว

- **ตัดทั้งกลุ่ม:** `data-slot` บน element ของต้นทาง (`carousel-track`, `chart-tooltip`, `chart-legend`, `chart-indicator`); `aria-hidden` ที่ของเดิมตั้งเอง (`AvatarBadge`, `EmptyMedia`, `QuestionnaireChoiceShortcut`: ค่าเริ่มต้นจะกลืนเนื้อหาที่มีความหมาย ผู้ใช้ส่งเอง); reduced motion (carousel `duration: 0`, message-scroller `behavior: "instant"`, spinner `motion-safe`); การแคบ type ของ `className`
- avatar: `alt=""` ตัด (ผู้ใช้ส่ง `alt`); `label`, `decorative` opt-in
- table: `scope="col"` ตัด (ผู้ใช้ส่ง `scope`)
- item: `ItemSeparator` `decorative` พิสูจน์ตาม D6; ผ่าน = opt-in ไม่มีค่าเริ่มต้น; `ItemGroup` คง `div role="list"` (`ul` ทาง `render`)
- chart: `dl/dt/dd`, `role="status"` ของ tooltip, `<ul>` ของ legend, ลำดับ `dataKey` ก่อน `name`, re-export จาก `recharts`: ตัด
- carousel: ชื่อ region และชื่อกับตำแหน่งของสไลด์ opt-in; `inert` opt-in; `aria-controls`, ลูกศรขึ้นลง, ลูกศรบนปุ่ม, ไอคอนแนวตั้ง, `dir` ที่ตั้ง Embla: ตัด; `focusableWhenDisabled` พิสูจน์ตาม D6
- message-scroller: label ของ viewport กับ log และข้อความ empty opt-in; ย้าย focus พิสูจน์ตาม D6
- attachment: `openLabel`, `actionLabel` opt-in; `aria-busy` ตัด (ผู้ใช้ส่งเอง); ข้อความสถานะเฉพาะเมื่อส่ง label ของ `state` นั้น
- questionnaire: `errorLabel` opt-in; `loading` ไม่มีค่าเริ่มต้น; `previousLabel`, `skipLabel`, `nextLabel`, `submitLabel` ตัด (ต้นทางรับทาง `children`)
- trace: ข้อความสถานะเฉพาะเมื่อส่ง label ของ `status` นั้น; จุดกระพริบตัด
- code-block: disabled เมื่อ `value` ว่าง, `<section>` ครอบ `<pre>`, `<output>` ประกาศผล: ตัด; สถานะ copying และ error เฉพาะเมื่อส่ง label
- นอกรายการข้อ 3 แต่กฎเดียวกัน (prop ของต้นทางที่ของเดิมเปลี่ยนพฤติกรรม): alert คง `role="alert"`; pagination คง `aria-hidden` ของ ellipsis, `data-active` ตามต้นทาง และ `<a>` เสมอ; ที่เหลือดู D10

## Global Constraints

Global Constraints ของ M2b และ M2c ใช้ทั้งหมด (ย่อใน `recipe.md` ส่วน A) เพิ่มในแผนนี้:

- ไฟล์ 13 ตัวที่ต้นทางไม่มี `"use client"` (accordion, alert, card, empty, item, kbd, marker, pagination, spinner, attachment, bubble, message, trace) ห้ามเพิ่ม hook หรือ directive (`useRender` ที่ต้นทางเรียกอยู่ใช้ต่อได้)
- class ของเราที่อยู่ใต้ variant (`even:`, `has-[…]`, `[&_…]`) เขียนแบบ `[:where(&…)]:` เพื่อให้ `className` ธรรมดาของผู้ใช้ชนะ ทุก prop ที่มีกฎต้องมี assertion ข้อนี้ครบ 8 style ยกเว้นกฎขนาดที่ต้องอยู่ใต้ variant เดียวกับของต้นทาง (recipe ส่วน C; `cn-tabs-list-size-lg`): ที่นั่น assert ว่า class ใต้ variant เดียวกันของผู้ใช้ชนะ และ README บอก
- element ที่เราเพิ่ม (`output`, `span` ของสถานะ, chevron) ห่อเฉพาะข้อความหรือไอคอนของเรา ไม่ห่อ ไม่แทน และไม่ซ่อน `children` ของผู้ใช้ เว้นแต่ prop นั้นขอเอง (`loading`/`empty` ของ chart, `showLabel={false}` ของ pagination); a11y fix ไม่มีข้อเว้น
- 5 ตัวที่ไม่มี example (`item`, `code-block`, `message`, `message-scroller`, `trace`): `…MatchesUpstream` เป็นตัวตรวจเดียว ต้องครอบทุก part และทุกค่า `variant`/`size` ของต้นทาง

## สิ่งที่ recipe ต้องเปลี่ยน

1. B0: หัวข้อรายการเป็น `## data display, chat/AI`; "decision table" คือ D1–D10 และ "ข้อ 3 รายตัว"; B4, B5, B7 เปลี่ยน C1/C2 เป็น D1/D2; path ของ workspace และรายงาน
2. B7 (ค): ตัดประโยค "a row's class loses" (D5); `className` ของผู้ใช้ชนะกฎของเราบนทุก element ที่กฎไปถึง รวมกฎใต้ variant
3. ส่วน C เพิ่มสี่ข้อ: (ก) assertion ว่า "ไม่เกิด" ต้องมีตัวคุมบวกใน story เดียวกัน ด้วย query เดียวกัน (ส่ง prop แล้วเจอ ไม่ส่งแล้วไม่เจอ) (ข) story ที่ axe ตรวจเปิด modal popup ได้ครั้งละหนึ่ง (ค) รูป `[:where(&…)]:` ของ commit 90dce00 (ง) a11y fix และ wrapper ของเราไม่กลืน `children` (commit 9425217)
4. ส่วน C ข้อสุดท้าย: `registry:test` ตรวจ directive ของไฟล์ 13 ตัวข้างบนเพิ่ม; ส่วน F: `stepped` รับ `gap` และ `STEP_DOWN` มี `12`, `3.5` หลัง Task 1

## Review Focus

1. **ไม่ส่ง prop ของเรา = ต้นทาง** ใน 5 ตัวที่ไม่มี example → Task 3 (`item`), 9 (`message`), 10 (`trace`, `code-block`), 11
2. **`className` ของผู้ใช้ชนะ** ลายและ `spacing` ของ `Table`, สี title ของ `Card`, `size` ของ `Spinner` → Task 2, 3, 6
3. **a11y fix มี test ที่ล้มกับต้นทางก่อน** และ `MatchesUpstream` ยอมต่างเฉพาะ attribute ของ fix → Task 5 (`tabs`), 3, 8, 11
4. **element ของสถานะไม่ render เมื่อไม่ส่ง label** และ assertion นั้นล้มได้ → Task 9 (`attachment`, `message`), 10 (`trace`, `code-block`)
5. **`trace` หลังแก้ `collapsible`** render เท่าต้นทางทั้งเปิดและปิด → Task 10
6. **`QuestionnaireSubmit` สองทาง** (ไม่ส่ง `loading` = `buttonVariants` ของต้นทาง, ส่ง = `Button`) → Task 12
7. **opt-in ของ carousel** ไม่เปลี่ยน example ของต้นทาง และ `inertSlides` ไม่ทำให้ focus หาย → Task 8

## Tasks

ทุก task: TDD ตาม `recipe.md` ส่วน B commit หนึ่งต่อ component สัญญา "เพิ่ม" ของแต่ละ component คือบรรทัด `- เพิ่ม:` ในรายการ หลังหักด้วย D1–D10 และ "ข้อ 3 รายตัว" ชุดไฟล์ร่วมของทุก task ตั้งแต่ Task 2: `src/components/<name>.tsx` และ `.stories.tsx`, 8 ไฟล์ style, `scripts/{style,replicas}.test.ts`, `README.md`, `UPSTREAM.md`, `.oxlintrc.json`

### Task 1: ขั้นของ spacing (sonnet, S)

**Files:** `packages/ui/scripts/style.test.ts`

- [ ] `STEP_DOWN` เพิ่ม `"12": "8"` และ `"3.5": "2.5"`; test `stepped("p-12 px-3.5 gap-6", "p", "px", "gap")` ได้ `p-8`, `px-2.5`, `gap-4` (ล้มก่อน)
- [ ] test ว่า `SIZE_RULES` อ่านความสูงใต้ variant (`group-data-horizontal/tabs:h-8`) และค่าทศนิยม (`h-0.5`, `h-5.5`) แบบ `plus: 1` ได้; ถ้าผ่านอยู่แล้วคงไว้เป็น regression และจดในรายงาน
- [ ] `pnpm check` ผ่าน; commit `test: add spacing steps for p-12 and px-3.5`

### Task 2: `kbd`, `spinner`, `marker`, `empty` (sonnet)

- [ ] `Kbd` `size` (`default`, `lg`; กฎ `cn-kbd-size-lg`, แถว `SIZE_RULES` `plus: 1`, `min-w` assert ใน story), `render` บน `Kbd` และ `KbdGroup`; `in-data-[slot=tooltip-content]` ของต้นทางยังมีผลเมื่อ `lg`
- [ ] `Spinner` `size` (`sm`, `default`, `lg`), `loadingLabel` (ค่าเริ่มต้น "Loading"), `decorative` (`aria-hidden="true"`, ไม่มี `role` และ `aria-label`); `className="size-8"` ของผู้ใช้ชนะ `size`
- [ ] `MarkerContent` `render` (เช่น `<time dateTime>`); `Marker` ไม่เพิ่ม prop (D2)
- [ ] `Empty` `appearance` (`plain`, `outline`), `spacing` (`default`, `sm`), `render` บน `Empty` และ 5 part ผ่าน `renderPart`; กฎ `cn-empty-appearance-outline`, `cn-empty-spacing-sm`
- [ ] commit: `feat: add lg size and render to Kbd`, `feat: add size, label and decorative to Spinner`, `feat: add render to MarkerContent`, `feat: add appearance, spacing and render to Empty`

### Task 3: `alert`, `card`, `item` (sonnet)

- [ ] `Alert` `variant` เพิ่ม `brand`, `success`, `warning` (กฎ `cn-alert-variant-<ค่า>` รูปเดียวกับ `cn-alert-variant-destructive` ของ style นั้น), `spacing` (`default`, `sm`; กฎ `cn-alert-spacing-sm`), `render` บน 4 part; story พิสูจน์ว่า `role="status"` ของผู้ใช้ชนะ `role="alert"`
- [ ] `Card` `variant` (`default`, `destructive`, `muted`; กฎ `cn-card-variant-destructive` เปลี่ยนสีเส้นขอบที่ `cn-card` ของ style นั้นใช้, `cn-card-variant-muted` พื้นแบบ `cn-item-variant-muted`); สี title ของ `destructive` ตาม D5 (ง)
- [ ] part ใหม่ `CardLink` (`<a data-slot="card-link">` ที่ `after:absolute after:inset-0`, กฎ `cn-card-link`); `Card` ได้ `relative` เฉพาะเมื่อมี part นี้ (`[:where(&:has([data-slot=card-link]))]:relative`); ปุ่มอื่นในการ์ดยังกดได้โดยไม่เข้าลิงก์; `render` บน `Card`, 6 part และ `CardLink`
- [ ] `Item*` `render` บน `ItemGroup`, `ItemMedia`, `ItemContent`, `ItemTitle`, `ItemDescription`, `ItemActions`, `ItemHeader`, `ItemFooter`; `ItemSeparator` `decorative`: รัน axe กับ `ItemGroup` ของต้นทางสองแบบก่อน (D6): ไม่มี separator (ตัวคุม) และมี separator; ล้มเฉพาะแบบหลัง = a11y fix (`decorative` ค่าเริ่มต้น `true`); ล้มทั้งคู่ = ปัญหาของ `role="list"` ต้นทาง: จด, `decorative` เป็น opt-in และ story ที่มองเห็นใช้ `render={<ul />}` กับ `<li>` ส่วน `ItemMatchesUpstream` เทียบ markup ของต้นทางใน container `hidden`
- [ ] `ItemMatchesUpstream` ครอบ `variant` 3 ค่า, `size` 3 ค่า และทุก part
- [ ] commit: `feat: add colours, spacing and render to Alert`, `feat: add variant, CardLink and render to Card`, `feat: add render to Item parts`

### Task 4: `avatar`, `progress`, `pagination` (sonnet)

- [ ] `Avatar` `label` (`role="img"` + `aria-label`), `decorative` (`aria-hidden="true"`; ชนะ `label`); `AvatarGroup` `label` (`role="group"` + `aria-label`); `AvatarBadge` `variant` (`brand`, `success`, `warning`)
- [ ] `Progress` `variant` (`brand`, `success`, `warning`), `size` (`default`, `lg`; กฎ `cn-progress-track-size-lg`, แถว `SIZE_RULES` `plus: 1`) ตาม D5 (ข)
- [ ] สีของ `AvatarBadge` และ indicator เป็น class ใน component ถ้า assertion สีผ่านครบ 8 style ไม่งั้นเป็น `cn-avatar-badge-variant-<ค่า>`, `cn-progress-indicator-variant-<ค่า>`
- [ ] `Pagination` `navigationLabel` ("pagination"); `PaginationPrevious` `previousLabel` ("Go to previous page") และ `PaginationNext` `nextLabel` ("Go to next page") เป็น `aria-label`, ทั้งคู่ `showLabel` (`false` = ไม่ render `text` และ `size="icon"`); `PaginationEllipsis` `moreLabel` ("More pages"); ไอคอนของ `showLabel={false}` อยู่กึ่งกลางปุ่มครบ 8 style (`pl-1.5!`/`pr-1.5!` ของต้นทางยังอยู่); ข้อยกเว้น `landmark-unique` ของ example คงไว้
- [ ] `PaginationLink` รับ prop ของ `Button` (`variant` ทับค่าจาก `isActive`) และ `disabled` (ตามพฤติกรรม link ของ `Button`: `aria-disabled`, ไม่เรียก `onClick`); ยังเป็น `<a>`; children ของปุ่มคงแบบต้นทาง (ไม่ใช้ `startIcon`/`endIcon`)
- [ ] commit: `feat: add labels and badge colours to Avatar`, `feat: add colours and lg size to Progress`, `feat: add labels and disabled links to Pagination`

### Task 5: `accordion`, `collapsible`, `tabs` (sonnet)

- [ ] `Accordion` `appearance` (`plain`, `outline`; กฎ `cn-accordion-appearance-outline` บน root ไม่แตะ item และ trigger); `AccordionTrigger` `headingLevel` (2–6: ส่ง = `render` ของ `AccordionPrimitive.Header` เป็น `h<N>`, ไม่ส่ง = DOM ของต้นทาง)
- [ ] `Collapsible` `appearance` (`plain`, `outline`; กฎ `cn-collapsible-appearance-outline`); `CollapsibleTrigger` `showIndicator` (chevron ผ่าน `IconPlaceholder` ต่อท้าย `children`, `aria-hidden`, หมุนเมื่อเปิด, กฎ `cn-collapsible-trigger-indicator`; class จัดแถวของ trigger มีเฉพาะเมื่อส่ง)
- [ ] `Tabs` a11y fix: test ล้มก่อน (`orientation="vertical"` → tablist มี `aria-orientation="vertical"` และ ArrowDown ย้าย focus) แล้วส่ง `orientation` ให้ Root; แก้สามที่ตาม recipe ข้อ 9; ถ้า test ผ่านกับต้นทางอยู่แล้ว ไม่แก้และจดในรายงาน; `TabsMatchesUpstream` แนวตั้งยอมต่างเฉพาะ attribute ที่ Base UI ตั้งจาก `orientation`
- [ ] `TabsList` `size` (`default`, `lg`; กฎ `cn-tabs-list-size-lg` = `group-data-horizontal/tabs:h-<N+1>`, แถว `SIZE_RULES` ใต้ variant นั้น); ทดสอบกับ `variant` ทั้งสองค่า; แนวตั้งไม่เปลี่ยน
- [ ] `DisabledFallback`: tab ที่ disabled เป็น `pointer-events: none` ถ้า `userEvent.click` โยน error ให้ assert ทาง keyboard แล้วจดในรายงาน
- [ ] commit: `feat: add appearance and headingLevel to Accordion`, `feat: add appearance and an indicator to Collapsible`, `feat: add lg size and fix vertical orientation in Tabs`

### Task 6: `table` (sonnet)

- [ ] `Table` `appearance` (`plain`, `striped`), `spacing` (`default`, `sm`); `data-appearance` และ `data-spacing` บน `<table>`; context ตาม D5 (ค): `TableCell` ใส่ `cn-table-cell-spacing-sm`, `TableHead` ใส่ `cn-table-head-spacing-sm`, `TableBody` ใส่ `cn-table-body-appearance-striped` (`[:where(&>tr:nth-child(even))]:bg-muted/30` ซึ่งต่างจาก `hover:bg-muted/50` ของต้นทาง); `h` ของ head เขียนเองใน `map` ของแถว `SPACING_ROWS` (`10→8`, `12→10`) ไม่ผ่าน `stepped`
- [ ] part ที่อยู่นอก `Table` render เท่าต้นทาง
- [ ] every-style: (ก) แถวคู่มีพื้น แต่ `data-state="selected"`, hover และ `className="bg-…"` ของแถวชนะลาย (ข) `className="p-4"` บน cell ชนะ `spacing`
- [ ] ก่อนย้าย `StickyHeader` และ `HorizontalOverflow`: รันกับต้นทางดูว่า container `overflow-x-auto` ของ `Table` เป็นตัวเลื่อนและตัวยึด `sticky` หรือไม่ ผลกำหนดว่าย้าย เขียนใหม่ หรือไม่ย้าย; ใช้ `regionLabel` ของ `ScrollArea`; `SelectableRows` เรียก `parkPointer` ก่อนเทียบสี
- [ ] commit `feat: add appearance and spacing to Table`

### Task 7: `chart` (sonnet)

- [ ] ขั้นแรก (D8): ย้าย `ThaiSeriesKey` แล้วรันกับไฟล์ที่ยังไม่แก้ คาดว่าผ่าน; ถ้าล้มเป็นข้อจำกัดของต้นทาง: จด ไม่ patch
- [ ] `ChartContainer` `loading` + `loadingLabel` ("Loading chart"), `empty` + `emptyLabel` ("No data to display"): แทน chart ด้วย `<output data-slot="chart-status">` (กฎ `cn-chart-status`), `aria-busy` เฉพาะ `loading`; `warnOnce` เมื่อ key ของ `config` ไม่ใช่ CSS identifier (ต้องไม่ดังกับ example)
- [ ] `ChartTooltipContent` `spacing` (`default`, `sm`; กฎ `cn-chart-tooltip-spacing-sm`), `locale`; `ChartLegendContent` `formatter`; `ChartStyle` และ export ของต้นทางครบ
- [ ] `Keyboard`, `CustomFormatting` เขียน assertion ใหม่ตาม DOM ของต้นทาง (หา tooltip ด้วยข้อความ ไม่ใช่ role)
- [ ] commit `feat: add loading, empty and tooltip spacing to Chart`

### Task 8: `carousel` (opus)

- [ ] `Carousel` `carouselLabel` (opt-in → `aria-label`), `carouselRoleLabel` ("carousel"), `slideRoleLabel` ("slide"), `slidePositionLabel` (`(position, total) => string`, opt-in → `aria-label` ของแต่ละสไลด์); `CarouselPrevious` `previousLabel` ("Previous slide"), `CarouselNext` `nextLabel` ("Next slide")
- [ ] `Carousel` `inertSlides` (opt-in): สไลด์นอกกรอบได้ `inert` จาก `slidesInView` ของ Embla; ถ้าไม่พอจึงใช้ `IntersectionObserver`; สไลด์ที่ถือ focus ไม่ถูก `inert`
- [ ] part ใหม่ `CarouselStatus` (`<output data-slot="carousel-status">`, `positionLabel` ค่าเริ่มต้น `` (position, total) => `${position} of ${total}` ``, ว่างเมื่อไม่มีสไลด์; class ใน component ถ้าเหมือนกันทุก style); `useCarousel` คืน `selectedIndex`, `slideCount` เพิ่ม
- [ ] พิสูจน์ (D6): ที่สไลด์สุดท้าย ปุ่ม next ที่ถือ focus กลายเป็น `disabled`: test "focus ไม่หลุด และ ArrowLeft ยังเลื่อนกลับ" กับต้นทาง; ล้ม → ปุ่มทั้งสองใช้ `focusableWhenDisabled` เป็น a11y fix สามที่; ผ่าน → ตัด
- [ ] `RightToLeft` ใช้ `opts={{ direction: "rtl" }}` กับ `dir` ของต้นทาง (regression); `CarouselMatchesUpstream` ทั้งสอง `orientation`; ข้อยกเว้น `landmark-unique` ของ example คงไว้
- [ ] commit `feat: add labels, status and inert slides to Carousel`

### Task 9: `message`, `bubble`, `attachment` (sonnet)

- [ ] `Message` `render`; `MessageFooter` `loading` (ไม่มีค่าเริ่มต้น; ส่ง boolean = มี `<output data-slot="message-status">`, มีข้อความเมื่อ `true`), `loadingLabel` ("Sending message"); `MessageMatchesUpstream` ครอบ `align` สองค่ากับทุก part
- [ ] `BubbleContent` `spacing` (`default`, `sm`; กฎ `cn-bubble-content-spacing-sm`); `AlignFromMessage` เขียนใหม่ตามต้นทาง (`group-data-[align=end]/message:self-end`) เป็น regression
- [ ] `Attachment` `idleLabel`, `uploadingLabel`, `processingLabel`, `errorLabel`, `doneLabel` (ไม่มีค่าเริ่มต้น; `<output data-slot="attachment-status">` เฉพาะเมื่อส่ง label ของ `state` ปัจจุบัน; กฎ `cn-attachment-status`); `AttachmentTrigger` `openLabel`, `AttachmentAction` `actionLabel` (→ `aria-label`; `aria-label` ของผู้ใช้ชนะ)
- [ ] commit: `feat: add render and a sending status to Message`, `feat: add spacing to BubbleContent`, `feat: add status and button labels to Attachment`

### Task 10: `trace`, `code-block` (sonnet; หลัง Task 5)

- [ ] `Trace` `appearance` (`plain`, `outline`), `spacing` (`default`, `sm`); กฎ `cn-trace-appearance-outline`, `cn-trace-spacing-sm`; assertion ของ padding ตาม D4
- [ ] `TraceLine` `status` เพิ่ม `complete`; `runningLabel`, `pendingLabel`, `completeLabel`, `errorLabel` ไม่มีค่าเริ่มต้น: `<span data-slot="trace-status">` ต่อท้าย `children` เฉพาะเมื่อส่ง label ของ `status` ปัจจุบัน (กฎ `cn-trace-status` ชื่อเดียว)
- [ ] `TraceCollapsibleTrigger` ไม่ส่ง `showIndicator`; `TraceMatchesUpstream` ทั้งเปิดและปิด
- [ ] `CodeBlockContent` `codeLabel` (opt-in → `aria-label` บน `<pre>`); `CodeBlockCopyButton` `copyLabel` ("Copy"), `copiedLabel` ("Copied"), `copyingLabel` (opt-in: ระหว่างรอ `writeText` ชื่อเปลี่ยนและปุ่มเป็น `aria-disabled` ที่ยังถือ focus), `errorLabel` (opt-in: `writeText` ล้ม → ข้อความมองเห็นใน `<span data-slot="code-block-copy-status">` แล้วปุ่มกดได้อีก)
- [ ] `CopyFollowsValue` รันกับต้นทางก่อน: ผ่าน = ย้ายเป็น regression ไม่แก้โค้ด; `CodeBlockMatchesUpstream` ครอบ `variant`, `size` และ line `variant` 4 ค่า; story ของ highlighter ใช้ `src/lib/highlighter`
- [ ] commit: `feat: add appearance, spacing and status text to Trace`, `feat: add labels and copy states to CodeBlock`

### Task 11: `message-scroller` (sonnet; หลัง Task 9)

- [ ] ขั้นแรก: อ่าน `node_modules/@shadcn/react/dist/message-scroller/index.d.ts` (ไม่ใช่ bundle; ถ้าไม่พอใช้ snapshot ของต้นทาง) จด role และ `aria-*` ที่ primitive ตั้งเอง; `scrollAnchor={false}` ของต้นทางคงไว้
- [ ] `MessageScroller` `appearance` (`plain`, `outline`; กฎ `cn-message-scroller-appearance-outline`); `MessageScrollerViewport` `viewportLabel`; `MessageScrollerContent` `logLabel`, `empty` (node), `emptyLabel` (`<p data-slot="message-scroller-empty">` เมื่อไม่มีลูกและส่ง prop; กฎ `cn-message-scroller-empty`); `MessageScrollerButton` `jumpLabel` (แทนข้อความ `sr-only` ของต้นทางเมื่อส่ง)
- [ ] พิสูจน์ (D6): กดปุ่มกระโดดด้วย keyboard แล้วปุ่มซ่อน focus อยู่ที่ไหน; ล้ม → ย้าย focus ไป viewport เว้นแต่ `onClick` ของผู้ใช้เรียก `preventDefault` (a11y fix สามที่); ผ่าน → ตัด
- [ ] `MessageScrollerMatchesUpstream`; commit `feat: add appearance and labels to MessageScroller`

### Task 12: `questionnaire` (opus)

- [ ] ขั้นแรก: อ่าน `node_modules/@shadcn/react/dist/questionnaire/index.d.ts` และ snapshot ของต้นทาง ว่า `Primitive.Progress` กับ `Primitive.Error` render ข้อความหรือ `aria-*` อะไรเอง: ถ้ามีข้อความของตัวเอง `progressLabel`, `stepLabel` ต้องมีค่าเริ่มต้นเท่านั้น; ถ้า primitive ไม่เปิดให้เปลี่ยน ตัดสอง prop นี้แล้วรายงาน
- [ ] `Questionnaire` `appearance` (`plain`, `outline`), `spacing` (`default`, `sm`); กฎ `cn-questionnaire-appearance-outline`, `cn-questionnaire-spacing-sm`; assertion ของ padding ตาม D4
- [ ] `QuestionnaireProgress` `progressLabel`, `stepLabel` (`(step, total) => string`); `QuestionnaireError` `errorLabel` (opt-in ใช้เมื่อไม่มี `children`); export type `QuestionnaireChoiceDefinition`, `QuestionnaireItemDefinition`
- [ ] `QuestionnaireSubmit` `loading` (ไม่มีค่าเริ่มต้น), `loadingLabel` ("Submitting"): เมื่อ `loading !== undefined` render primitive ผ่าน `render` เป็น `Button` ของเรา; ไม่ส่ง = element และ class ของต้นทาง; `data-size`, `data-variant` ของต้นทางอยู่ทั้งสองทาง
- [ ] `QuestionnaireMatchesUpstream` ครอบ choice เดี่ยวและหลายตัว, input, error และปุ่มทั้งสี่
- [ ] commit `feat: add appearance, spacing and a loading submit to Questionnaire`

### Task 13: ตรวจรวมและ final review (sonnet แล้ว opus)

- [ ] `pnpm check`, `registry:build`, `registry:test`, `upstream:compare` ผ่าน; `registry:test` ตรวจว่าไฟล์ติดตั้งของ 13 ตัวใน Global Constraints ไม่มี `"use client"`
- [ ] อัปเดตตัวเลขและหัวข้อ "ยกไปแผนถัดไป" ของรายการ: ลบข้อ "แผน data display" และจดผลของ proof step ทุกข้อ (D6, D8); แถว `tone` → `variant` ใน "Renamed props" ของ README ยังตรงกับ D3
- [ ] final review ทั้ง branch ของแผนนี้ แล้วแก้รอบเดียว; commit

## ลำดับ

1 → 2 → 3 → 4 → 5 → 6 → 7 → 8 → 9 → 10 → 11 → 12 → 13 (ทีละตัว เพราะแก้ไฟล์ร่วมชุดเดียวกัน; `collapsible` ใน Task 5 ก่อน `trace` ใน Task 10; `message` และ `bubble` ใน Task 9 ก่อน `message-scroller`)

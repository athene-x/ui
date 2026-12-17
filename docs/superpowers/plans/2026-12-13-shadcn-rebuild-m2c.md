# Athene-X UI บนมาตรฐาน shadcn: M2c (overlay, menu, layout และ `skeleton`) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** ย้ายสิ่งที่ engine ของเราเพิ่มใน component กลุ่ม overlay, menu, layout และ `skeleton` ลงบนไฟล์ของต้นทาง โดยการใช้ด้วย prop ของ shadcn อย่างเดียวยัง render เหมือนต้นทางครบ 8 style

**Architecture:** เหมือน M2b: เพิ่มของเราลงบน `src/components/<name>.tsx` (D3: เพิ่มอย่างเดียว) หน้าตาเป็นชื่อ `cn-*` ใหม่ครบ 8 style พฤติกรรมยืนยันด้วย story ที่ย้ายจาก `legacy/` และ `…MatchesUpstream`

**Tech Stack:** เท่า M2b (pnpm + turbo, React 19, Base UI, Tailwind v4, Storybook 10 + Vitest browser mode)

**Spec:** `docs/superpowers/specs/2026-12-11-shadcn-standard-rebuild-design.md` และรายการ `docs/superpowers/specs/2026-12-12-m2-inventory.md` (`## overlay, menu, layout`, `### skeleton`) **ที่ใดแผนนี้ต่างจากรายการ แผนนี้ชนะ**

**ขอบเขต:** drawer, hover-card, popover, sheet, toast, tooltip, command, context-menu, dropdown-menu, menubar, navigation-menu, aspect-ratio, breadcrumb, direction, resizable, scroll-area, sidebar, skeleton (18 ตัว) `sonner` ไม่แก้ ไม่แตะ `AlertDialogAction` (ไฟล์ legacy ของกลุ่มนี้ไม่มีตัวไหนลอกพฤติกรรม promise จึงไม่ขวางงาน)

**Workspace:** `.superpowers/sdd/2026-12-13-shadcn-rebuild-m2c/` (git ไม่ติดตาม): `recipe.md` (กติกาและสูตรของ implementer), `progress.md`, รายงานต่อ task

**วิธีรัน:** เจ้าของงานสั่ง "รันเลย" (2026-12-13) ให้รันโดยไม่รอตรวจแผน: subagent ทีละตัว ไม่มี worktree คู่ขนาน sonnet เป็นหลัก (Task 4 และ 11 ใช้ opus) ไม่ push ไม่แตะ `main` ให้ความสำคัญกับการประหยัด token มากกว่าความเร็ว

## การตัดสินใจ (ค่าตั้งต้นชั่วคราว ให้เจ้าของงานตรวจ)

B5 และ B9–B12 ของแผน M2b ใช้ต่อ (ไม่เพิ่ม `data-orientation`, attribute ตั้งใน `<name>.tsx`, ไม่เพิ่ม `data-slot` บน element ของต้นทาง)

| #   | เรื่อง                                           | ค่าตั้งต้น                                                                                                                                                                                                                                                                                                                                                      | ต้นทุนถ้ากลับ                    |
| --- | ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------- |
| C1  | `spacing="sm"` (ข้อ 12 ของรายการ) ต่างกันตามรูปทรง | **popover, hover-card:** `p-2.5`→`p-2`, `p-4`→`p-3` **tooltip:** `px-3 py-1.5`→`px-2 py-1` **เมนูและ command:** padding แนวตั้งของแถวลดหนึ่งขั้น (`py-2`→`py-1.5`, `py-1.5`→`py-1`, `py-1`→`py-0.5`, `min-h-7`→`min-h-6`) padding ของ content ไม่เปลี่ยน **sheet:** header, footer, body `p-4`→`p-3`, `p-6`→`p-4`, `p-8`→`p-6` **drawer:** header, footer `p-4`→`p-3` | แก้กฎต่อ style และตารางใน test |
| C2  | `menubar` `size` เดิมเปลี่ยนความสูง ไม่ใช่ระยะ       | ชื่อ `size` (`default` = ต้นทาง, `lg`) ตามแบบ B2 ไม่ใช่ `spacing`; `lg` = ความสูงของ `cn-menubar` + 1 ขั้น และ trigger สูงตาม ไม่ตั้ง attribute                                                                                                                                                                                                                         | เปลี่ยนชื่อ prop                 |
| C3  | เมนู (ข้อ 6)                                     | เพิ่มทั้ง `dropdown-menu` และ `context-menu`; `menubar` ได้ผ่าน `DropdownMenuContent`                                                                                                                                                                                                                                                                             | ไม่มี                          |
| C4  | ปุ่มปิด (ข้อ 9)                                    | `DrawerClose`, `SheetClose` คงของต้นทาง; `PopoverClose` ใหม่เป็น `<button>` ของ Base UI แบบ `DialogClose`; `showCloseButton` ของ drawer, popover ค่าเริ่มต้น `false`                                                                                                                                                                                               | เปลี่ยนค่าเริ่มต้นของ `render`     |
| C5  | ค่าเริ่มต้นของเดิมที่เปลี่ยน DOM หรือพฤติกรรม (ข้อ 3)      | แก้เฉพาะ a11y ที่พิสูจน์ด้วย test ที่ล้มก่อน; ที่เหลือ opt-in หรือตัด (ตารางด้านล่าง)                                                                                                                                                                                                                                                                                         | เพิ่มเป็น opt-in ภายหลังได้       |
| C6  | `data-orientation` ของ `navigation-menu`       | ไม่ตั้ง; `orientation="vertical"` ไม่เปลี่ยน `side` เอง (ใช้ prop `positioner`)                                                                                                                                                                                                                                                                                    | เพิ่มภายหลังได้                  |

### C5 รายตัว

- **ตัดทั้งกลุ่ม:** ค่าเริ่มต้น `collisionPadding` 12, `sideOffset`/`alignOffset` ของเดิม, `data-anchor-hidden:invisible`, `data-slot` บน Positioner หรือ Popup (รายการเสนอไว้หลายตัว ขัด B12), `data-size`
- hover-card, tooltip: `aria-hidden` บน popup, `return null` เมื่อว่าง และ `type="button"` ของ `TooltipTrigger`: ตัด
- toast: `closeLabel` ค่าเริ่มต้น "Close toast" (ของต้นทาง); `notificationsLabel`, `toastLabel` opt-in; `ToastAction` เรนเดอร์ปุ่มว่าง: **แก้ a11y ถ้าพิสูจน์ได้**
- command: `role="option"` ครอบ `CommandEmpty`: แก้ a11y เฉพาะเมื่อ axe ล้มกับของต้นทาง ไม่งั้นตัด; `label` ของ cmdk ใช้ของ cmdk; `emptyLabel` opt-in; `titleLabel`/`descriptionLabel` ตัด (ใช้ `title`/`description` ของต้นทาง และลบแถว `CommandDialog` `title` ในตาราง "Renamed props" ของ README)
- navigation-menu `popupLabel`, resizable `resizeLabel`, scroll-area `regionLabel`: opt-in
- resizable: `overflow-auto` ของ panel และการล้าง `height`/`width`: ตัด
- aspect-ratio: `ratio` บังคับเหมือนต้นทาง ไม่ fallback; `warnOnce` เมื่อค่าไม่ใช่ตัวเลขบวก
- breadcrumb: `moreLabel` ค่าเริ่มต้น "More"; ไม่ตั้ง `aria-hidden` บน ellipsis เฉพาะเมื่อส่ง `render`
- skeleton: `aria-hidden` และ `motion-safe`: ตัด
- sidebar: **แก้ a11y สองข้อ** (`inert` บนแผง offcanvas ที่ซ่อน, `aria-expanded` กับ `aria-controls` บน `SidebarTrigger`); `keyboardShortcut` opt-in (ส่ง string จึงใช้เงื่อนไขกันช่องกรอก, ค้างปุ่ม, Shift, Alt); `sidebarLabel`, `closeLabel` (มีปุ่มปิดบน sheet มือถือเมื่อส่งเท่านั้น), `expandLabel`, `collapseLabel` opt-in; `railLabel` ค่าเริ่มต้น "Toggle Sidebar"; ตัด: `aria-current`, `type="button"`, `SameSite`/เขียนคุกกี้เมื่อเปลี่ยน, `TooltipProvider`, `<aside>` ของ `collapsible="none"`, `mobileHandle`, ค่า `default` ของ `SidebarMenuSubButton` (แก้ README)

## Global Constraints

Global Constraints ของแผน M2b (`2026-12-13-shadcn-rebuild-m2b.md`) ใช้ทั้งหมด ย่อไว้ใน `recipe.md` ส่วน A เพิ่มในแผนนี้:

- `container`, `keepMounted`, `anchor`, `collisionPadding` เป็น prop ส่งต่อ ไม่มีค่าเริ่มต้น; generic `Payload` เป็นชนิดอย่างเดียว
- attribute ใหม่ของ `spacing` คือ `data-spacing` ตั้งเฉพาะเมื่อส่ง prop
- ค่าใน C1 และ C2 คิดจากกฎของ style นั้นเอง ทุกชื่อ `cn-*` ใหม่มีครบ 8 style และมี assertion ค่าที่ browser คำนวณ

## Review Focus

1. **เมนู, popover, sheet ของ example ต้นทาง** render เหมือนเดิม → ทุก task รัน `upstream.stories.tsx` 8 style และมี `…MatchesUpstream` ที่**เปิด** popup
2. **`DialogBody` หลังแก้ selector ให้รับ sheet** ต้องไม่เปลี่ยนใน dialog → Task 4 รัน `dialog.stories.tsx` 8 style โดยไม่แก้ไฟล์นั้น
3. **`SheetBody` เนื้อหายาวบน sheet ทุก `side`** ต้องเลื่อนได้ โฟกัสได้ ไม่ล้นแนวนอน → Task 4
4. **`cn-*` บน content ที่ส่งถึงแถว** แพ้หรือชนะ `className` ของแถว → Task 3 และ 6 assert และ README บอก
5. **sidebar ที่ไม่ส่ง prop ของเรา** DOM เท่าต้นทาง ยกเว้นสอง a11y fix; Ctrl+B ยังทำงานเหมือนต้นทาง → Task 11

## Tasks

ทุก task: TDD ตาม `recipe.md` ส่วน B (ย้าย story → รันให้ล้ม → แก้ → กฎ 8 style → `MatchesUpstream` → รันให้ผ่าน → Patches, README) commit หนึ่งต่อ component สัญญา "เพิ่ม" ของแต่ละ component คือบรรทัด `- เพิ่ม:` ในรายการ หลังหักด้วย C1–C6

### Task 1: guard และ helper (sonnet, S)

**Files:** `packages/ui/scripts/patches.test.ts`, `packages/ui/scripts/style.test.ts`

- [ ] `hookCalls` เห็น `R.useState(…)` เมื่อ `R` เป็น namespace ของ `import * as R from "react"`, `FieldPrimitive.useX(…)` จาก namespace import อื่น และ `use(…)` ของ React 19; `props.useLabel()` ยังไม่นับ (test ล้มก่อน)
- [ ] เพิ่ม `spacingRuleProblems(rows)` ใน `style.test.ts`: แต่ละแถวคือ `{ rule: "cn-…-spacing-sm", upstream: "cn-…", map: (upstreamClasses: string) => string[] }` ตรวจว่าทั้ง 8 style มี class ที่ `map` คืน รับ `p-2.5`, `px`/`py`, `min-h` และ style ที่ต้นทางไม่มีค่านั้น (`map` คืน `[]`) โดยมีตารางขั้น `4→3, 2.5→2, 6→4, 8→6, 3→2, 2→1.5, 1.5→1, 1→0.5`; `overlaySpacingProblems` เดิมไม่เปลี่ยน
- [ ] `pnpm check` ผ่าน; commit `test: catch namespaced hooks and check spacing per shape`

### Task 2: `popover`, `hover-card`, `tooltip` (sonnet)

**Files:** `src/components/{popover,hover-card,tooltip}.tsx` และ `.stories.tsx`, 8 ไฟล์ style, `scripts/{style,replicas}.test.ts`, `README.md`, `UPSTREAM.md`, `.oxlintrc.json` (ชุดไฟล์ร่วมนี้ใช้กับทุก task ต่อจากนี้)

- [ ] `PopoverContent`: `spacing`, `showCloseButton`, `closeLabel`, pass-through 4 ตัว; part ใหม่ `PopoverClose` (`data-slot="popover-close"`); ปุ่มในตัวมี `data-corner-close`; กฎ `cn-popover-content-spacing-sm`, `cn-popover-close`
- [ ] `HoverCardContent`, `TooltipContent`: `spacing`, pass-through 4 ตัว; กฎ `-spacing-sm` ตาม C1
- [ ] commit: `feat: add spacing and a close part to Popover`, `feat: add spacing to HoverCard`, `feat: add spacing to Tooltip`

### Task 3: `dropdown-menu`, `context-menu`, `menubar` (sonnet)

- [ ] `DropdownMenuContent`, `DropdownMenuSubContent`, `ContextMenuContent`, `ContextMenuSubContent`: `spacing`, pass-through (`container`, `collisionPadding`)
- [ ] กฎ `cn-dropdown-menu-content-spacing-sm`, `cn-context-menu-content-spacing-sm` บน content ส่งถึงแถว (item, checkbox-item, radio-item, sub-trigger) ด้วย selector; `MatrixOpen` แสดงครบสี่ชนิดแถว
- [ ] `Menubar`: `size` ตาม C2; `MenubarContent`/`MenubarSubContent` รับ `spacing` ผ่าน dropdown (กฎต้องมีผลกับแถว `menubar-*` ด้วย และมี story พิสูจน์)
- [ ] commit หนึ่งต่อ component

### Task 4: `sheet` (opus, L)

**เพิ่มไฟล์:** `src/components/dialog.tsx`

- [ ] แก้ selector ขอบของ `DialogBody` จาก `[data-slot=dialog-content]` เป็น `:is([data-slot=dialog-content],[data-slot=sheet-content])` และให้ระยะดึงขอบ (margin ติดลบ) แยกเป็นตัวแปรที่ค่าเริ่มต้นเท่า `--dialog-body-padding` เพื่อให้ sheet ซึ่ง content ไม่มี padding ตั้งเป็น 0; `dialog.stories.tsx` ผ่าน 8 style โดยไม่แก้
- [ ] `SheetBody` (`data-slot="sheet-body"`, ห่อ `DialogBody`, กฎ `cn-sheet-body`), `SheetContent`: `spacing`, `closeLabel` (ปุ่มมี `data-corner-close`), `showOverlay` (`true`), `container`, `keepMounted`
- [ ] story: LongContent ทุก `side`, HiddenTitle, ค่า C1
- [ ] commit `feat: add SheetBody and spacing to Sheet`

### Task 5: `drawer` (sonnet)

- [ ] `DrawerContent`: `spacing`, `showCloseButton` (`false`), `closeLabel`, `container`, `keepMounted`; กฎ `cn-drawer-popup-spacing-sm`, `cn-drawer-close`; ไม่เปลี่ยน overflow ของต้นทาง
- [ ] commit `feat: add spacing and a close button to Drawer`

### Task 6: `command` (sonnet)

- [ ] `Command` `spacing` (กฎ `cn-command-spacing-sm` ส่งถึง `command-item`); `CommandDialog` `trigger`, `width`, `closeLabel`, `initialFocus`, `finalFocus`; `CommandInput` `groupClassName`; `CommandEmpty` `emptyLabel`; part ใหม่ `CommandLoading` กับ `loadingLabel` (กฎใช้ `cn-command-empty` ถ้าพอ)
- [ ] พิสูจน์ a11y ของ `CommandEmpty` ก่อน (C5)
- [ ] commit `feat: add spacing, loading and dialog props to Command`

### Task 7: `toast` (sonnet)

- [ ] `ToastClose` `closeLabel`; `ToastViewport` `notificationsLabel`; `Toaster` `closeLabel`, `notificationsLabel`, `toastLabel`
- [ ] พิสูจน์ปุ่ม action ว่างก่อน (C5); ถ้าแก้ ให้ครบสามที่ตาม recipe ข้อ 9
- [ ] commit `feat: add labels to Toast`

### Task 8: `navigation-menu`, `breadcrumb`, `direction` (sonnet)

สองไฟล์แรกต้นทางไม่มี `"use client"` ห้ามเพิ่ม hook

- [ ] `NavigationMenu` `positioner` (object หรือ `false`); `NavigationMenuPositioner` `popupLabel`, `container`, `collisionPadding`
- [ ] `Breadcrumb*` `render` ห้า part ผ่าน `renderPart`, `moreLabel`
- [ ] `direction.tsx`: part `Direction` และ `type TextDirection`
- [ ] story `…MatchesUpstream` ของสองตัวแรก (ไม่มี example ต้นทางคอยตรวจ)
- [ ] commit หนึ่งต่อ component

### Task 9: `aspect-ratio`, `resizable`, `scroll-area` (sonnet)

- [ ] `AspectRatio` `render`, `warnOnce` (ห้ามเพิ่ม hook และ directive)
- [ ] `ResizablePanelGroup` `appearance` (`plain`, `outline`; `data-appearance`; กฎ `cn-resizable-panel-group-appearance-outline`), `ResizableHandle` `resizeLabel`
- [ ] `ScrollArea` `orientation` (ไม่ส่ง = ต้นทาง; wrapper `Content` เฉพาะ `horizontal`/`both`), `regionLabel`, `viewportProps`
- [ ] commit หนึ่งต่อ component

### Task 10: `skeleton` (sonnet, S)

- [ ] `shape` (`text`, `circle`, `block`; ไม่ส่ง = ต้นทาง), `render`; ไม่เพิ่ม hook และ directive
- [ ] commit `feat: add shape and render to Skeleton`

### Task 11: `sidebar` (opus, L; หลัง Task 4, 2, 10)

- [ ] prop, ข้อความ และ a11y fix สองข้อตาม C5; export ใหม่ `SIDEBAR_COOKIE_NAME`; `SidebarInset` `render`; `useSidebar` คืน `sidebarId`, `mobileWidth`, `keyboardShortcut` เพิ่ม
- [ ] a11y fix แต่ละข้อมี test ล้มก่อน และแก้ README, spec 6.4, ข้อยกเว้นของ example
- [ ] `SidebarMatchesUpstream` เทียบทั้งตอนกางและยุบ โดยยอมต่างเฉพาะ attribute ของ a11y fix
- [ ] commit `feat: add labels, widths and a11y fixes to Sidebar`

### Task 12: ตรวจรวมและ final review (sonnet แล้ว opus)

- [ ] `pnpm check`, `registry:build`, `registry:test`, `upstream:compare` ผ่าน; `registry:test` ตรวจว่าไฟล์ติดตั้งของ `navigation-menu`, `breadcrumb`, `aspect-ratio`, `skeleton` ไม่มี `"use client"`
- [ ] อัปเดตตัวเลขและหัวข้อ "ยกไปแผนถัดไป" ของรายการ; ค้างเดิมของ form ที่แผนนี้ไม่รับ ให้คงไว้
- [ ] final review ทั้ง branch ของแผนนี้ แล้วแก้รอบเดียว; commit

## ลำดับ

1 → 2 → 3 → 4 → 5 → 6 → 7 → 8 → 9 → 10 → 11 → 12 (ทีละตัว เพราะแก้ไฟล์ร่วมชุดเดียวกัน)

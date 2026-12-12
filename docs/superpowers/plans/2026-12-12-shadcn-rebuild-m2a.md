# Athene-X UI บนมาตรฐาน shadcn: M2a (ฐานของ M2, กลุ่มนำร่อง และรายการสิ่งที่เราเพิ่ม) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** วางกลไกที่ทุก component ของ M2 ต้องใช้ พิสูจน์กลไกนั้นด้วย component นำร่อง 4 ตัว (Button, Badge, AlertDialog, Dialog) และทำรายการสิ่งที่ engine ของเราเพิ่มให้ครบทุก component ที่เหลือ

**Architecture:** เพิ่มของเราลงบนไฟล์ใน `src/components` ที่มาจากต้นทาง โดยไม่เปลี่ยนชื่อหรือค่า prop ของ shadcn (D3: เพิ่มอย่างเดียว) หน้าตาของสิ่งที่เราเพิ่มเป็นชื่อ `cn-*` ใหม่พร้อมกฎใน `src/styles/athene/style-<style>.css` ครบ 8 style พฤติกรรมยืนยันด้วย story ที่ย้ายจาก `legacy/` โดย `play` รันเฉพาะ style อ้างอิง (`nova`) ส่วนอีก 7 style ตรวจ render กับ a11y ทุกไฟล์ที่ต่างจากต้นทางต้องอยู่ในรายการ Patches ซึ่งมี test ตรวจว่าตรงกับของจริง

**Tech Stack:** Node 26 (รัน `.ts` ตรง), pnpm 11 + turbo, React 19, Base UI, Tailwind CSS v4, `shadcn@4.24.1` (`shadcn/utils`), Storybook 10 + Vitest 5 browser mode (Playwright Chromium), oxlint, oxfmt

**Spec:** `docs/superpowers/specs/2026-12-11-shadcn-standard-rebuild-design.md` (หัวข้อ 6.3, 6.4, 6.7, D3 ฉบับแก้ 2026-12-12 และ D5)

**ขอบเขต:** M2 ทั้งก้อนคือ component 64 ตัวที่มาจากต้นทาง แผนนี้ทำเฉพาะฐาน กลุ่มนำร่อง และรายการ เพราะรายละเอียดระดับ task ของ component ที่เหลือยังไม่มีจนกว่ารายการจะเสร็จ แผนของแต่ละกลุ่ม (form, overlay, menu, แสดงข้อมูล, layout, chat/AI) เขียนแยกหลังแผนนี้ โดยใช้รายการจาก Task 10–12 และเวลาที่วัดได้ใน Task 14 component 9 ตัวที่ยังไม่มี story ของต้นทาง (aspect-ratio, breadcrumb, code-block, item, message, message-scroller, navigation-menu, scroll-area, trace) ได้ story จากการย้าย story ของ legacy ในแผนของกลุ่มที่มันอยู่ (ตารางกลุ่มใน Task 10–12)

## การตัดสินใจของแผนนี้ (ให้เจ้าของงานตรวจ)

| #   | เรื่อง                                | ที่ตัดสิน                                                                                                                                                                                                                                                                                                                                   |
| --- | ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| P1  | `play` ใน 8 style                   | story ห่อ `play` ด้วย `referencePlay` จึงรันเฉพาะ `nova` อีก 7 style ได้ render + axe ตาม spec 6.7.3–4                                                                                                                                                                                                                                        |
| P2  | dark ของ story ที่ย้ายมา               | story พฤติกรรมรัน light อย่างเดียว ทุก component มี story `Matrix` กับคู่ dark ที่ render ทุกอย่างที่เราเพิ่ม เพื่อให้ axe ตรวจกฎของเราครบ 8 style ทั้ง light และ dark                                                                                                                                                                                        |
| P3  | เพิ่มอย่างเดียว (D3)                    | ชื่อและค่า prop ของ shadcn คงเดิม component ที่ใช้ด้วย prop ของ shadcn อย่างเดียวต้อง render เหมือนต้นทาง และ example ของต้นทางต้องไม่ถูกแก้เพราะ API ของเรา (มี test)                                                                                                                                                                                     |
| P4  | ระยะห่างด้านในของ overlay             | ของเดิมใช้ `size` ซึ่งซ้ำกับ `size` ของ shadcn ใน AlertDialog จึงใช้ชื่อใหม่ `spacing` (`default`, `sm`) กับ overlay ทุกตัว โดย `default` คือ padding ของต้นทาง **ต่างจากของเดิม** (ToggleGroup ของ shadcn มี prop `spacing` อยู่แล้วในความหมายช่องว่างระหว่างปุ่ม เป็นคนละ component)                                                                              |
| P5  | `width` ของ AlertDialog             | **ตัดออก** เพราะ `size` ของ shadcn (`default`, `sm`) ทำหน้าที่นี้อยู่แล้ว                                                                                                                                                                                                                                                                        |
| P6  | Badge                               | คง `variant` 6 ค่าของ shadcn เพิ่มสี `brand`, `success`, `warning` เพิ่ม `appearance` (`soft`, `solid`, `outline`) สำหรับ 3 สีนี้กับ `destructive` และเพิ่ม `size` **ไม่เพิ่ม `neutral` ของเดิม** ให้ใช้ `secondary`, `default`, `outline` ของ shadcn                                                                                                      |
| P7  | ปุ่มปิดของ Dialog                      | คงหน้าตาของ shadcn (ปุ่ม ghost) **ไม่เปลี่ยนเป็น outline แบบของเดิม** เพราะเป็นการเปลี่ยนหน้าตาของ shadcn เพิ่มเฉพาะ `closeLabel`                                                                                                                                                                                                                     |
| P8  | `width` ของ Dialog                  | เป็น prop ที่เพิ่ม: `default` คือความกว้างของต้นทาง (`sm:max-w-sm` ใน nova, lyra, mira และ `sm:max-w-md` ในอีก 5 style) แล้วมี `lg`, `xl` **ตัด `sm` ของเดิมออก** เพราะ `default` ของต้นทางแคบอยู่แล้ว                                                                                                                                                   |
| P9  | DOM ของ Button                      | Button ที่ไม่ส่ง `loading`, `startIcon`, `endIcon` ต้องได้ DOM เหมือนต้นทางทุกประการ (ไม่มี span ห่อ children) เพราะ component ของต้นทาง 14 ตัวใช้ Button                                                                                                                                                                                              |
| P10 | attribute ที่เราเพิ่ม                   | ใช้ชื่อใหม่เท่านั้น (`data-appearance`, `data-width`, `data-spacing`, `data-loading`) **ไม่เพิ่ม `data-variant` และ `data-size` บน component ที่ต้นทางไม่ได้ใส่** (Button, `size` ของ Badge) เพราะกฎของต้นทางมี selector ที่ติด attribute สองชื่อนี้ของลูก เช่น `group-has-data-[variant=ghost]/message` และ `has-data-[size=sm]` (มี test) **ต่างจากของเดิมที่ใส่ทุกตัว** |
| P11 | รายการ Patches                      | ต้องตรงกับไฟล์ที่ต่างจากต้นทางจริงทุกไฟล์ (มี test) และ `upstream:compare` ถือว่า item ที่มีไฟล์ในรายการเป็นความต่างที่รู้แล้ว                                                                                                                                                                                                                                  |
| P12 | lint ของ component ที่เราแก้           | เปิดกฎ jsx-a11y 7 ข้อกลับมาเฉพาะไฟล์ component ที่อยู่ใน Patches บรรทัดของต้นทางที่ไม่ผ่านให้ปิดเฉพาะบรรทัดพร้อมเหตุผล `upstream`                                                                                                                                                                                                                          |
| P13 | ลำดับของรายการ                       | spec ข้อ 7 ให้ทำรายการก่อน แผนนี้ทำหลังกลุ่มนำร่อง (Task 10–12) เพื่อให้รายการใช้รูปแบบที่พิสูจน์แล้ว ส่วน 4 ตัวนำร่อง spec วิเคราะห์ไว้แล้ว                                                                                                                                                                                                                       |
| P14 | directive ของต้นทาง                  | ไฟล์ที่ต้นทางไม่มี `"use client"` ต้องไม่มีต่อไป เพราะ server component เรียก `buttonVariants()` และตัวอื่นแบบเดียวกันได้ในของ shadcn โค้ดที่ต้องใช้ hook แยกไป `<name>-client.tsx` ซึ่งเป็น registry item ของตัวเอง (เพิ่มระหว่างทำ Task 6 เมื่อ 2026-12-12)                                                                                                          |
| P15 | story ของเรากับข้อยกเว้น a11y ของต้นทาง | story ของเราทดสอบสิ่งที่เราเพิ่ม variant ของต้นทางที่กฎของต้นทางเองไม่ผ่าน axe ไม่ render ใน story ที่มองเห็น และไม่ทับกฎของต้นทางเพื่อให้ผ่าน (เพิ่มระหว่างทำ Task 6 เมื่อ 2026-12-12)                                                                                                                                                                             |

## Global Constraints

- ต้นทาง: `shadcn-ui/ui` commit `c666d3cf934de461faf5ebfb24717cf06ab3bbd5` และ `shadcn` pin ตรงตัว `"4.24.1"`
- style: `vega`, `nova`, `maia`, `lyra`, `mira`, `luma`, `sera`, `rhea` style อ้างอิงคือ `nova`
- ไฟล์ใน `packages/ui/upstream/` และ `packages/ui/legacy/` ห้ามแก้
- **เพิ่มอย่างเดียว (D3):** ห้ามลบ เปลี่ยนชื่อ หรือเปลี่ยนความหมายของ prop, ค่า, export และ `data-slot` ของต้นทาง ของเราเพิ่มเป็น prop, ค่า และ part ใหม่ component ที่ใช้ด้วย prop ของต้นทางอย่างเดียวต้อง render เหมือนต้นทาง: DOM เดิมและหน้าตาเดิม สิ่งที่เพิ่มได้มีเฉพาะ attribute ชื่อใหม่ และ class ที่มีผลเฉพาะเมื่อใช้ prop ของเรา ข้อยกเว้นมีได้เฉพาะการแก้ a11y ตาม spec 6.4 ซึ่งสัญญาของ task ต้องเขียนกำกับว่า "ข้อยกเว้น a11y" และต้องอยู่ในตาราง README
- attribute ที่เราเพิ่มต้องไม่ใช่ชื่อที่ selector ของต้นทางติดจากลูก (`has-data-[…]`, `group-has-data-[…]`, `in-data-[…]`, `**:data-[…]`) จึงไม่เพิ่ม `data-variant` และ `data-size` บน component ที่ต้นทางไม่ได้ใส่ prop ที่เราเพิ่มออกเป็น `data-appearance`, `data-width`, `data-spacing`, `data-loading`, `data-corner-close` (ปุ่ม X ในตัวของ Dialog) และ part ที่เราเพิ่มมี `data-slot`
- **directive ของต้นทาง (P14):** ไฟล์ที่ต้นทางไม่มี `"use client"` ต้องไม่มีต่อไป และสิ่งที่ไฟล์นั้น export ต้องเรียกจาก server component ได้เหมือนเดิม (เช่น `buttonVariants()`) โค้ดที่ต้องใช้ hook, effect หรือ ref แยกไป `src/components/<name>-client.tsx` (บรรทัดแรก `"use client"`) เป็น registry item `<name>-client` ชนิด `registry:ui` ใน `registry.json` ไฟล์นี้ห้าม import `<name>.tsx` และ test ใน `scripts/patches.test.ts` นับมันเป็นส่วนของ `<name>.tsx`
- ไฟล์ใน `src/examples` ห้ามแก้เพราะ API ของเรา ถ้า example ของต้นทางพัง แปลว่า component ผิดกติกาเพิ่มอย่างเดียว
- เริ่มจากไฟล์ใน `src/components` เสมอ ห้ามวางไฟล์จาก `legacy/` ทับ ให้ย้ายพฤติกรรมและ story ไม่ย้าย class (spec 6.4) และไม่จัดรูปหรือเปลี่ยนชื่อของต้นทางโดยไม่จำเป็น (spec 6.2)
- ห้ามใช้ token `--control-*`, `--surface-*`, `--popup-shadow`, `--theme-font-*` และ `data-theme`
- กติกาในไฟล์ที่ fork (spec 6.8): class ทิศทางเชิงกายภาพ (`ml-`, `pr-`), `import { cn } from "cn"`, import ของ React ตามต้นทาง, ไอคอนผ่าน `IconPlaceholder` ที่ระบุครบ 5 library และชุดชื่อต้องเป็นชุดที่ต้นทางใช้อยู่แล้ว
- หน้าตาที่ต่างกันตาม style อยู่ในชื่อ `cn-*` พร้อมกฎครบ 8 ไฟล์ `src/styles/athene/style-<style>.css` class ที่เหมือนกันทุก style (โครงสร้าง) อยู่ใน component
- รูปร่างและความหนาแน่นมาจากต้นทาง กฎของเราเพิ่มเฉพาะสิ่งที่ prop และ part ที่เราเพิ่มต้องใช้ (spec 6.3)
- กฎที่ทับชื่อของต้นทางต้องมี comment บอกเหตุผลเหนือกฎ และทับได้เฉพาะเมื่อ component ที่ใช้ด้วย prop ของต้นทางยัง render เหมือนเดิม
- ข้อความที่เราเพิ่มมาจาก prop `xxxLabel` ข้อความที่ต้นทางเขียนตายตัวให้เปิดเป็น prop โดยค่าเริ่มต้นเท่ากับของต้นทาง คำเตือนตอน dev ผ่าน `warnOnce`
- D5: กฎและโค้ดที่เราเขียนต้องผ่าน a11y เสมอ story ของเราห้ามปิดกฎ axe ข้อยกเว้นมีได้เฉพาะ story ของต้นทางใน `src/examples/a11y-exceptions.ts`
- **story ของเราทดสอบสิ่งที่เราเพิ่ม (P15):** variant ของต้นทางที่กฎของต้นทางเองไม่ผ่าน axe (มีข้อยกเว้นบันทึกไว้สำหรับ example ของมัน) ไม่ render ใน story ที่มองเห็น พร้อม comment บอกเหตุผล ถ้าข้อตรวจที่ไม่เกี่ยวกับหน้าตาต้องใช้ variant นั้น หรือ story ต้องใช้ markup ที่จงใจผิดเพื่อทดสอบคำเตือนตอน dev ให้ render ใน container ที่ `hidden` พร้อม comment ห้ามทับกฎของต้นทางเพื่อให้ผ่าน container ที่ `hidden` ตรวจด้วย review ไม่มี guard ตรวจ
- ทุกไฟล์ใน `src` ที่ต่างจากต้นทางต้องมีบรรทัดใน `UPSTREAM.md` หัวข้อ Patches รูป ``- `src/<path>`: <ต่างตรงไหนและทำไม>``
- สิ่งที่เราเพิ่มทุกจุดอยู่ในตาราง "Additions to shadcn" ของ `README.md`
- ที่ติดตั้งใน client: `components/athene-x`, `lib/athene-x`, `hooks/athene-x`
- ทำบน branch `rebuild/shadcn-base` ห้าม push เข้า `main` repo เป็นสาธารณะ ห้ามใส่ชื่อโปรเจกต์ภายใน URL ภายใน หรือ secret
- ทุก task จบด้วย `pnpm check` ผ่าน (รันจาก root)

## Review Focus

1. **client ที่ใช้ style อื่นนอกจาก `nova` หรือใช้ dark** ต้องได้ variant และ part ที่เราเพิ่มในหน้าตาที่อ่านออกและผ่าน contrast → story `Matrix` กับคู่ dark ของทุก component นำร่องรันใน 8 style (Task 6–9) และ test ใน Task 1 กันไม่ให้ story ของเราปิดกฎ axe
2. **คนที่ copy ตัวอย่างหรือ block ของ shadcn มาใช้กับ component ของเรา** ต้องใช้ได้โดยไม่แก้ และได้หน้าตาเดิม รวมถึงเมื่อ component ของเราอยู่ใน component อื่นของ shadcn (Button แบบ ghost ใน Message) → Task 4 ทดสอบว่าไม่มี example ของต้นทางถูกแก้เพราะ API และไม่มี attribute ที่เราเพิ่มไปติด selector ของต้นทาง และ Task 6 ทดสอบว่า Button ธรรมดาได้ DOM เหมือนต้นทาง
3. **client ที่ติดตั้ง component ที่เราแก้เพียงตัวเดียว** ต้องได้ไฟล์ lib ที่มัน import (`warn`, `refs`) ใน `lib/athene-x` และ typecheck ผ่าน → Task 5 ให้ build หา dependency จาก import และ Task 6 เพิ่มข้อตรวจใน `registry:test`
4. **client ที่ตั้ง `iconLibrary` เป็น hugeicons, phosphor หรือ remixicon** ต้องไม่ได้ import ไอคอนที่ไม่มีอยู่จริงจากไอคอนที่เราเพิ่ม → Task 6 เพิ่ม test ว่าชุดชื่อของทุก `IconPlaceholder` ใน `src` เป็นชุดที่มีใน `upstream/`
5. **คนที่ส่ง prop ที่เราเพิ่มคู่กับค่าที่มันไม่มีผล** (`<Badge variant="secondary" appearance="solid">`) ต้องได้คำเตือนตอน dev ไม่ใช่ถูกเมินเงียบ ๆ → Task 7 ทดสอบ `warnOnce`

---

## สูตรต่อ component (Task 6–9 ทำตามนี้)

คำสั่งทั้งหมดรันจาก root ของ repo แทน `<name>` ด้วยชื่อไฟล์ของ component

1. **อ่านสามแหล่ง:** `packages/ui/src/components/<name>.tsx` (จุดเริ่ม), `packages/ui/legacy/components/<name>.tsx` กับ `<name>.stories.tsx` (พฤติกรรมที่ต้องได้) และกฎ `cn-<name>*` ใน `packages/ui/upstream/styles/style-nova.css`
2. **ย้าย story ก่อน:** คัดลอก story จาก legacy ไป `packages/ui/src/components/<name>.stories.tsx` ห่อ `play` ทุกตัวด้วย `referencePlay` (ยกเว้นที่ task ระบุว่ารันทุก style) ตัด story ที่ task ระบุ เปลี่ยน prop และ attribute ของเดิมเป็นชื่อตามสัญญาของ task และแก้ markup ของ story ไม่ให้พึ่ง token ที่ถอดแล้ว
3. **รันให้ล้ม:** `pnpm --filter @athene-x/ui exec vitest run --project storybook:nova src/components/<name>.stories.tsx` คาดว่า FAIL เพราะ prop และ part ยังไม่มี
4. **แก้ engine** ใน `src/components/<name>.tsx` ตามสัญญาของ task
5. **เขียนกฎ** ของชื่อ `cn-*` ใหม่ลงทั้ง 8 ไฟล์ `packages/ui/src/styles/athene/style-<style>.css` (รูปเดียวกับต้นทาง `.style-<style> { .cn-x { @apply …; } }` สร้างไฟล์ถ้ายังไม่มี) ชื่อ `cn-*` ที่ใส่ตามเงื่อนไขต้องอยู่ใน `cva` เพราะตัวแปลงของ build ไม่แปลง `cond && "cn-x"`
6. **เพิ่ม `Matrix` กับคู่ dark** (`export const MatrixDark = inDark(Matrix)`) ที่ render ทุก variant, size และ part ที่เราเพิ่ม ไม่มี `play`
7. **ปรับค่า pixel ใน `play`** ให้เป็นค่าของ `nova` (ค่าของ legacy เป็นของหน้าตาเดิม)
   - **story `…MatchesUpstream` หนึ่งตัวต่อ component (ส่วนหนึ่งของข้อ 7):** เทียบ component ที่ใช้ด้วย prop ของต้นทางอย่างเดียวกับสำเนาของต้นทาง ผ่านตัวช่วย `snapshot` และ `expectSameSnapshot` ที่ใช้ร่วมกัน `play` ไม่ห่อ `referencePlay` จึงรันทุก style สำเนาของต้นทางอยู่ในไฟล์ story ระหว่าง `// upstream-replica: <file> <Name> …` กับ `// end upstream-replica` และลงชื่อไว้ในรายการของ `scripts/replicas.test.ts` ซึ่งตรวจว่าสำเนาตรงกับไฟล์ของต้นทาง ตัวช่วยของ story ที่ใช้ร่วมกันอยู่ใน `packages/ui/src/internal/story.ts`: `referencePlay`, `inDark`, `wait`, `resetWarnings`, `silenceWarnings`, `spyOnConsole`, `expectClosed`, `snapshot`, `expectSameSnapshot`, `parkPointer`, `releasePointer` ห้ามเขียนตัวช่วยเหล่านี้ซ้ำในไฟล์ story
8. **ตรวจผู้ใช้ใน `src`:** typecheck ของ component และ example อื่นต้องผ่านโดยไม่แก้ไฟล์เหล่านั้น และ story ของ example ที่ใช้ component นี้ต้องผ่านครบ 8 style โดยไม่มีข้อยกเว้นเพิ่ม
9. **บันทึก:** เพิ่มบรรทัดใน Patches ของ `packages/ui/UPSTREAM.md`, เพิ่ม path ใน override ของ `.oxlintrc.json` ที่เปิดกฎ a11y 7 ข้อกลับมา (รูปตามที่ test ของ Task 4 กำหนด สร้าง override นี้ถ้ายังไม่มี แล้วแก้หรือปิดเฉพาะบรรทัดของต้นทางที่ไม่ผ่านพร้อมเหตุผล `upstream`) และเพิ่มแถวในตาราง "Additions to shadcn" ของ `README.md` ถ้ามี `<name>-client.tsx` (P14) ให้เพิ่ม path ของมันใน override เดียวกัน และเพิ่ม item ของมันใน `registry.json`
10. **รันให้ผ่าน:** คำสั่งในข้อ 3 แล้ว `pnpm --filter @athene-x/ui exec vitest run src/components/<name>.stories.tsx` (8 style) แล้ว `pnpm check`
11. **commit** ตามข้อความที่ task ระบุ

---

### Task 1: ตัวช่วยของ story (`referencePlay`, `inDark`) และตัวกันข้อยกเว้น a11y

**Files:**

- Create: `packages/ui/src/internal/story.ts`
- Create: `packages/ui/src/internal/story.stories.tsx`
- Create: `packages/ui/scripts/stories.test.ts`

**Interfaces:**

- Consumes: `__ATHENE_STYLE__` (ค่าคงที่ที่ plugin `atheneStyle` กำหนด ประกาศ type ใน `src/examples/athene-style.d.ts`), `StyleName` จาก `scripts/styles.ts`
- Produces:

```ts
// packages/ui/src/internal/story.ts
export const REFERENCE_STYLE: StyleName // "nova"
/** คืน play เดิมใน style อ้างอิง และ undefined ใน style อื่น */
export function referencePlay<T>(play: T): T | undefined
/** story เดิมที่ตั้ง globals.theme เป็น "dark" */
export function inDark<S extends { globals?: Record<string, unknown> }>(story: S): S
```

- [ ] **Step 1: เขียน story ทดสอบ** ใน `story.stories.tsx` (`title: "Internal/Story"`) สองตัว `play` ไม่ห่อ จึงรันทุก style:

```tsx
export const ReferencePlayOnlyInNova: Story = {
  play: async () => {
    const wrapped = referencePlay(async () => {})
    await expect(wrapped !== undefined).toBe(
      __ATHENE_STYLE__ === REFERENCE_STYLE
    )
  },
}
export const DarkStoryIsDark: Story = inDark({
  play: async () => {
    await expect(document.documentElement.classList.contains("dark")).toBe(true)
  },
})
```

- [ ] **Step 2: รันให้ล้ม** `pnpm --filter @athene-x/ui exec vitest run src/internal/story.stories.tsx` คาดว่า FAIL (ไม่มี `story.ts`)
- [ ] **Step 3: เขียน `story.ts`** ตาม Interfaces
- [ ] **Step 4: รันซ้ำ** คาดว่า PASS ครบ 8 project
- [ ] **Step 5: เขียน `scripts/stories.test.ts`** สองข้อ แล้วรัน `node --test packages/ui/scripts/stories.test.ts` คาดว่า PASS:
  - `only upstream.stories.tsx reads the a11y exceptions`: ไฟล์ `.ts`/`.tsx` ใต้ `src` ที่มีข้อความ `a11y-exceptions` มีได้เฉพาะ `src/examples/upstream.stories.tsx` (กับตัวไฟล์ `a11y-exceptions.ts` เอง)
  - `our stories never turn an axe rule off`: ไฟล์ `*.stories.tsx` ใต้ `src/components` และ `src/internal` ต้องไม่ตรงกับ `/enabled:\s*false/` และ `/a11y:\s*\{[^}]*(disable|test:\s*"(off|todo)")/`
- [ ] **Step 6:** `pnpm check` ผ่าน แล้ว commit `test(ui): reference-style plays and a guard on axe exceptions`

### Task 2: กันรูปจากเน็ตใน story test แล้วไล่ข้อยกเว้น a11y ใหม่

**Files:**

- Modify: `packages/ui/vitest.config.ts`
- Modify: `packages/ui/src/internal/story.stories.tsx`
- Modify: `packages/ui/src/examples/a11y-exceptions.ts`

**Interfaces:**

- Consumes: ไม่มี
- Produces: browser ของ test ติดต่อได้เฉพาะ `localhost` และ `127.0.0.1`

- [ ] **Step 1: เพิ่ม story `RemoteHostsAreBlocked`** (`play` ไม่ห่อ): render `<img src="https://github.com/shadcn.png" alt="" />` แล้วรอจนรูปจบการโหลด (`complete === true`) และตรวจ `naturalWidth === 0`
- [ ] **Step 2: รันให้ล้ม** `pnpm --filter @athene-x/ui exec vitest run --project storybook:nova src/internal/story.stories.tsx` คาดว่า FAIL (รูปโหลดได้)
- [ ] **Step 3: ส่ง argument ให้ Chromium** ผ่าน launch options ของ provider `playwright(...)` ใน `vitest.config.ts`: `--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1` (ดูชื่อ option จาก type ของ `@vitest/browser-playwright` ที่ติดตั้งอยู่) พร้อม comment ว่าทำให้ผลของ story ไม่ขึ้นกับเครือข่าย
- [ ] **Step 4: รันซ้ำ** คาดว่า PASS
- [ ] **Step 5: ไล่ข้อยกเว้นใหม่** สำหรับ 8 story ของ example ที่โหลดรูปจากเน็ต (`AttachmentLight/Dark`, `AvatarLight/Dark`, `CardLight/Dark`, `DropdownMenuLight/Dark`): ลบรายการของ 8 ชื่อนี้ออกจาก `a11yExceptions` รัน `pnpm --filter @athene-x/ui exec vitest run src/examples/upstream.stories.tsx -t "Attachment|Avatar|Card|Dropdown Menu"` แล้วใส่กลับเฉพาะกฎที่ล้มจริง ระบุ style ที่ล้มและ selector ใน comment ตามรูปเดิมของไฟล์
- [ ] **Step 6: รันคำสั่งใน Step 5 สองรอบติดกัน** คาดว่า PASS ทั้งสองรอบและผลตรงกัน
- [ ] **Step 7:** `pnpm check` ผ่าน แล้ว commit `test(ui): block remote hosts in story tests and re-derive the affected exceptions`

### Task 3: Tailwind ไม่สแกน `legacy/` และ plugin โหลดไฟล์ style ใหม่เอง

**Files:**

- Modify: `packages/ui/.storybook/preview.css`
- Modify: `packages/ui/scripts/vite-style-plugin.ts`
- Modify: `packages/ui/scripts/vite-style-plugin.test.ts`
- Modify: `packages/ui/src/internal/story.stories.tsx`

**Interfaces:**

- Consumes: `loadStyleMap(style)` จาก `scripts/style.ts`
- Produces:

```ts
export function atheneStyle(options: {
  style: StyleName
  /** สำหรับ test เท่านั้น ค่าเริ่มต้นคือ loadStyleMap */
  loadMap?: (style: StyleName) => Promise<Record<string, string>>
}): Plugin
```

plugin มี hook `watchChange(id)`: เมื่อ `id` คือ `upstream/styles/style-<style>.css` หรือ `src/styles/athene/style-<style>.css` ของ style ตัวเอง ให้ทิ้ง map และ cache ของ transform และตอน dev ให้ browser โหลดใหม่ทั้งหน้า ทั้งสองไฟล์ถูกลงทะเบียนด้วย `addWatchFile`

- [ ] **Step 1: เขียน story `LegacyClassesAreNotGenerated`** (`play` ไม่ห่อ): render `<div>` ที่ class ประกอบตอน runtime จาก `["border-(length:", "--control-border-width)"].join("")` (class นี้มีเฉพาะใน `legacy/` การประกอบตอน runtime ทำให้ Tailwind ไม่เห็นจากไฟล์นี้) พร้อม `style={{ "--control-border-width": "7px", borderStyle: "solid" }}` แล้วตรวจว่า `getComputedStyle(div).borderTopWidth !== "7px"`
- [ ] **Step 2: รันให้ล้ม** ใน `storybook:nova` คาดว่า FAIL (Tailwind สร้าง class เพราะสแกน `legacy/`)
- [ ] **Step 3: เพิ่มใน `preview.css`** ใต้ `@import`: `@source not "../legacy";` และ `@source not "../upstream";` พร้อม comment เหตุผล
- [ ] **Step 4: รันซ้ำ** คาดว่า PASS แล้วรัน `pnpm --filter @athene-x/ui exec vitest run src/examples/style.stories.tsx` ครบ 8 project คาดว่า PASS
- [ ] **Step 5: เขียน test ใน `vite-style-plugin.test.ts`** ชื่อ `a changed style sheet reloads the style map`: สร้าง plugin ด้วย `loadMap` ที่นับจำนวนครั้งและคืน `{ "cn-x": "a" }` ครั้งแรก `{ "cn-x": "b" }` ครั้งถัดไป เรียก `transform` กับ source ที่มี `className="cn-x"` ได้ `a` เรียก `watchChange` ด้วย path ของ `src/styles/athene/style-nova.css` แล้ว `transform` source เดิมได้ `b` และ `watchChange` ด้วย path ของ style อื่นไม่ทำให้โหลดใหม่
- [ ] **Step 6: รันให้ล้ม** `node --test packages/ui/scripts/vite-style-plugin.test.ts` คาดว่า FAIL
- [ ] **Step 7: แก้ plugin** ตาม Interfaces แล้วรันซ้ำ คาดว่า PASS
- [ ] **Step 8:** `pnpm check` ผ่าน แล้ว commit `fix(ui): keep legacy out of Tailwind's scan and reload a changed style sheet`

### Task 4: รายการ Patches ที่ตรงกับของจริง, ตัวกันกติกาเพิ่มอย่างเดียว, lint และ compare

**Files:**

- Create: `packages/ui/scripts/patches.test.ts`
- Modify: `packages/ui/scripts/compare-upstream.ts`, `packages/ui/scripts/compare-upstream.test.ts`
- Modify: `packages/ui/UPSTREAM.md`

**Interfaces:**

- Consumes: `knownPatches(markdown: string): Set<string>` (path รูป `src/...`) และ `compareItem(name, ours, theirs, style, patches)` จาก `scripts/compare-upstream.ts`
- Produces:
  - `compareItem`: item ที่มีไฟล์ใดอยู่ใน `patches` ความต่างทุกข้อของ item นั้น (เนื้อไฟล์, `dependencies`, `registryDependencies`) ได้ `known: true`
  - ค่าคงที่ใน `patches.test.ts`:
    - `TYPECHECK_PATCHES`: `src/examples/chart-example.tsx`, `src/examples/field-example.tsx`, `src/examples/sidebar-icon-example.tsx`, `src/examples/toggle-group-example.tsx`
    - `A11Y_RULES_FOR_OUR_CODE`: `jsx-a11y/anchor-is-valid`, `jsx-a11y/click-events-have-key-events`, `jsx-a11y/control-has-associated-label`, `jsx-a11y/img-redundant-alt`, `jsx-a11y/no-noninteractive-element-interactions`, `jsx-a11y/no-noninteractive-tabindex`, `jsx-a11y/prefer-tag-over-role`
    - `ALLOWED_REACTIVE_ATTRIBUTES: Record<string, string[]>` (เริ่มว่าง): attribute ที่ไฟล์นั้นตั้งใจเพิ่มเพื่อให้กฎของต้นทางทำงาน

- [ ] **Step 1: เขียน `patches.test.ts`** สี่ข้อ (ข้อ 1 และ 3 ใช้ tree เดียวกันจาก `node scripts/vendor-upstream.ts --write-src=<temp dir>` ที่รันจาก `packages/ui` แล้วลบ temp dir เมื่อจบ):
  - `Patches lists exactly the files that differ from upstream`: เทียบทุกไฟล์ใน tree กับไฟล์เดียวกันใต้ `src/` ชุดของไฟล์ที่ต่างหรือไม่มีใน `src/` ต้องเท่ากับ `knownPatches(UPSTREAM.md)` พอดี
  - `no upstream example is patched for our API`: path ใน Patches ที่ขึ้นต้นด้วย `src/examples/` ต้องอยู่ใน `TYPECHECK_PATCHES` ทุกตัว
  - `we add no attribute that an upstream ancestor selector reacts to`: ชุดชื่อ "attribute ที่ติดจากลูก" คือชื่อ `<x>` จากทุก `has-data-[<x>`, `group-has-data-[<x>`, `in-data-[<x>` และ `**:data-[<x>` ในไฟล์ `upstream/styles/style-*.css` และไฟล์ใต้ `upstream/base/ui` (ตัดส่วนหลัง `=`, `$`, `^`, `]`) สำหรับทุก component ใน Patches ชื่อ `data-<x>` ที่มีในไฟล์ของเราแต่ไม่มีในไฟล์เดียวกันของ tree ต้องไม่อยู่ในชุดนี้ ยกเว้นที่ระบุใน `ALLOWED_REACTIVE_ATTRIBUTES` ของไฟล์นั้น
  - `components we changed are linted for a11y`: ทุก path ใน Patches ที่ขึ้นต้นด้วย `src/components/` ต้องอยู่ใน `files` (เติม `packages/ui/` ข้างหน้า) ของ override ใน `.oxlintrc.json` ที่ตั้งกฎทั้ง 7 ข้อของ `A11Y_RULES_FOR_OUR_CODE` เป็น `"error"` และ override นั้นต้องอยู่หลัง override ที่ปิดกฎเหล่านี้ (ถ้ายังไม่มี component ใน Patches ข้อนี้ผ่านโดยไม่ต้องมี override)
- [ ] **Step 2: รัน** `node --test packages/ui/scripts/patches.test.ts` คาดว่า PASS ทั้งสี่ข้อกับ Patches 4 บรรทัดปัจจุบัน แล้วพิสูจน์ว่าล้มได้สองทาง (คืนไฟล์ทุกครั้ง):
  - เพิ่มช่องว่างท้ายไฟล์ `src/components/kbd.tsx` ชั่วคราว ข้อแรกต้อง FAIL ที่ชื่อไฟล์นั้น
  - เพิ่ม `data-size="sm"` บน root ของ `src/components/kbd.tsx` และเพิ่มบรรทัดของไฟล์นี้ใน Patches ชั่วคราว ข้อสามต้อง FAIL ที่ `data-size`
- [ ] **Step 3: เขียน test ใน `compare-upstream.test.ts`** ชื่อ `differences of an item we changed are known`: item ที่ `registryDependencies` ต่างและไฟล์อยู่ใน `patches` ได้ `known: true` ทุกข้อ ส่วน item ที่ไฟล์ไม่อยู่ใน `patches` ได้ `known: false`
- [ ] **Step 4: รันให้ล้ม** แล้วแก้ `compareItem` แล้วรันให้ผ่าน
- [ ] **Step 5: แก้ `UPSTREAM.md`:** หัวข้อ Patches บอกว่ารายการนี้ถูกตรวจด้วย `scripts/patches.test.ts` ต้องตรงกับไฟล์ที่ต่างจริง และ example ห้ามถูกแก้เพราะ API ของเรา ขั้นที่ 7 เปลี่ยนประโยค "do not add a file to Patches to silence it" เป็น: ความต่างของ item ที่ไม่มีไฟล์ใน Patches คือบั๊กของ build หรือของ normalization
- [ ] **Step 6:** `pnpm check` ผ่าน แล้ว commit `test(ui): keep the Patches list exact and guard the additive rule`

### Task 5: build หา dependency ระหว่าง item จาก import

**Files:**

- Modify: `packages/ui/scripts/registry-items.ts`
- Modify: `packages/ui/scripts/registry.test.ts`

**Interfaces:**

- Consumes: `RegistryItem`, `mergeItems`, `loadRegistryItems` จาก `scripts/registry-items.ts`
- Produces:

```ts
/**
 * ชื่อ item ที่ไฟล์ของ item นี้ import (`@athene-x/ui/components|lib|hooks/<name>`)
 * แต่ยังไม่อยู่ใน registryDependencies ไม่นับตัวเอง และไม่นับ `@athene-x/ui/internal/*`
 */
export function missingInternalDependencies(
  item: RegistryItem,
  sources: string[],
  ownerOf: ReadonlyMap<string, string> // "lib/warn" -> "warn"
): string[]
```

`loadRegistryItems()` เติมชื่อที่ได้ลงใน `registryDependencies` ของทุก item หลัง `mergeItems` และ throw ถ้า import ชี้ไปไฟล์ที่ไม่มี item ไหนเป็นเจ้าของ

- [ ] **Step 1: เขียน test** `missingInternalDependencies finds the items a file imports`:
  - source ที่ import `@athene-x/ui/lib/warn`, `@athene-x/ui/components/button` และ `@athene-x/ui/internal/icon-placeholder` กับ item ที่มี `registryDependencies: ["button"]` ได้ `["warn"]`
  - import ไฟล์ของ item ตัวเองได้ `[]`
- [ ] **Step 2: รันให้ล้ม** `node --test packages/ui/scripts/registry.test.ts`
- [ ] **Step 3: เขียนฟังก์ชันและต่อเข้า `loadRegistryItems`**
- [ ] **Step 4: รันให้ผ่าน** แล้วรัน `pnpm --filter @athene-x/ui upstream:compare nova` คาดว่ายัง 67/67 (item ของต้นทางระบุ dependency ครบอยู่แล้ว จึงไม่มีอะไรถูกเติม)
- [ ] **Step 5:** `pnpm check` ผ่าน แล้ว commit `feat(ui): derive registry dependencies from imports`

### Task 6: Button

**Files:**

- Modify: `packages/ui/src/components/button.tsx`
- Create: `packages/ui/src/components/button.stories.tsx`, `packages/ui/src/components/button.type-test.tsx`
- Create: `packages/ui/src/components/button-client.tsx` (P14: ส่วนที่ใช้ hook ของ Button, `button.tsx` ไม่มี `"use client"` เหมือนต้นทาง) และ Modify: `packages/ui/registry.json` (item `button-client`)
- Create: `packages/ui/src/styles/athene/style-<style>.css` (8 ไฟล์)
- Modify: `packages/ui/scripts/style-coverage.test.ts`, `packages/ui/scripts/style.test.ts`, `packages/ui/scripts/test-registry.ts`, `packages/ui/scripts/patches.test.ts`
- Modify: `packages/ui/UPSTREAM.md`, `.oxlintrc.json`, `README.md`

**Interfaces:**

- Consumes: `referencePlay`, `inDark` (Task 1), `ALLOWED_REACTIVE_ATTRIBUTES` (Task 4), `useMergedRefs` จาก `@athene-x/ui/lib/refs`, `warnOnce` จาก `@athene-x/ui/lib/warn`, `IconPlaceholder`
- Produces: Button ที่มี `loading` ซึ่ง AlertDialogAction ใน Task 8 ใช้

**สัญญา** (คงทุกอย่างของต้นทาง แล้วเพิ่ม):

| สิ่งที่เพิ่ม                                   | รายละเอียด                                                                                                                                                                                                                                                                                                           |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `variant`: `brand`, `success`, `warning` | ชื่อ `cn-button-variant-brand`, `cn-button-variant-success`, `cn-button-variant-warning`                                                                                                                                                                                                                              |
| `startIcon`, `endIcon`                   | ห่อด้วย `<span data-icon="inline-start">` / `<span data-icon="inline-end">` เพื่อให้กฎ padding ของต้นทาง (`has-data-[icon=inline-start]`) ทำงาน จึงเพิ่ม `"src/components/button.tsx": ["data-icon"]` ใน `ALLOWED_REACTIVE_ATTRIBUTES`                                                                                       |
| `loading`, `loadingLabel = "Loading"`    | spinner แทน `startIcon` หรืออยู่กลางปุ่มโดยขนาดปุ่มไม่เปลี่ยน, `data-loading`, `aria-busy`, กดไม่ได้แต่ focus ได้, live region `aria-live="polite"` เมื่อส่ง `loading` (รวม `false`)                                                                                                                                                 |
| ไอคอน spinner                            | `IconPlaceholder` ชุดเดียวกับ `src/components/spinner.tsx`: `Loader2Icon`, `IconLoader`, `Loading03Icon`, `SpinnerIcon`, `RiLoaderLine`                                                                                                                                                                                |
| `render` ที่เป็นลิงก์ (element ที่มี `href`)     | **ข้อยกเว้น a11y** (มีผลโดยไม่ต้องใช้ prop ของเรา): คง semantic ของลิงก์ ไม่ผ่าน primitive ของปุ่ม, `loading`/`disabled` ไม่มีผลและเตือนด้วย `warnOnce`, รองรับ element ที่มาจาก server component (lazy) ส่วน `<a>` ที่ไม่มี `href` ไม่ใช่ลิงก์ จึงผ่าน primitive เหมือนต้นทาง (ได้ `role="button"` และ focus ได้ เช่น `PaginationLink` ที่ใช้ `onClick`) |
| `render` ที่ไม่ใช่ `<button>`                | **ข้อยกเว้น a11y:** ตั้ง `nativeButton` ให้เองเมื่อผู้ใช้ไม่ได้ส่ง `nativeButton`                                                                                                                                                                                                                                                |
| ปุ่มไอคอนที่ไม่มีชื่อ                            | `warnOnce` เมื่อ `size` ขึ้นต้นด้วย `icon` และไม่มี `aria-label`, `aria-labelledby`, `title` หรือข้อความ                                                                                                                                                                                                                      |
| DOM                                      | `<span data-slot="button-label">` ห่อ children **เฉพาะเมื่อส่ง `loading`** (รวม `false`) โดย span รับ gap ของปุ่มต่อ (`gap-[inherit]`) และ **ไม่เพิ่ม `data-variant`, `data-size`** บน root (P10)                                                                                                                              |

กฎ: `brand` เริ่มจากกฎ `cn-button-variant-default` ของ style นั้นโดยแทน `primary` ด้วย `brand` ส่วน `success` และ `warning` เริ่มจาก `cn-button-variant-destructive` โดยแทน `destructive` ปรับจากนั้นได้เฉพาะเมื่อ axe ไม่ผ่าน พร้อม comment เหตุผล class ของ loading ที่เหมือนกันทุก style (`animate-loading-in`, `animate-loading-out`, การวางซ้อน) อยู่ใน component

story ที่ย้าย: ทั้ง 20 ตัวของ legacy โดยตัดข้อตรวจ `data-variant` และ `data-size` ออกจาก `play` `Matrix` render ทุก variant ยกเว้น `destructive` ของต้นทางที่ไม่ผ่าน contrast (P15) × สถานะปกติ, `disabled`, `loading` และทุก size ของ `brand` และเพิ่ม story `PlainButtonMatchesUpstream` (`play` ไม่ห่อ): `<Button variant="ghost" size="sm">Save</Button>` มี child ตัวเดียวคือ text node และชื่อ attribute ทั้งหมดของปุ่มที่ขึ้นต้นด้วย `data-` คือ `data-slot` ตัวเดียว (P9, P10)

- [ ] **Step 1–3:** ทำสูตรข้อ 1–3 (ย้าย `button.type-test.tsx` มาด้วย)
- [ ] **Step 4: เขียน test ใน `style-coverage.test.ts`** ชื่อ `every IconPlaceholder uses a set of names that upstream uses`: ชุดค่า 5 prop ของทุกแท็ก `<IconPlaceholder` ใน `src/components` ต้องเป็นชุดที่ปรากฏในไฟล์ใต้ `upstream/base/ui` รันแล้ว PASS (ยังไม่มีไอคอนที่เราเพิ่ม)
- [ ] **Step 5: เขียน test ใน `style.test.ts`** ชื่อ `our button variants exist in every style`: ทั้ง 3 ชื่อมีค่าไม่ว่างใน map ของทุก style รันให้ล้ม
- [ ] **Step 6:** ทำสูตรข้อ 4–7 จน test ของ Step 5 และ story ใน `nova` ผ่าน
- [ ] **Step 7: เขียน test ใน `style-coverage.test.ts`** ชื่อ `every rule that replaces an upstream name says why`: ในทุกไฟล์ `src/styles/athene/style-<style>.css` กฎของชื่อที่มีใน map ของต้นทางต้องมี comment `/* … */` อยู่บรรทัดก่อนหน้า รันแล้ว PASS แล้วพิสูจน์ว่าล้มได้ด้วยกฎ `.cn-button` ชั่วคราวที่ไม่มี comment ใน `style-nova.css` แล้วลบกฎนั้น
- [ ] **Step 8: เพิ่มข้อตรวจใน `test-registry.ts`** สำหรับ client `plain-nova` และ `themed-lyra` หลังติดตั้ง `button`:
  - มีไฟล์ `src/lib/athene-x/warn.ts` และ `src/lib/athene-x/refs.ts`
  - ไม่มีไฟล์ที่ติดตั้งไหน import `@athene-x/ui/`
  - `button.tsx` ของ `plain-nova` import `Loader2Icon` จาก `lucide-react` ของ `themed-lyra` import `IconLoader` จาก `@tabler/icons-react`
- [ ] **Step 9: เพิ่มหัวข้อ `### Additions to shadcn`** ใต้ `## Component API` ใน `README.md` เป็นตาราง `Component | Added | Notes` แถวแรกคือ Button ตามสัญญา
- [ ] **Step 10:** ทำสูตรข้อ 8–10 แล้วรัน `pnpm --filter @athene-x/ui registry:test` คาดว่าทุกข้อ PASS และ `pnpm --filter @athene-x/ui upstream:compare nova` คาดว่า `button` เป็น known ที่เหลือ equal
- [ ] **Step 11:** commit `feat(ui): button variants, icons and loading on the upstream button`

### Task 7: Badge

**Files:**

- Modify: `packages/ui/src/components/badge.tsx`
- Create: `packages/ui/src/components/badge.stories.tsx`
- Modify: `packages/ui/src/styles/athene/style-<style>.css` (8 ไฟล์)
- Modify: `packages/ui/scripts/style.test.ts`
- Modify: `packages/ui/UPSTREAM.md`, `.oxlintrc.json`, `README.md`

**Interfaces:**

- Consumes: `warnOnce`, `referencePlay`, `inDark`
- Produces: `Badge` กับ `badgeVariants` ที่มี `variant` (ของต้นทาง + 3 สี), `appearance`, `size`

**สัญญา** (คง `variant` 6 ค่าของต้นทางและกฎของมัน แล้วเพิ่ม):

| prop         | ค่า                                                                                                               | ค่าเริ่มต้น              | ชื่อกฎ                                                                                                                                                             |
| ------------ | ---------------------------------------------------------------------------------------------------------------- | -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `variant`    | ของต้นทาง: `default`, `secondary`, `destructive`, `outline`, `ghost`, `link` และเพิ่ม `brand`, `success`, `warning` | `default` (ของต้นทาง) | 3 สีที่เพิ่ม กับ `destructive` ที่ส่ง `appearance`: `cn-badge-color-<variant>` ตั้ง `--badge-color` และ `--badge-foreground`                                                |
| `appearance` | `soft`, `solid`, `outline`                                                                                       | ไม่ระบุ                | `cn-badge-appearance-<appearance>` ใช้สองตัวแปรนั้น                                                                                                                  |
| `size`       | `default`, `sm`                                                                                                  | `default`            | `cn-badge-size-sm`: ลดความสูงและ padding แนวนอนของ `cn-badge` ใน style นั้นลงหนึ่งขั้น ส่วน `sera` ที่ `cn-badge` ไม่มีความสูงและ padding ให้ลดขนาดตัวอักษรหนึ่งขั้น `default` ไม่มีชื่อ |

การเลือก class:

- `variant` เป็น `brand`, `success`, `warning`: ใช้ `cn-badge-color-<variant>` กับ `cn-badge-appearance-<appearance ?? "soft">`
- `variant="destructive"` ที่ส่ง `appearance`: ใช้ `cn-badge-color-destructive` กับ `cn-badge-appearance-<appearance>` ถ้าไม่ส่ง `appearance` ใช้ `cn-badge-variant-destructive` ของต้นทางเหมือนเดิม
- `variant` อื่นของต้นทาง: ใช้กฎของต้นทางเหมือนเดิม ถ้าส่ง `appearance` มาด้วย ให้เมิน และ `warnOnce` ว่า `appearance` ใช้ได้กับ `brand`, `success`, `warning`, `destructive`
- attribute: ต้นทางออก attribute จาก object `state` ของ `useRender` (`slot`, `variant`) เพิ่มใน `state` ได้เฉพาะ `appearance` ที่มีผลจริง (รวม `soft` ที่เป็นค่าเริ่มต้นของ 3 สี) **ห้ามใส่ `size` ใน `state`** เพราะจะกลายเป็น `data-size` (P10)
- `badgeVariants` ที่ export คงวิธีเรียกของต้นทาง (รับ object คืน string) และการเลือก class ทั้งหมดข้างบนอยู่ในฟังก์ชันนี้ ไม่อยู่ใน component เพราะแบบแผนของ shadcn คือเรียก `badgeVariants` ตรง ๆ ชื่อ `cn-*` ต้องอยู่ในรูปที่ build แปลงได้ (string ของ `cva` เหมือนต้นทาง)
- รูปร่างมาจาก `cn-badge` ของต้นทาง และ `render` คงกลไก `useRender` ของต้นทาง
- `badge.tsx` ของต้นทางไม่มี `"use client"` จึงต้องไม่มีต่อไป (P14): คำเตือนเรียก `warnOnce` ตอน render โดยไม่ใช้ effect จึงไม่ต้องมี `badge-client.tsx` และ `badgeVariants()` ต้องเรียกจาก server component ได้
- `BadgeLight` และ `BadgeDark` มีข้อยกเว้น `color-contrast` ในทุก style: variant ของต้นทางที่ไม่ผ่านทำตาม P15 (ไม่ render ใน story ที่มองเห็น ส่วน story ที่ตรวจเฉพาะ attribute, class หรือตัวแปร เช่น `UpstreamVariantsAreUntouched` render ใน container ที่ `hidden` ได้)

story ที่ย้าย: `Variants`, `DarkVariants`, `Link`, `Narrow`, `Attributes` ตัด `Themed` (theme ตอน runtime ถอดแล้ว) และเปลี่ยน `variant="neutral"` ของเดิมเป็นค่าของต้นทางที่ตรงกัน (`secondary` สำหรับ soft, `default` สำหรับ solid, `outline`) `Matrix` render 4 สี (`brand`, `success`, `warning`, `destructive`) × 3 `appearance` × 2 `size`

- [ ] **Step 1–3:** ทำสูตรข้อ 1–3 และเพิ่ม story ห้าตัว:
  - `AppearanceNeedsAColour` (`play` ห่อ `referencePlay`): render `<Badge variant="secondary" appearance="solid">` ตรวจว่า `console.warn` ถูกเรียกด้วยข้อความที่มี `appearance` และ element ไม่มี attribute `data-appearance`
  - `UpstreamVariantsAreUntouched` (`play` ไม่ห่อ): render Badge ครบ 6 `variant` ของต้นทางโดยไม่ส่ง prop ที่เราเพิ่ม ทุกตัวไม่มี attribute `data-appearance` และ `getComputedStyle(el).getPropertyValue("--badge-color")` เป็นค่าว่าง
  - `AttributesAreNamedApart` (`play` ไม่ห่อ): ชื่อ attribute ที่ขึ้นต้นด้วย `data-` ของ `<Badge variant="brand" size="sm">` คือ `data-slot`, `data-variant`, `data-appearance` สามตัวพอดี และ `data-appearance` เป็น `soft`
  - `SmallIsSmaller` (`play` ไม่ห่อ): Badge ข้อความเดียวกันสองตัว ตัว `size="sm"` ต้องไม่กว้างหรือสูงกว่าตัว `default` และต้องเล็กกว่าอย่างน้อยหนึ่งด้าน
  - `VariantsFunctionCarriesTheDefaults` (`play` ไม่ห่อ): `badgeVariants({ variant: "brand" })` เท่ากับ `badgeVariants({ variant: "brand", appearance: "soft" })` และไม่เท่ากับผลของ `appearance: "solid"` ส่วน `badgeVariants({ variant: "secondary", appearance: "solid" })` เท่ากับ `badgeVariants({ variant: "secondary" })`
- [ ] **Step 4: เขียน test ใน `style.test.ts`** ชื่อ `our badge names exist in every style`: 8 ชื่อ (`cn-badge-color-brand|success|warning|destructive`, `cn-badge-appearance-soft|solid|outline`, `cn-badge-size-sm`) มีค่าไม่ว่างในทุก style รันให้ล้ม
- [ ] **Step 5:** ทำสูตรข้อ 4–7
- [ ] **Step 6: ตรวจผู้ใช้ (สูตรข้อ 8):** story ของ `badge-example`, `alert-example`, `field-example`, `spinner-example` ผ่านครบ 8 style โดยไฟล์ example ไม่ถูกแก้และข้อยกเว้น a11y ไม่เพิ่ม
- [ ] **Step 7: เพิ่มแถวใน README** สำหรับ Badge: `variant: brand, success, warning; appearance: soft, solid, outline; size: sm`
- [ ] **Step 8:** ทำสูตรข้อ 9–10 แล้ว commit `feat(ui): badge colours, appearance and size on the upstream badge`

### Task 8: AlertDialog

**Files:**

- Modify: `packages/ui/src/components/alert-dialog.tsx`
- Create: `packages/ui/src/components/alert-dialog.stories.tsx`
- Modify: `packages/ui/src/styles/athene/style-<style>.css` (8 ไฟล์)
- Modify: `packages/ui/scripts/style.test.ts`
- Modify: `packages/ui/UPSTREAM.md`, `.oxlintrc.json`, `README.md`

**Interfaces:**

- Consumes: Button ที่มี `loading` (Task 6), `useMergedRefs`
- Produces: รูปแบบ `spacing` ของ overlay (ชื่อเดียวบน content ต่อ overlay) ที่ Task 9 และแผนกลุ่ม overlay ใช้ซ้ำ

**สัญญา** (คง `size` ของต้นทาง, `data-size` และทุก export แล้วเพิ่ม):

| ส่วน                  | รายละเอียด                                                                                                                                                                                                                                                                                                                                                                                  |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `AlertDialogContent` | เพิ่ม `spacing?: "default" \| "sm"` (เริ่มต้น `default` = padding ของต้นทาง) ออกเป็น `data-spacing`                                                                                                                                                                                                                                                                                               |
| ชื่อใหม่ของ `spacing`   | ชื่อเดียว `cn-alert-dialog-content-spacing-sm` บน content เมื่อ `spacing="sm"` (`default` ไม่มี class เพิ่ม) ค่าของมันคือ `p-<m>` โดย `m` เป็นค่าถัดลงไปจาก padding ของต้นทางในชุด `2, 3, 4, 6, 8` และใน style ที่กฎ `cn-alert-dialog-footer` ของต้นทางมี `-mx-<n>`, `-mb-<n>` หรือ `p-<n>` (วันนี้มีเฉพาะ `nova`) ให้เพิ่ม class เดียวกันที่ใช้ค่า `m` นำหน้าด้วย `**:data-[slot=alert-dialog-footer]:` footer จึงไม่มี class เพิ่ม |
| `AlertDialog`        | ระหว่าง action ที่คืน promise ทำงาน Escape ปิดไม่ได้ part ที่ใช้นอก `<AlertDialog>` ทำงานเหมือนของต้นทาง (ไม่ throw เพิ่ม)                                                                                                                                                                                                                                                                                |
| `AlertDialogAction`  | `onClick` คืน promise ได้: แสดง `loading` จนจบ ปิดเมื่อ resolve ค้างไว้เมื่อ reject หรือ `event.preventDefault()` error ของผู้ใช้ไม่ถูกกลืน: โผล่เป็น unhandled rejection เหมือน `onClick` แบบ async บนปุ่มของต้นทาง ส่วน `onClick` ที่ไม่คืน promise ทำงานเหมือนต้นทาง (dialog ไม่ปิดเอง)                                                                                                                                |
| `AlertDialogCancel`  | **ข้อยกเว้น a11y** (มีผลโดยไม่ต้องใช้ prop ของเรา): ได้ focus แรกเมื่อ dialog เปิด ไม่ว่าลำดับใน DOM เป็นอย่างไร ยกเว้นเมื่อเปิดด้วย touch ซึ่งคงพฤติกรรมของต้นทาง (focus ที่ popup) และ `disabled` ระหว่าง action ทำงาน, `ref` ของผู้ใช้ยังทำงาน                                                                                                                                                                         |
| `AlertDialogMedia`   | เพิ่ม `variant?: "default" \| "destructive"` ชื่อใหม่ `cn-alert-dialog-media-variant-destructive` ไม่เพิ่ม `data-variant` (P10) และ **ข้อยกเว้น a11y:** `aria-hidden="true"`                                                                                                                                                                                                                         |

story ที่ย้าย: ทั้ง 7 ตัว โดยเปลี่ยน `width` ของเดิมเป็น `size` ของต้นทาง และ `size` ของเดิม (ระยะห่าง) เป็น `spacing` ตัดข้อตรวจว่า part นอก `<AlertDialog>` throw story ละหนึ่ง dialog ที่เปิดค้างไว้ (`defaultOpen`) เพราะ dialog ที่ซ้อนกันทำให้ axe ตรวจตัวที่ถูกบังไม่ได้: `Matrix`/`MatrixDark` คือ `spacing="sm"` กับ Media แบบ `destructive` และ `MatrixSmall`/`MatrixSmallDark` คือ `size="sm"` กับ `spacing="sm"`

- [ ] **Step 1–3:** ทำสูตรข้อ 1–3 และเพิ่ม story `FooterSpansTheContent` ที่ `play` ไม่ห่อ (รันทุก style): สำหรับสามกรณี (`spacing="default"`, `spacing="sm"` และ `size="sm"` คู่กับ `spacing="sm"`) ถ้า footer ของ style นั้นมีพื้นหลัง ขอบซ้าย ขวา และล่างของ footer ต้องตรงกับขอบในของ content (ต่างกันไม่เกิน 1px) และทุก style ระยะจากขอบ content ถึงหัวข้อใน `sm` ต้องน้อยกว่าใน `default`
- [ ] **Step 4: เขียน test ใน `style.test.ts`** ชื่อ `alert dialog spacing is one step under upstream's padding`: ทุก style ค่าของ `cn-alert-dialog-content-spacing-sm` มี `p-<m>` ที่ `m` เป็นค่าถัดลงไปในชุด `2, 3, 4, 6, 8` จาก `p-<n>` ในกฎ `cn-alert-dialog-content` ของต้นทาง และสำหรับทุก class `-mx-<n>`, `-mb-<n>`, `p-<n>` ในกฎ `cn-alert-dialog-footer` ของต้นทาง (ถ้ามี) ต้องมี `**:data-[slot=alert-dialog-footer]:` ตามด้วย class เดียวกันที่ใช้ค่า `m` ส่วน `cn-alert-dialog-media-variant-destructive` มีค่าไม่ว่าง รันให้ล้ม
- [ ] **Step 5:** ทำสูตรข้อ 4–7 จน test และ story ผ่าน
- [ ] **Step 6: ตรวจผู้ใช้ (สูตรข้อ 8):** story `AlertDialogLight`/`AlertDialogDark` ผ่านครบ 8 style โดย `alert-dialog-example.tsx` ไม่ถูกแก้
- [ ] **Step 7: เพิ่มแถวใน README** สำหรับ AlertDialog: `spacing: sm; AlertDialogMedia variant: destructive; async AlertDialogAction`
- [ ] **Step 8:** ทำสูตรข้อ 9–10 แล้ว commit `feat(ui): alert dialog spacing, async action and media variant`

### Task 9: Dialog

**Files:**

- Modify: `packages/ui/src/components/dialog.tsx`
- Create: `packages/ui/src/components/dialog.stories.tsx`
- Modify: `packages/ui/src/styles/athene/style-<style>.css` (8 ไฟล์)
- Modify: `packages/ui/scripts/style.test.ts`
- Modify: `packages/ui/UPSTREAM.md`, `.oxlintrc.json`, `README.md`

**Interfaces:**

- Consumes: รูปแบบ `spacing` จาก Task 8, `useMergedRefs`, `warnOnce`
- Produces: `DialogBody`, `width` และ `closeLabel` ที่แผนกลุ่ม overlay ใช้กับ Sheet, Drawer, Popover

**สัญญา** (คงทุกอย่างของต้นทาง รวมปุ่มปิดแบบ ghost แล้วเพิ่ม):

| ส่วน                       | รายละเอียด                                                                                                                                                                                                                                                                  |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `DialogContent` `width`   | `width?: "default" \| "lg" \| "xl"` (เริ่มต้น `default` = ความกว้างของต้นทางใน style นั้น ไม่มี class เพิ่ม) `lg` และ `xl` เป็น class โครงสร้างใน component เหมือนกันทุก style: `sm:max-w-2xl`, `sm:max-w-4xl` ออกเป็น `data-width`                                                         |
| `DialogContent` `spacing` | `spacing?: "default" \| "sm"` ชื่อเดียว `cn-dialog-content-spacing-sm` กติกาเดียวกับ Task 8 (footer คือ `data-slot=dialog-footer` และกฎ `cn-dialog-footer` ของต้นทาง) ออกเป็น `data-spacing`                                                                                        |
| `closeLabel`              | `DialogContent` และ `DialogFooter` รับ `closeLabel = "Close"` แทนข้อความ `Close` ที่ต้นทางเขียนตายตัว หน้าตาของปุ่มไม่เปลี่ยน                                                                                                                                                           |
| `DialogBody`              | part ใหม่ `data-slot="dialog-body"` ชื่อ `cn-dialog-body`: เนื้อหายาวเลื่อนภายใน body, dialog ไม่สูงเกินหน้าจอ, body ที่อยู่ขอบบนหรือล่างชิดขอบของ dialog, มองทะลุ `<form className="contents">` ที่ครอบ body กับ footer และ `ref` ของผู้ใช้ยังทำงาน dialog ที่ไม่ใช้ `DialogBody` ต้อง render เหมือนต้นทาง |
| ไม่มี title                 | `warnOnce` เมื่อ dialog เปิดโดยไม่มีชื่อ (ตาม story `MissingTitle`)                                                                                                                                                                                                               |
| ผู้ใช้ใน `src`               | `src/components/command.tsx` (CommandDialog) ต้อง typecheck และ render เหมือนเดิมโดยไม่แก้ไฟล์                                                                                                                                                                                   |

story ที่ย้าย: 15 ตัว ตัด `Themed` เปลี่ยน `size` ของเดิมเป็น `spacing` story `Widths` (`play` ไม่ห่อ เพราะ class ของเราต้องชนะ `sm:max-w-*` ของต้นทางในทุก style) ทดสอบ `default`, `lg`, `xl` โดย `lg` กับ `xl` ต้องกว้างกว่า `default` ตามลำดับ และข้อตรวจของเดิมที่ผูกกับปุ่มปิดแบบ outline เปลี่ยนเป็นตรวจชื่อจาก `closeLabel` พฤติกรรมที่ story ทดสอบต้องได้ครบ ส่วนหน้าตาของ legacy ที่ไม่มี story ทดสอบ (เช่น การย่อ dialog ชั้นนอกเมื่อเปิดซ้อน) ไม่ย้าย `Matrix` เปิดค้างไว้: `spacing="sm"`, `width="lg"` พร้อม header, body และ footer ที่มีปุ่มปิด

- [ ] **Step 1–3:** ทำสูตรข้อ 1–3 และเพิ่ม story `FooterSpansTheContent` แบบเดียวกับ Task 8 (`play` ไม่ห่อ สองกรณี: `spacing="default"` และ `spacing="sm"`)
- [ ] **Step 4: เขียน test ใน `style.test.ts`** ชื่อ `dialog spacing is one step under upstream's padding` กติกาเดียวกับ Task 8 กับชื่อ `cn-dialog-content`, `cn-dialog-footer`, `cn-dialog-content-spacing-sm` และ `**:data-[slot=dialog-footer]:` ส่วน `cn-dialog-body` มีค่าไม่ว่าง รันให้ล้ม
- [ ] **Step 5:** ทำสูตรข้อ 4–7 ถ้าต้องทับกฎของต้นทางเพื่อให้ `DialogBody` ทำงาน ให้ทับเท่าที่ story ต้องการ พร้อม comment เหตุผล และ dialog ที่ไม่ใช้ `DialogBody` ต้องยัง render เหมือนต้นทาง
- [ ] **Step 6: ตรวจผู้ใช้ (สูตรข้อ 8):** story `CommandLight`, `CommandDark`, `DialogLight`, `DialogDark` ผ่านครบ 8 style โดยไฟล์ example และ `command.tsx` ไม่ถูกแก้
- [ ] **Step 7: เพิ่มแถวใน README** สำหรับ Dialog: `width: lg, xl; spacing: sm; closeLabel; DialogBody`
- [ ] **Step 8:** ทำสูตรข้อ 9–10 แล้วรัน `pnpm --filter @athene-x/ui registry:test` คาดว่าทุกข้อ PASS (client ติดตั้ง `dialog` อยู่แล้ว) แล้ว commit `feat(ui): dialog width, spacing, body and close label`

### Task 10–12: รายการสิ่งที่เราเพิ่มของ component ที่เหลือ

ทั้งสาม task เขียนลงไฟล์เดียวกัน `docs/superpowers/specs/2026-12-12-m2-inventory.md` คนละหัวข้อกลุ่ม ไม่แก้โค้ด

| Task | กลุ่ม                        | component                                                                                                                                                                                                                                 |
| ---- | -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 10   | form (17)                  | button-group, calendar, checkbox, combobox, field, input, input-group, input-otp, label, native-select, radio-group, select, slider, switch, textarea, toggle, toggle-group                                                               |
| 11   | overlay, menu, layout (18) | drawer, hover-card, popover, sheet, sonner, toast, tooltip · command, context-menu, dropdown-menu, menubar, navigation-menu · aspect-ratio, breadcrumb, direction, resizable, scroll-area, sidebar                                        |
| 12   | แสดงข้อมูล, chat/AI (25)     | accordion, alert, avatar, card, carousel, chart, collapsible, empty, item, kbd, marker, pagination, progress, separator, skeleton, spinner, table, tabs · attachment, bubble, code-block, message, message-scroller, questionnaire, trace |

**Files:**

- Create (Task 10) / Modify (Task 11, 12): `docs/superpowers/specs/2026-12-12-m2-inventory.md`

**Interfaces:**

- Consumes: รูปแบบที่ Task 6–9 ใช้จริง (ชื่อกฎ, `spacing`, `closeLabel`, attribute ชื่อใหม่, การคง DOM ของต้นทาง)
- Produces: หัวข้อต่อ component รูปนี้ทุกตัว (แหล่ง: `src/components/<name>.tsx`, `legacy/components/<name>.tsx`, `<name>.stories.tsx` และกฎใน `upstream/styles/style-nova.css`)

```markdown
### <name>

- ขนาด: legacy <บรรทัด> / src <บรรทัด> · story <จำนวน> / play <จำนวน> · งาน S | M | L
- ชื่อซ้ำกับต้นทางแต่ความหมายต่าง: <prop หรือค่า> | ต้นทาง: <ความหมาย> | ของเดิม: <ความหมาย> | ชื่อใหม่ที่เสนอ หรือ "ใช้ของต้นทาง" (ไม่มีให้เขียน "ไม่มี")
- เพิ่ม: prop, ค่า, part และ export ที่ของเดิมมีแต่ต้นทางไม่มี
- หน้าตาเริ่มต้นที่ของเดิมต่างจากต้นทาง (ไม่ย้าย): <รายการ>
- ชื่อ cn-* ใหม่: <รายชื่อที่คาด> (<จำนวน>) · ชื่อของต้นทางที่อาจต้องทับ: <รายชื่อ>
- ไอคอนที่เราเพิ่ม: <ชื่อ Tabler ใน legacy> → มีชุดใน upstream หรือไม่
- พฤติกรรมและ a11y ที่ story ของเดิมทดสอบ: <รายการสั้น>
- lib และ hook ที่ใช้: <render, refs, warn, …>
- directive: ต้นทาง <มี | ไม่มี> `"use client"` · สิ่งที่เราเพิ่มต้องใช้ hook: <ใช่ | ไม่> · ต้องมี `<name>-client.tsx`: <ใช่ | ไม่> (P14)
- ผู้ใช้ใน src: component <รายชื่อ> · example <รายชื่อ>
- story ที่ไม่ย้าย: <ชื่อ> เพราะ <เหตุผล>
```

- [ ] **Step 1:** เขียนหัวข้อครบทุก component ของ task ตามรูปข้างบน (`sonner` ไม่มีใน legacy ให้เขียนว่าไม่แก้)
- [ ] **Step 2 (Task 12 เท่านั้น):** เขียนหัวข้อสรุปบนสุดของไฟล์: ตารางชื่อของเดิมที่เปลี่ยนหรือตัด (ร่างของวิธีย้ายใน M4), ร่างของตาราง "Additions to shadcn" ทั้งหมด, จำนวนชื่อ `cn-*` ใหม่รวมและคูณ 8, จำนวน story และ play ที่ต้องย้ายต่อกลุ่ม และลำดับกลุ่มที่เสนอพร้อมเหตุผล
- [ ] **Step 3: ตรวจความครบ** รัน (แทนรายชื่อด้วย component ของ task):

```sh
for n in <รายชื่อ>; do grep -q "^### $n$" docs/superpowers/specs/2026-12-12-m2-inventory.md || echo "missing $n"; done
```

คาดว่าไม่มีบรรทัด `missing` และทุกหัวข้อมีครบ 11 บรรทัดตามรูป

- [ ] **Step 4:** `pnpm check` ผ่าน (oxfmt จัดรูปไฟล์ markdown) แล้ว commit `docs: M2 inventory for <กลุ่ม>`

### Task 13: แก้ spec ให้ตรงกับของจริง

**Files:**

- Modify: `docs/superpowers/specs/2026-12-11-shadcn-standard-rebuild-design.md`

- [ ] **Step 1:** แก้ 4 จุด (D3 และหัวข้อ 6.4 แก้ไว้แล้วเมื่อ 2026-12-12):
  - **6.2:** ฐานของการ merge สามทางคือ tree ที่ `vendor-upstream --write-src=<dir>` สร้าง (import ที่เขียนใหม่และจัดรูปด้วย oxfmt แล้ว) ตามขั้นตอนใน `UPSTREAM.md` และไฟล์ที่ต่างจากต้นทางต้องอยู่ในรายการ Patches ซึ่งมี test ตรวจ
  - **6.5:** ทุก folder `base-<style>` และ `radix-<style>` มี `registry.json` ของตัวเอง เพื่อให้ `shadcn search` และ `shadcn list` ใช้ได้, ค่าเริ่มต้นของ token อยู่ใต้ `:where(:root)` และ `:where(.dark)` ใน `@layer base` เพื่อไม่ให้ CLI รวมเข้ากับกฎของโปรเจกต์ และ item `tokens` ติด `@base-ui/react` กับ `class-variance-authority` มาด้วย
  - **6.7 ข้อ 1:** ชื่อที่ยอมให้เหลือหลัง build คือชื่อที่ CLI แปลง กับ `cn-calendar-caption`, `cn-calendar-caption-label`, `cn-calendar-dropdown-root`, `cn-input-otp`, `cn-toast` (`LEFTOVER_NAMES`)
  - **6.7 ข้อ 3–4:** `play` รันเฉพาะ style อ้างอิงผ่าน `referencePlay` และ dark ของสิ่งที่เราเพิ่มตรวจด้วย story `Matrix` กับคู่ dark
- [ ] **Step 2:** `pnpm check` ผ่าน แล้ว commit `docs: bring the rebuild spec in line with M1 and the M2a plan`

### Task 14: ตรวจรวมและวัดเวลา

- [ ] **Step 1:** `pnpm check` ผ่าน และจดเวลาของ `pnpm --filter @athene-x/ui exec vitest run` กับจำนวน story test เทียบกับก่อนแผนนี้ (920 story test)
- [ ] **Step 2:** `REGISTRY_URL=https://athene-x.github.io/ui/r pnpm --filter @athene-x/ui registry:build` สำเร็จ
- [ ] **Step 3:** `pnpm --filter @athene-x/ui registry:test` ทุกข้อ PASS
- [ ] **Step 4:** `pnpm --filter @athene-x/ui upstream:compare` ทั้ง 8 style: `button`, `badge`, `alert-dialog`, `dialog` เป็น known ที่เหลือ equal ไม่มี differing
- [ ] **Step 5: รายงานให้เจ้าของงาน** ก่อนเขียนแผนกลุ่มแรก:
  - เวลาและจำนวน story test ต่อ component นำร่อง กับค่าประมาณเมื่อย้ายครบ 77 ไฟล์ story
  - จำนวนชื่อ `cn-*` ที่เพิ่มและจำนวนกฎทับจริงของ 4 ตัวนำร่อง เทียบกับยอดรวมที่รายการใน Task 12 ประมาณไว้
  - ตารางชื่อของเดิมที่เปลี่ยนหรือตัด และลำดับกลุ่มที่เสนอ
  - รายการ Patches และจำนวนข้อยกเว้น a11y ต่อ style หลัง Task 2

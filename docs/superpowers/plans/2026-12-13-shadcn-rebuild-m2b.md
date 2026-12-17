# Athene-X UI บนมาตรฐาน shadcn: M2b (guard ที่ค้าง, `separator` และกลุ่ม form) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** ปิด guard ที่ M2a ทิ้งไว้ แล้วย้ายสิ่งที่ engine ของเราเพิ่มใน `separator` กับ component กลุ่ม form 17 ตัว ลงบนไฟล์ของต้นทาง โดย component ที่ใช้ด้วย prop ของ shadcn อย่างเดียวยัง render เหมือนต้นทางครบ 8 style

**Architecture:** เหมือน M2a: เพิ่มของเราลงบนไฟล์ใน `src/components` ที่มาจากต้นทาง (D3: เพิ่มอย่างเดียว) หน้าตาของสิ่งที่เพิ่มเป็นชื่อ `cn-*` ใหม่พร้อมกฎใน `src/styles/athene/style-<style>.css` ครบ 8 style พฤติกรรมยืนยันด้วย story ที่ย้ายจาก `legacy/` (`play` รันเฉพาะ `nova` ผ่าน `referencePlay`) และ story `…MatchesUpstream` ที่รันทุก style ขนาดที่เราเพิ่มมีขั้นเดียวคือ `lg` ซึ่งคิดจากกฎของ style นั้นเอง ไม่ใช่ค่า px ของ legacy

**Tech Stack:** Node 26 (รัน `.ts` ตรง), pnpm 11 + turbo, React 19, Base UI, Tailwind CSS v4, `shadcn@4.24.1` (`shadcn/utils`), Storybook 10 + Vitest 5 browser mode (Playwright Chromium), oxlint, oxfmt

**Spec:** `docs/superpowers/specs/2026-12-11-shadcn-standard-rebuild-design.md` (หัวข้อ 4, 6.2–6.7) และรายการ `docs/superpowers/specs/2026-12-12-m2-inventory.md` (ส่วนสรุป, `## form` และ `### separator`) สัญญาของแต่ละ task อ้างรายการตามชื่อหัวข้อ ไม่คัดลอกซ้ำ ที่ใดที่แผนนี้ต่างจากรายการ แผนนี้ชนะ และเขียนไว้ใน "ที่โค้ดไม่ตรงกับรายการ"

**ขอบเขต:** `separator` กับ form 17 ตัว (`button-group`, `calendar`, `checkbox`, `combobox`, `field`, `input`, `input-group`, `input-otp`, `label`, `native-select`, `radio-group`, `select`, `slider`, `switch`, `textarea`, `toggle`, `toggle-group`) ไม่แตะกลุ่ม overlay และ data display และไม่แตะ `AlertDialogAction` (รอเจ้าของงานตามข้อ 3 ของรายการ)

**Workspace:** `.superpowers/sdd/2026-12-13-shadcn-rebuild-m2b/` (git ไม่ติดตาม) เก็บรายงานของแต่ละ task (`task-<n>-report.md`) และผลของ spike (`spike-findings.md`)

## การตัดสินใจของแผนนี้ (ค่าตั้งต้นชั่วคราว ให้เจ้าของงานตรวจ)

เจ้าของงานสั่งให้ทำต่อโดยยังไม่ได้ตอบ "การตัดสินใจของผู้ดูแล" ในรายการ ทุกข้อในตารางนี้จึงเป็น**ค่าตั้งต้นชั่วคราว**ที่เอามาจากคำแนะนำของรายการ (คอลัมน์ "ข้อ" คือเลขข้อของรายการ) ข้อที่แผนนี้ตัดสินเองเขียนว่า "แผนนี้" ทุกข้อบอกต้นทุนถ้าเจ้าของงานกลับคำตัดสินหลังทำไปแล้ว

| #   | ข้อ       | เรื่อง                                     | ค่าตั้งต้น                                                                                                                                                                                                                                                 | ต้นทุนถ้ากลับ                                                                                                   |
| --- | -------- | ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| B1  | 1 (ก)    | ชื่อ prop ของความสูงเมื่อ HTML มี `size` ตัวเลข | `controlSize` บน `Input`, `InputOTP`, `ComboboxInput` (`size` ตัวเลขของ HTML ยังใช้ได้) ตัวอื่นใช้ `size` เพราะ element นั้นไม่มี `size` ของ HTML หรือต้นทางเป็นเจ้าของ `size` อยู่แล้ว                                                                                   | เปลี่ยนชื่อ prop ใน 3 ไฟล์ story และ README ไม่กระทบกฎ CSS                                                        |
| B2  | 2 (ก)    | ค่าของขนาดเมื่อต้นทางแน่นกว่าเดิมหนึ่งขั้น          | ไม่ส่งหรือ `default` คือของต้นทางเสมอ (ไม่มีกฎของเรา) ขนาดที่ใหญ่กว่าชื่อ `lg` ตารางอยู่ใต้ตารางนี้                                                                                                                                                                      | เปลี่ยนชื่อค่าใน `cva` 12 จุด ชื่อกฎ และ story ไม่กระทบ DOM                                                          |
| B3  | แผนนี้     | จำนวนขั้นที่ใหญ่กว่าต้นทาง                      | **ขั้นเดียว (`lg`) ไม่มี `xl`** ต่างจากรายการที่นับสองขั้น (`default`, `lg` ของเดิม) เหตุผล: `lg` ของ control ที่อยู่แถวเดียวกับปุ่มต้องสูงเท่า `cn-button-size-lg` ของ style นั้น และ Button ไม่มีขนาดเหนือ `lg` ให้ `xl` เทียบ ขนาดใหญ่สุดของเดิม (`lg`) จึงถูกตัด                        | เพิ่ม `xl` ภายหลังเป็นการเพิ่มล้วน (ราว 7 ชื่อ = 56 กฎ และต้องเพิ่ม `xl` ให้ Button) ส่วนการถอด `xl` ภายหลังจะเป็น breaking |
| B4  | 3        | ค่าเริ่มต้นของเดิมที่เปลี่ยน DOM หรือพฤติกรรม       | แยกเป็นรายตัวใต้ตารางนี้: แก้ a11y (ระบุใน README และ spec 6.4) 2 ข้อ, opt-in prop, ที่เหลือตัด                                                                                                                                                                    | ข้อที่ตัด เพิ่มภายหลังเป็น opt-in ได้ ข้อ a11y ถ้ากลับต้องถอดโค้ดและแก้ README กับ spec                                     |
| B5  | 7 (ก)    | `data-orientation` ที่ต้นทางไม่ตั้ง            | ไม่ตั้ง `RadioGroup` `orientation="horizontal"` เป็น class จาก `cva` (รายการของ `radio-group` ที่ยังเขียนว่าตั้ง attribute ถูกแทนด้วยข้อนี้)                                                                                                                           | เพิ่ม attribute ชื่อใหม่ภายหลังได้                                                                                 |
| B6  | 4, 5     | สีเป็น `variant`, `appearance`, `spacing`  | ไม่มีในกลุ่มนี้ `ToggleGroup` `spacing` คงเป็นตัวเลขของต้นทาง ไม่เพิ่มค่าข้อความ                                                                                                                                                                                     | ไม่มี                                                                                                         |
| B7  | 8 (ก)    | story `…MatchesUpstream`                 | ทั้ง 18 ตัวมีคนละหนึ่ง story ตามสูตรข้อ 7                                                                                                                                                                                                                      | ลบ story                                                                                                    |
| B8  | 11 (ก)   | เรื่องที่รายการเขียน `ไม่แน่ใจ`                 | spike สั้น (Task 2) สำหรับ `field`, `separator`, ปุ่มของ `input-group` สัญญาของ task ที่ขึ้นกับผลเขียนไว้ทั้งสองทาง                                                                                                                                                   | ไม่มี                                                                                                         |
| B9  | แผนนี้     | client part กับ guard ของ attribute       | attribute ที่ selector ของต้นทางอ่าน ต้องตั้งใน `<name>.tsx` แล้วส่งให้ client part เป็น prop guard ไม่จับคู่ชื่อ `<X>Client` กับ `<X>` เหตุผล: diff กับต้นทางเล็ก guard ยังเทียบ part ต่อ part ได้ตรง ๆ และไม่ต้องเดาชื่อ                                                           | เปลี่ยน guard ให้จับคู่ชื่อ และย้าย attribute กลับ                                                                    |
| B10 | แผนนี้     | selector `group-…/<name>` และ `peer-…`   | guard อ่านทั้งสองแบบ: `group-data-[x]/<name>` นับ `x` เป็นชื่อที่ห้ามเพิ่มบน part ที่ถือ `group/<name>` (ตามชื่อและค่าเหมือน `has-data-[…]`) และ `peer-data-[x]` นับบน part ที่ถือ `peer` หรือ `peer/<name>`                                                                   | ไม่มี                                                                                                         |
| B11 | แผนนี้     | ข้อยกเว้น a11y ที่ไม่จำเป็นแล้ว                 | ตรวจแล้ว: ตอนนี้**ผ่านเงียบ ๆ** (story ของ example แค่ปิดกฎ ไม่มีอะไรตรวจว่ากฎยังล้มจริง) Task 1 เพิ่ม guard ที่ล้มเมื่อกฎที่ยกเว้นไม่พบปัญหาแล้ว                                                                                                                                | ไม่มี                                                                                                         |
| B12 | แผนนี้     | `data-slot` บน element ของต้นทางที่ไม่มี      | **ไม่เพิ่ม** (รายการเสนอสามจุด: Positioner ของ `select`, Control ของ `slider`, `InputGroupText`) เพราะเป็นการเปลี่ยน DOM โดยไม่มี prop ของเรา และกฎของต้นทางมี selector ที่ติดการมี `data-slot` (`*:data-slot:…`, `[&>[data-slot]]` ใน `button-group`)                | เพิ่มภายหลังได้ถ้ารับความเสี่ยงนั้น                                                                                   |
| B13 | 11, แผนนี้ | `Field` กับ Base UI `Field.Root`          | opt-in: `Field` ที่ไม่ได้รับ prop ของ Base UI ได้ `<div role="group">` ของต้นทางทุกประการ เมื่อได้รับ prop ของ `Field.Root` ตัวใดตัวหนึ่ง จึง render ผ่าน `Field.Root` ที่ `render` เป็น div เดิม ถ้า spike พบว่าทำไม่ได้ ใช้ part ใหม่ `FieldRoot` (ทางสำรองเขียนในสัญญาของ Task 4) | ทำให้เชื่อมเสมอ (ไม่ต้องส่ง prop) ต้องพิสูจน์ว่า DOM ไม่เปลี่ยน และแก้ story `…MatchesUpstream`                            |

### ตารางขนาด (B1–B3)

`default` คือของต้นทางและไม่มีกฎของเรา ทุกแถวเพิ่มกฎเฉพาะชื่อในคอลัมน์สุดท้าย **ห้ามใช้ชื่อ `cn-*` ของขนาดจากรายการ** (`cn-input-control-size-default`, `cn-calendar-size-sm`, `cn-input-otp-size-sm`, `cn-textarea-size-sm`, `cn-slider-size-sm`, `cn-combobox-chips-size-default`, `cn-input-group-size-default`) เพราะรายการตั้งตามแบบ (ข) ของข้อ 2 คอลัมน์ "ของเดิม → ใหม่" เป็นวิธีย้าย ค่า px ในวงเล็บเป็นของเดิม ซึ่งตรงกับ nova, lyra และ rhea: ใน vega, maia และ luma ค่า `default` ของต้นทางสูงเท่า `default` ของเดิมอยู่แล้ว (36px) และ `lg` ของเราคือ 40px

| Component        | prop          | ค่า (ของต้นทางตัวหนา)                                              | ของเดิม → ใหม่                                                                                                                                                         | `lg` คิดจาก (ต่อ style)                                                                                                                                       | ชื่อ `cn-*` ที่เพิ่ม                                                            |
| ---------------- | ------------- | --------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `Input`          | `controlSize` | **`default`**, `lg`                                             | `sm` (32) → ไม่ส่ง; `default` (36) → `lg`; `lg` (40) → `lg` (ตัด)                                                                                                       | สูงเท่า `cn-button-size-lg`; `px` ของ `cn-input` + 0.5 (style ที่ `px-0` คง `px-0`)                                                                             | `cn-input-control-size-lg`                                                |
| `InputOTP`       | `controlSize` | **`default`**, `lg`                                             | `sm` (32) → ไม่ส่ง; `default` (36) → `lg`                                                                                                                              | ช่องเป็นสี่เหลี่ยมจัตุรัสเท่าความสูงของ `cn-button-size-lg` ตั้งที่ container แล้วส่งถึงช่องด้วย `**:data-[slot=input-otp-slot]:`                                               | `cn-input-otp-control-size-lg`                                            |
| `InputGroup`     | `size`        | **`default`**, `lg`                                             | เหมือน `Input`                                                                                                                                                        | สูงเท่า `cn-button-size-lg`                                                                                                                                   | `cn-input-group-size-lg`                                                  |
| `ComboboxInput`  | `controlSize` | **`default`**, `lg`                                             | เหมือน `Input` (ของเดิมชื่อ `size`)                                                                                                                                      | ส่งต่อเป็น `size` ของ `InputGroup`                                                                                                                             | ไม่มี                                                                       |
| `ComboboxChips`  | `size`        | **`default`**, `lg`                                             | เหมือน `Input`                                                                                                                                                        | `min-h` เท่าความสูงของ `cn-button-size-lg`                                                                                                                    | `cn-combobox-chips-size-lg`                                               |
| `SelectTrigger`  | `size`        | **`sm`**, **`default`**, `lg`                                   | `sm` (32) → ไม่ส่ง (`sm` ยัง compile แต่เป็นของต้นทางซึ่งเล็กกว่า: 28); `default` (36) → `lg`; `lg` (40) → `lg` (ตัด)                                                           | สูงเท่า `cn-button-size-lg` เขียนใต้ `data-[size=lg]:` (ต้นทางตั้ง `data-size` เอง)                                                                                | `cn-select-trigger-size-lg`                                               |
| `NativeSelect`   | `size`        | **`sm`**, **`default`**, `lg`, ตัวเลข                            | เหมือน `SelectTrigger`; ตัวเลข → ตัวเลข                                                                                                                                 | สูงเท่า `cn-button-size-lg` เขียนใต้ `data-[size=lg]:` ตัวเลขคือจำนวนแถว (ส่งเป็น `size` ของ `<select>` หน้าตา `default`)                                            | `cn-native-select-size-lg`                                                |
| `Textarea`       | `size`        | **`default`**, `lg`                                             | `sm` → ไม่ส่ง; `default` (สูงขั้นต่ำ 80) → `lg`                                                                                                                            | `min-h-20`; `px` ของ `cn-textarea` + 0.5 (style ที่ `px-0` คง `px-0`)                                                                                         | `cn-textarea-size-lg`                                                     |
| `Checkbox`       | `size`        | **`default`**, `lg`                                             | `sm` (16) → ไม่ส่ง; `default` (20) → `lg`; `lg` (24) → `lg` (ตัด)                                                                                                       | กล่อง = ขนาดของ `cn-checkbox` + 1; ไอคอน = ของ `cn-checkbox-indicator` + 0.5                                                                                 | `cn-checkbox-size-lg`                                                     |
| `RadioGroupItem` | `size`        | **`default`**, `lg`                                             | เหมือน `Checkbox`                                                                                                                                                     | วง = ขนาดของ `cn-radio-group-item` + 1; จุด = ของ `cn-radio-group-indicator-icon` + 0.5                                                                      | `cn-radio-group-item-size-lg`                                             |
| `Switch`         | `size`        | **`sm`**, **`default`**, `lg`                                   | ชื่อเดิมตรงตัวทั้งสามค่า ไม่มีค่าที่ตัด (thumb 12, 16, 20 เท่าของเดิม รางของต้นทางเตี้ยและแคบกว่า)                                                                                      | ส่วนต่างเดียวกับที่ style นั้นใช้จาก `sm` ไป `default` ทั้งราง thumb และระยะเลื่อน เขียนใต้ `data-[size=lg]`                                                               | `cn-switch-size-lg`, `cn-switch-thumb-size-lg`                            |
| `Slider`         | `size`        | **`default`**, `lg`                                             | thumb `sm` (16) → ไม่ส่ง (ต้นทาง 12); `default` (20) → `lg`; `lg` (24) → `lg` (ตัด)                                                                                      | ทุกมิติของ thumb ที่ `cn-slider-thumb` ตั้ง (`size-*` หรือ `h-*` กับ `w-*` ของ luma) + 2; ราง = ของ `cn-slider-track` + 0.5 ตั้งที่ชื่อเดียวบน Control แล้วส่งถึง thumb และราง | `cn-slider-size-lg`                                                       |
| `Calendar`       | `size`        | **`default`**, `lg`                                             | `sm` (32) → ไม่ส่ง (ต้นทาง 28); `default` (36) → `lg`                                                                                                                   | `--cell-size` ของ `cn-calendar` + 2                                                                                                                         | `cn-calendar-size-lg`                                                     |
| `Toggle`         | `size`        | **`default`**, **`sm`**, **`lg`**, `icon`, `icon-sm`, `icon-lg` | ชื่อค่าเป็นของต้นทาง จึงเลื่อนหนึ่งขั้น: `sm` (32) → `default`; `default` (36) → `lg`; `lg` (40) → `lg` (ตัด); `icon-sm` → `icon`; `icon` → `icon-lg`; `icon-lg` → `icon-lg` (ตัด) | สี่เหลี่ยมจัตุรัสเท่าความสูงของ `cn-toggle-size-default`, `-sm`, `-lg` ตามลำดับ ไม่มี padding แนวนอน                                                                    | `cn-toggle-size-icon`, `cn-toggle-size-icon-sm`, `cn-toggle-size-icon-lg` |

แถวที่เขียนว่า "สูงเท่า `cn-button-size-lg`" ตรวจแล้วครบ 8 style: ความสูง `default` ของ `cn-input`, `cn-input-otp-slot`, `cn-input-group`, `cn-combobox-chips`, `cn-select-trigger` และ `cn-native-select` เท่า `cn-button-size-default` ของ style เดียวกันทุก style ขนาดที่ตัดคือขั้นที่สอง (B3)

"+ 1" คือหนึ่งหน่วย spacing ของ Tailwind (`size-4` เป็น `size-5`, `size-4.5` ของ sera เป็น `size-5.5`) ใน nova ผลคือ input 36px, checkbox กับ radio 20px, thumb ของ slider 20px, ช่องของ calendar 36px ซึ่งเท่า `default` ของเดิม ขนาดที่เราเพิ่ม**ไม่ตั้ง attribute** (`data-size` ห้ามเพิ่มบน component ที่ต้นทางไม่ได้ใส่) ยกเว้นสามตัวที่ต้นทางตั้ง `data-size` เองอยู่แล้ว ซึ่งได้ค่าใหม่ `lg` บน attribute เดิม

ชื่อ `cn-*` ที่ไม่ใช่ขนาด: `cn-combobox-status`, `cn-select-empty`, `cn-field-item`, `cn-field-text` รวมทั้งแผน 20 ชื่อ (160 กฎ) เทียบกับ 27 ของรายการ: หักขั้นที่สองของ `input`, `input-group`, chips ของ `combobox`, `checkbox`, `radio-group`, `slider` (6) และ `cn-label-disabled` (1: `opacity-50` ตอน disabled เหมือนกันทั้ง 8 style จึงอยู่ใน component) spike อาจเพิ่มได้ถึง 4 ชื่อสำหรับปุ่มของ `input-group`

### ข้อ 3 ของรายการ ในกลุ่มนี้ (B4)

จัดทุกตัวในรายการ "ที่ที่ข้อ 3 ใช้" ที่เป็นของกลุ่มนี้ **แก้ a11y** คือทำงานโดยไม่ต้องส่ง prop ของเรา และต้องระบุใน README กับ spec 6.4

- `checkbox` ไอคอน minus เมื่อ `indeterminate`: **แก้ a11y** ต้นทางแสดงไอคอน check ขณะที่ `aria-checked="mixed"` สิ่งที่เห็นจึงขัดกับสถานะที่ประกาศ
- `slider` จำนวน thumb เมื่อ `value` หรือ `defaultValue` เป็นตัวเลข: **แก้ a11y โดยต้องพิสูจน์ก่อน** (Task 9 Step 2) ต้นทางสร้างสอง thumb จาก `[min, max]` ทั้งที่มีค่าเดียว example ของต้นทางเอง (`slider-example.tsx` บรรทัด 25) ส่งตัวเลข ถ้าพิสูจน์ไม่ได้ให้ตัด
- `calendar` ตัดเลขลำดับในชื่อปุ่มวัน: **ตัด** ไม่ใช่ปัญหา a11y ที่ตรวจได้ ผู้ใช้ส่ง `labels.labelDayButton` ของ DayPicker เองได้
- `calendar` `previousMonthLabel`, `nextMonthLabel`: **opt-in** ไม่มีค่าเริ่มต้น
- `combobox` ชื่อของ trigger และข้อความอื่น: **opt-in** `openLabel`, `clearLabel`, `listLabel`, `emptyLabel`, `removeLabel`, `loadingLabel` ไม่มีค่าเริ่มต้น (ของเดิมมี) จึงไม่ตั้ง `aria-label` จนกว่าจะส่ง
- `input-otp` `codeLabel`: **opt-in** ไม่มีค่าเริ่มต้น
- `select` `emptyLabel`, `listLabel`: **opt-in** ไม่มีค่าเริ่มต้น
- `slider` ชื่อของ thumb: **opt-in** `valueLabel`, `minimumLabel`, `maximumLabel` ไม่มีค่าเริ่มต้น `aria-label` ที่ root อยู่ที่ root ตามต้นทาง
- `ButtonGroupSeparator` `decorative` ค่าเริ่มต้น `true`: **ตัด** ค่าเริ่มต้นคง `false` ผู้ใช้ส่ง `decorative` เอง (**opt-in** ผ่าน prop ใหม่ของ `Separator`)
- `input-otp` wrapper `<div dir="ltr">`: **ตัด** เปลี่ยนโครง DOM ผู้ใช้ห่อเองได้
- `input-otp` รับเฉพาะตัวเลขเป็นค่าเริ่มต้น และ `maxLength` 6 พร้อมสร้างช่องเอง: **ตัด** ผู้ใช้ส่ง `pattern`, `inputMode`, `maxLength` และ children ตามต้นทาง
- `native-select` ซ่อนลูกศรเมื่อ `multiple`: **ตัด** สำหรับ `multiple` เปล่า โหมด listbox ทำงานเมื่อ `size` เป็นตัวเลขมากกว่า 1 เท่านั้น (ค่าที่เราเพิ่ม จึงเป็น **opt-in**)
- `button-group` ข้ามลูกที่ซ่อนตอนต่อขอบ: **ตัด** เป็นหน้าตา
- `select` `data-anchor-hidden:invisible`: **ตัด** เป็นพฤติกรรมที่เปลี่ยนโดยไม่มี prop และไม่ใช่ a11y
- `toggle-group` `flex-wrap` เมื่อแคบ: **ตัด** ผู้ใช้ส่ง `className="flex-wrap"`
- `textarea` `rows` ค่าเริ่มต้น 3 และเพดาน `max-h-64`: **ตัด** `autoGrow={false}` เป็น **opt-in**
- `combobox` `render` ค่าเริ่มต้นของ trigger เป็น Button outline และการแสดงปุ่มล้างคู่กับ trigger: **ตัด** ใช้ลำดับและเงื่อนไขของต้นทาง

### ที่โค้ดไม่ตรงกับรายการ (โค้ดชนะ)

- `ButtonGroupSeparator` ของต้นทางรับ `React.ComponentProps<typeof Separator>` และกระจาย prop ต่อ `decorative` ที่เพิ่มใน `Separator` จึงถึงมันเองโดยไม่ต้องแก้ `button-group.tsx` เพื่อข้อนี้
- `toggle-group.tsx` อาจไม่ต้องแก้เลย (รายการนับเป็นงาน S ที่มีการแก้): ขนาดไอคอนมาทาง `toggleVariants` ของ `toggle` และ `data-spacing` ที่เห็นในไฟล์เป็นของต้นทางเอง ไม่ใช่ attribute ที่เราเพิ่ม
- example ของต้นทางเอง (`slider-example.tsx`) ส่ง `defaultValue={50}` เป็นตัวเลข การแก้จำนวน thumb จึงเปลี่ยน DOM ของ example นั้น ซึ่งรายการไม่ได้บอก
- `cn-label` ตอน disabled เป็น `opacity-50` ครบ 8 style รายการจึงนับ `cn-label-disabled` เกินหนึ่งชื่อ
- ความสูงของ `cn-input` และช่องของ `cn-input-otp-slot` เท่า `cn-button-size-default` ครบ 8 style (nova 32, vega 36, mira 28, sera 40) "density shift หนึ่งขั้น" ที่รายการพูดถึงจึงจริงเฉพาะ nova, lyra, rhea ขนาด `lg` ต้องคิดจาก style ไม่ใช่ 36px ตายตัว
- ข้อยกเว้น a11y ที่ไม่จำเป็นแล้วไม่มีอะไรตรวจ (B11) รายการไม่ได้ระบุ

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

เพิ่มในแผนนี้:

- **ขนาด (B2, B3):** `default` คือของต้นทางและไม่มีกฎของเรา เพิ่มได้เฉพาะ `lg` ตามตารางขนาด ค่าในกฎคิดจากกฎของ style นั้น ห้ามใช้ค่า px ของ legacy ตรง ๆ
- **แผนนี้ไม่เพิ่มชื่อ attribute ใหม่:** ขนาดและ `orientation` ที่เราเพิ่มเป็น class จาก `cva` เท่านั้น ค่าใหม่บน attribute ที่ต้นทางตั้งเอง (`data-size="lg"` ของ `Switch`, `SelectTrigger`, `NativeSelect`) ทำได้ ข้อยกเว้นคือ `data-invalid` กับ `data-disabled` ของ `Field` (Task 4) และ `data-orientation` ของ `Separator` ถ้า Task 2 เลือกทาง (ข) (Task 3) ซึ่งต้องมีแถวใน `ALLOWED_REACTIVE_ATTRIBUTES` พร้อมเหตุผล
- **ไม่เพิ่ม `data-slot` บน element ของต้นทางที่ไม่มี (B12)** `data-slot` มีได้เฉพาะบน part ที่เราเพิ่ม
- **attribute ที่ selector ของต้นทางอ่าน ตั้งใน `<name>.tsx` (B9)** client part รับค่าเป็น prop แผนนี้คาดว่าไม่มี client part ใหม่: ไฟล์ที่ต้นทางไม่มี `"use client"` ในกลุ่มนี้คือ `button-group`, `input`, `native-select`, `slider`, `textarea` และสิ่งที่เพิ่มในห้าไฟล์นี้ไม่ใช้ hook (`render` ใช้ `renderElement` จาก `lib/render`) ถ้า task ใดพบว่าต้องใช้ hook ให้ทำตาม P14 และจดในรายงาน
- **ลำดับของ class:** ชื่อและ class ของเราอยู่หลังของต้นทางและก่อน `className` ของผู้ใช้ใน `cn()` ตัวแปลงของ style แทนชื่อ `cn-*` ด้วย class ของ style ทั้งใน dev และ build แล้ว tailwind-merge ตัดตัวที่ชนกัน (แบบ `width` ของ Dialog และ `size` ของ Badge) ซึ่งตัดได้เฉพาะ utility กลุ่มเดียวกันใต้ variant เดียวกัน ถ้าค่าของต้นทางอยู่ใต้ variant (`data-[size=default]:h-8`, `has-[…]:h-auto`) กฎของเราต้องใช้ variant ที่เจาะจงเท่ากัน ทุกขนาดที่เพิ่มต้องมี assertion ของค่าที่ browser คำนวณได้ ใน story ที่รันทุก style (สูตรข้อ 7)
- **คำเตือนตอน dev ต้องไม่ดังกับ markup ของ example ต้นทาง** ถ้าดัง ให้ตัดคำเตือนนั้นและจดในรายงาน
- **การแก้ a11y ทุกข้อ** ต้องแก้สามที่ใน task เดียวกัน: แถวใน README ที่ขึ้นต้นว่า **a11y fix**, รายการใน spec 6.4 (ตอนนี้เขียนว่ามีสี่ข้อ) และไล่ข้อยกเว้นของ example ที่ได้รับผลใน `src/examples/a11y-exceptions.ts` (ลบข้อที่ไม่จำเป็นแล้ว ซึ่ง guard ของ Task 1 จะชี้)
- **story ที่ใช้ component ที่ยังไม่ย้าย** ใช้เฉพาะ prop ของต้นทางของตัวนั้น ส่วนที่ต้องใช้ prop ของเราย้ายไปอยู่ใน task ของ component นั้น
- **ไฟล์ที่ไม่ต้องแก้** (คาดว่า `toggle-group.tsx`) ไม่มีบรรทัด Patches ไม่มีแถว README และไม่เพิ่มใน override ของ `.oxlintrc.json` มิฉะนั้น test ของ Patches ล้ม ไฟล์ story ของมันยังต้องมี
- รายงานของ task เขียนที่ `.superpowers/sdd/2026-12-13-shadcn-rebuild-m2b/task-<n>-report.md` task ที่รวมหลาย component review ครั้งเดียวทั้ง task แต่ commit แยกต่อ component

## Review Focus

1. **form control ที่อยู่ใน `Field` และ `InputGroup` ของ example ต้นทาง** ต้อง render เหมือนต้นทาง (example 23 ตัวใช้ `Field`, 8 ตัวใช้ `InputGroup`) → สูตรข้อ 8 ของทุก task รัน story ของ example ที่ระบุใน "ผู้ใช้ใน src" ครบ 8 style โดยไม่มีข้อยกเว้นเพิ่ม และ Task 4 กับ Task 7 มี `…MatchesUpstream` ที่วาง control จริงไว้ใน `Field` และ `InputGroup`
2. **คนที่ copy ตัวอย่างของ shadcn ที่ใช้ `size` เป็น attribute ของ HTML** (`<Input size={20} />`, `<InputOTP size={6} …/>`) ต้อง typecheck ผ่านและได้ attribute `size` บน `<input>` → Task 3 (Input) และ Task 10 (InputOTP) มี story ที่ assert attribute และไฟล์ story ต้องผ่าน `tsc` โดยไม่มี `@ts-expect-error`
3. **server component ที่ import ไฟล์ที่ต้นทางไม่มี `"use client"`** (`input`, `textarea`, `native-select`, `slider`, `button-group`) ต้องยังเรียกได้ → Task 1 ทำให้ guard เห็น hook ที่มี type argument ซ้อน และ Task 13 ขยายข้อตรวจ directive ของ `registry:test` (ตอนนี้ตรวจเฉพาะ `button`) ให้ตรวจไฟล์ที่ติดตั้งจริงของห้าตัวนี้
4. **ผู้ใช้ที่ตั้ง `dir="rtl"`** ต้องได้ขนาดและตำแหน่งที่เราเพิ่มถูกด้าน (CLI แปลง class เชิงกายภาพเป็น logical ตอนติดตั้ง แต่ story รันก่อนแปลง) → Task 6 มี story `dir="rtl"` ของ `Switch` `lg` (thumb ชิดขอบถูกด้าน) และของ `RadioGroup` แนวนอน ส่วน Task 5 ย้าย `RightToLeft` ของ `toggle-group`
5. **`className` ของผู้ใช้ที่ชนกับกฎขนาดของเรา** (`<Input controlSize="lg" className="h-12" />`) ต้องชนะ → สูตรข้อ 7 ให้ story ขนาดของทุก component ที่มี `lg` assert ว่า `className` ของผู้ใช้ชนะ รันทุก style

---

## สูตรต่อ component (Task 3–12 ทำตามนี้)

สูตรของ M2a ที่ขยายแล้ว เลขข้อคงเดิม คำสั่งทั้งหมดรันจาก root ของ repo แทน `<name>` ด้วยชื่อไฟล์ของ component task ที่รวมหลาย component ทำข้อ 1–9 และ 11 ต่อ component แล้วทำข้อ 10 ครั้งเดียวท้าย task

1. **อ่านสามแหล่ง แล้วจัด story ทุกเรื่อง:** `packages/ui/src/components/<name>.tsx` (จุดเริ่ม), `packages/ui/legacy/components/<name>.tsx` กับ `<name>.stories.tsx` (พฤติกรรมที่ต้องได้) และกฎ `cn-<name>*` ใน `packages/ui/upstream/styles/style-nova.css` อ่านไฟล์ story ของ legacy **ทั้งไฟล์** แล้วเขียนตารางในรายงานของ task: ทุก story หนึ่งแถว จัดเป็น "ย้ายตามเดิม", "ย้ายโดยเขียน assertion ใหม่" (บอกว่า assertion ไหน เพราะอะไร) หรือ "ไม่ย้าย" (เหตุผล) คำตัดสินในรายการ (บรรทัด "story ที่ไม่ย้าย") และในสัญญาของ task เป็นจุดเริ่มเท่านั้น ถ้าไฟล์จริงไม่ตรง ไฟล์จริงชนะและจดไว้
2. **ย้าย story ก่อน:** คัดลอก story จาก legacy ไป `packages/ui/src/components/<name>.stories.tsx` ห่อ `play` ทุกตัวด้วย `referencePlay` (ยกเว้นที่ task ระบุว่ารันทุก style) ตัด story ตามตารางของข้อ 1 เปลี่ยน prop และ attribute ของเดิมเป็นชื่อตามสัญญาของ task และแก้ markup ของ story ไม่ให้พึ่ง token ที่ถอดแล้ว
3. **รันให้ล้ม:** `pnpm --filter @athene-x/ui exec vitest run --project storybook:nova src/components/<name>.stories.tsx` คาดว่า FAIL เพราะ prop และ part ยังไม่มี
4. **แก้ engine** ใน `src/components/<name>.tsx` ตามสัญญาของ task ชื่อและ class ของเราอยู่หลังของต้นทางและก่อน `className` ของผู้ใช้ attribute ที่ selector ของต้นทางอ่านตั้งในไฟล์นี้ ไม่ตั้งใน client part (B9)
5. **เขียนกฎ** ของชื่อ `cn-*` ใหม่ลงทั้ง 8 ไฟล์ `packages/ui/src/styles/athene/style-<style>.css` (รูปเดียวกับต้นทาง `.style-<style> { .cn-x { @apply …; } }`) ชื่อ `cn-*` ที่ใส่ตามเงื่อนไขต้องอยู่ใน `cva` เพราะตัวแปลงของ build ไม่แปลง `cond && "cn-x"` ค่าของขนาดคิดตามคอลัมน์ "`lg` คิดจาก" ของตารางขนาด ต่อ style และเพิ่มแถวของชื่อนั้นในตาราง `SIZE_RULES` ของ `scripts/style.test.ts` (Task 1 Step 9) เพื่อให้ test ตรวจว่าค่าตรงกับกฎของ style
6. **เพิ่ม `Matrix` กับคู่ dark** (`export const MatrixDark = inDark(Matrix)`) ที่ render ทุก variant, size และ part ที่เราเพิ่ม ไม่มี `play`
7. **ปรับค่า pixel ใน `play`** ให้เป็นค่าของ `nova` (ค่าของ legacy เป็นของหน้าตาเดิม)
   - **story `…MatchesUpstream` หนึ่งตัวต่อ component (ส่วนหนึ่งของข้อ 7):** เทียบ component ที่ใช้ด้วย prop ของต้นทางอย่างเดียวกับสำเนาของต้นทาง ผ่านตัวช่วย `snapshot` และ `expectSameSnapshot` ที่ใช้ร่วมกัน `play` ไม่ห่อ `referencePlay` จึงรันทุก style สำเนาของต้นทางอยู่ในไฟล์ story ระหว่าง `// upstream-replica: <file> <Name> …` กับ `// end upstream-replica` และลงชื่อไว้ในรายการของ `scripts/replicas.test.ts` ซึ่งตรวจว่าสำเนาตรงกับไฟล์ของต้นทาง ตัวช่วยของ story ที่ใช้ร่วมกันอยู่ใน `packages/ui/src/internal/story.ts`: `referencePlay`, `inDark`, `wait`, `resetWarnings`, `silenceWarnings`, `spyOnConsole`, `expectClosed`, `snapshot`, `expectSameSnapshot`, `parkPointer`, `releasePointer` ห้ามเขียนตัวช่วยเหล่านี้ซ้ำในไฟล์ story
   - **story `…SizeInEveryStyle` หนึ่งตัวต่อ component ที่มี `lg` (เพิ่มในแผนนี้):** `play` ไม่ห่อ `referencePlay` assert ค่าที่ browser คำนวณได้สามข้อ: (ก) `lg` ต่างจาก `default` ตามที่ตารางขนาดบอก ตัวที่ "สูงเท่า `cn-button-size-lg`" เทียบกับ `<Button size="lg">` ที่ render ข้างกัน ตัวอื่นต้องใหญ่กว่า `default` (ข) ไม่ส่ง prop ได้ขนาดเท่าสำเนาของต้นทาง (ค) `className` ของผู้ใช้ที่ชนกัน (เช่น `h-12`) บน element ที่ถือชื่อ `cn-*` ของเรา ชนะกฎของเรา ยกเว้น `InputOTP` กับ `Slider` ซึ่งชื่ออยู่บน container และส่งถึงลูกด้วย selector: class ของลูกแพ้ขนาดจาก container และ README ต้องบอกไว้
8. **ตรวจผู้ใช้ใน `src`:** typecheck ของ component และ example อื่นต้องผ่านโดยไม่แก้ไฟล์เหล่านั้น และ story ของ example ที่ใช้ component นี้ (บรรทัด "ผู้ใช้ใน src" ของรายการ) ต้องผ่านครบ 8 style โดยไม่มีข้อยกเว้นเพิ่ม: `pnpm --filter @athene-x/ui exec vitest run src/examples/upstream.stories.tsx` (ระหว่างทำ กรองด้วย `-t "<Name>(Light|Dark)"` ได้) ถ้า guard ของ Task 1 Step 8 รายงานว่าข้อยกเว้นข้อใดไม่จำเป็นแล้ว ให้ลบข้อนั้นจาก `src/examples/a11y-exceptions.ts` ใน commit เดียวกัน
9. **บันทึก:** เพิ่มบรรทัดใน Patches ของ `packages/ui/UPSTREAM.md`, เพิ่ม path ใน override ของ `.oxlintrc.json` ที่เปิดกฎ a11y 7 ข้อกลับมา (แก้หรือปิดเฉพาะบรรทัดของต้นทางที่ไม่ผ่านพร้อมเหตุผล `upstream`) และเพิ่มแถวในตาราง "Additions to shadcn" ของ `README.md` ถ้ามี `<name>-client.tsx` (P14) ให้เพิ่ม path ของมันใน override เดียวกัน และเพิ่ม item ของมันใน `registry.json` แถว README ของ component คือทุกแถวของตารางสัญญาของ task (part, prop และค่าที่เพิ่ม เรียงตามตาราง) และบรรทัด Patches คือ ``- `src/components/<name>.tsx`: adds <prop และ part จากตารางสัญญา>`` ต่อด้วยเหตุผลถ้ามีสิ่งที่ไม่ใช่การเพิ่มล้วน (การแก้ a11y, บรรทัดของต้นทางที่ต้องแก้เพื่อ lint) ทั้งสองเขียนเป็นภาษาอังกฤษตามไฟล์ ไฟล์ที่ไม่ได้แก้ไม่มีทั้งสามอย่าง การแก้ a11y ต้องแก้ README, spec 6.4 และข้อยกเว้นของ example ตาม Global Constraints
10. **รันให้ผ่าน:** คำสั่งในข้อ 3 แล้ว `pnpm --filter @athene-x/ui exec vitest run src/components/<name>.stories.tsx` (8 style) แล้วคำสั่งของข้อ 8 ทั้งไฟล์ แล้ว `pnpm check`
11. **commit** ตามข้อความที่ task ระบุ (หนึ่ง commit ต่อ component)

## ลำดับ task

| Task | เนื้อหา                                            | ขนาด  | ต้องเสร็จก่อน | รุ่นที่แนะนำ |
| ---- | ------------------------------------------------ | ----- | ---------- | -------- |
| 1    | guard ที่ค้างจาก M2a                                | M     |            | opus     |
| 2    | spike: `field`, `separator`, ปุ่มของ `input-group` | S     | 1          | opus     |
| 3    | `separator`, `label`, `input`, `textarea`        | S × 4 | 2          | sonnet   |
| 4    | `field`                                          | L     | 3          | opus     |
| 5    | `toggle`, `toggle-group`, `button-group`         | S × 3 | 3          | sonnet   |
| 6    | `checkbox`, `radio-group`, `switch`              | S × 3 | 4          | sonnet   |
| 7    | `input-group`                                    | M     | 3          | sonnet   |
| 8    | `native-select`, `select`                        | M × 2 | 4          | sonnet   |
| 9    | `slider`                                         | M     | 4          | sonnet   |
| 10   | `input-otp`                                      | M     | 4          | sonnet   |
| 11   | `calendar`                                       | M     | 1          | sonnet   |
| 12   | `combobox`                                       | L     | 7          | opus     |
| 13   | ตรวจรวม ตัวเลข และแก้ส่วนสรุปของรายการ               | S     | ทุก task    | sonnet   |

`field` อยู่ต้น (Task 4) เพราะ story ของ control ตัวหลัง ๆ วางอยู่ใน `Field` (`WithField` ของ switch, `Invalid` ของ checkbox, `FieldLabel` ของ slider, `Labelled` ของ input-otp) และรายการให้เห็นความเสี่ยงของ `field` เร็ว task ทำทีละตัวตามเลข เพราะทุก task แก้ไฟล์ style 8 ไฟล์, `README.md` และ `UPSTREAM.md` ชุดเดียวกัน

---

### Task 1: guard ที่ค้างจาก M2a

รับงานจากหัวข้อ "ยกไปแผนถัดไป" ข้อแรกของรายการ (ห้าข้อย่อย) กับ minor M-1 และ M-3 ของ re-review ทุก step เขียนกรณีที่ล้มก่อน รันให้เห็นว่าล้ม แล้วจึงแก้

**Files:**

- Modify: `packages/ui/scripts/patches.test.ts`, `packages/ui/scripts/compare-upstream.ts`, `packages/ui/scripts/compare-upstream.test.ts`, `packages/ui/scripts/stories.test.ts`, `packages/ui/scripts/style.test.ts`, `packages/ui/scripts/vendor-upstream.ts`
- Modify (สร้างใหม่ด้วยสคริปต์ ไม่แก้ด้วยมือ): `packages/ui/src/examples/upstream.stories.tsx`
- Modify: `packages/ui/src/components/button.stories.tsx`, `packages/ui/src/internal/story.ts`, `packages/ui/src/examples/a11y-exceptions.ts` (เฉพาะเมื่อ Step 8 พบข้อที่ไม่จำเป็นแล้ว), `packages/ui/package.json` (ถ้าต้องประกาศ `axe-core`)
- Modify: `docs/superpowers/specs/2026-12-12-m2-inventory.md` (หัวข้อ "ยกไปแผนถัดไป")

**Interfaces:**

- Consumes: `hookCalls`, `addedReactiveAttributes`, `ALLOWED_REACTIVE_ATTRIBUTES`, `clientPartOf`, `BRACKETLESS_VARIANTS` ใน `patches.test.ts`; `compareItem`; `axeBypasses`; `DERIVED_RULES` กับ `derivedRuleProblems`; `parkPointer`
- Produces: guard ที่ทุก task หลังจากนี้พึ่ง, ตาราง `SIZE_RULES` กับ `sizeRuleProblems` ใน `style.test.ts`, และ `play` ตรวจข้อยกเว้นใน story ของ example

- [ ] **Step 1: `hookCalls` กับ type argument ซ้อน** กรณีที่ล้ม: ไฟล์ที่ต้นทางไม่มี directive เรียก `useState<Set<string>>(…)` และ `React.useRef<Map<string, Array<number>>>(null)` แล้ว `addedHooks` ไม่รายงาน แก้ให้รับ type argument ที่ซ้อนกี่ชั้นก็ได้ (นับวงเล็บมุม ไม่ใช้ regex ชั้นเดียว)
- [ ] **Step 2: client part กับ `addedReactiveAttributes` (B9)** กรณีทดสอบสองข้อ: (ก) `<name>-client.tsx` ตั้ง `data-orientation` ที่ part ของต้นทางตั้งเอง ต้องถูกรายงาน โดยข้อความบอกว่าให้ตั้งใน `<name>.tsx` แล้วส่งเป็น prop (ข) `<name>.tsx` ตั้ง attribute เดิมของต้นทางแล้วส่งค่าให้ client part ต้องไม่ถูกรายงาน ห้ามแก้ด้วยการเพิ่มชื่อใน `ALLOWED_REACTIVE_ATTRIBUTES`
- [ ] **Step 3: `compareItem` กับ dependency ที่ย้ายไป `<name>-client`** กรณีที่ล้ม: item ของต้นทางมี dependency ที่ของเราย้ายไปอยู่ใน item `<name>-client` แล้วถูกรายงาน "ours lacks" แก้ให้รวม dependency ของ `<name>-client` ของเราก่อนเทียบ
- [ ] **Step 4: selector `group-…/<name>` และ `peer-…` (B10)** กรณีที่ล้มสามข้อ: (ก) ต้นทางมี `group-data-[size=sm]/card:…` และ part ของเราที่ถือ `group/card` เพิ่ม `data-size` (ข) รูปไม่มีวงเล็บ `group-data-vertical/tabs` ผ่าน `BRACKETLESS_VARIANTS` (ค) `peer-data-[x]:…` กับ part ที่ถือ `peer` หรือ `peer/<name>` แหล่งที่อ่านเท่าเดิม: ไฟล์ component ของต้นทางและไฟล์ style ของต้นทาง 8 ไฟล์ `group-has-data-[…]/<name>` ตรวจแบบ `has-data-[…]` ที่มีอยู่
- [ ] **Step 5: M-3** กรณีที่ล้ม: part ใหม่ที่ตั้ง `data-size="xl"` หรือ `data-variant="brand"` เป็นค่าตายตัว และ attribute เดียวกันที่ตั้งในสอง branch ของ part เดียว ทั้งสองต้องถูกรายงาน (ครั้งที่สองนับเป็นการเพิ่ม)
- [ ] **Step 6: M-1** กรณีที่ล้ม: story ของเราที่ปิด axe ด้วยรูปย่อ `globals: { a11y }` และด้วยการ spread object ของ parameters ที่ import มา แก้ `axeBypasses` ให้รายงานทุก token `a11y` นอก comment ในไฟล์ `.ts` และ `.tsx` ใต้ `src` ยกเว้นไฟล์ story ของ example ที่สร้างจากสคริปต์และ `a11y-exceptions.ts`
- [ ] **Step 7: story contrast ตอน hover** เพิ่ม `HoveredBrand` กับคู่ dark ของ Button `brand` (4.98:1 ต่ำสุดหลังแก้) ใน `button.stories.tsx` และแก้ให้ story กลุ่ม hover **ล้ม**เมื่อรันใน Vitest แล้ว `parkPointer` ไม่ได้ pointer จริง (ตอนนี้ `return` เงียบ ๆ) ส่วนใน Storybook ที่เปิดดูด้วยมือยังข้ามได้ กรณีทดสอบอยู่ในไฟล์ story ของ `src/internal`
- [ ] **Step 8: ข้อยกเว้นที่ไม่จำเป็นแล้ว (B11)** ทำซ้ำสิ่งที่พบก่อน: เพิ่มข้อยกเว้นปลอมของกฎที่ผ่านอยู่แล้วให้ story หนึ่งตัว รัน `pnpm --filter @athene-x/ui exec vitest run --project storybook:nova src/examples/upstream.stories.tsx` แล้วเห็นว่าผ่าน (จดในรายงาน) จากนั้นแก้ template ใน `scripts/vendor-upstream.ts` ให้ story ที่มีข้อยกเว้นได้ `play` ซึ่งรัน axe เฉพาะกฎที่ยกเว้นของ story และ style นั้น แล้ว expect ว่าทุกกฎยังพบปัญหา ข้อความเมื่อล้มบอกชื่อ story, กฎ, style และให้ลบข้อนั้นจาก `a11y-exceptions.ts` สร้าง `upstream.stories.tsx` ใหม่จาก `packages/ui` ด้วย `node scripts/vendor-upstream.ts --write-src=<dir ชั่วคราวนอก repo>` แล้วคัดลอกเฉพาะ `examples/upstream.stories.tsx` จาก dir นั้นมาทับ ห้ามรัน `--write-src` เปล่า (เขียนทับไฟล์ component ที่เราแก้) และห้ามรัน `upstream:vendor` เปล่า (ลบ `upstream/` แล้วดึงใหม่จากเน็ต) รันครบ 8 style ลบข้อยกเว้นที่ guard ชี้ และลบข้อปลอม วัดเวลาที่เพิ่มของการรันทั้งไฟล์: ถ้าเกิน 20 วินาที ให้ `play` นี้ทำงานเฉพาะเมื่อตั้ง `ATHENE_AUDIT_EXCEPTIONS=1` แล้วเขียนคำสั่งนั้นลงสูตรข้อ 8 และ Task 13 ของแผนนี้
- [ ] **Step 9: ตัวตรวจขนาด** เพิ่ม `SIZE_RULES` กับ `sizeRuleProblems` ใน `style.test.ts` รับแถวสองแบบ: "สูงเท่า" (ค่า `h-*`, `size-*` หรือ `min-h-*` ของชื่อเราเท่ากับของชื่อต้นทางที่ระบุ ใน style เดียวกัน) และ "บวกขั้น" (ค่าของชื่อเราเท่ากับค่าของชื่อต้นทางบวกจำนวนหน่วยที่ระบุ) กรณีที่ล้มหนึ่งข้อต่อแบบ ตารางเริ่มว่าง task ของ component เติมแถว
- [ ] **Step 10:** แก้หัวข้อ "ยกไปแผนถัดไป" ของรายการ: ข้อแรก (ห้าข้อย่อย) เขียนว่าปิดแล้วในแผนนี้ พร้อมชื่อ test
- [ ] **Step 11:** `pnpm --filter @athene-x/ui exec node --test scripts/patches.test.ts scripts/compare-upstream.test.ts scripts/stories.test.ts scripts/style.test.ts` ผ่าน แล้ว `pnpm check` ผ่าน commit สามตัว: `test: close the guard gaps carried over from M2a` (Step 1–6, 9), `test: cover the brand hover and fail hover stories without a pointer` (Step 7), `test: fail when an a11y exception is no longer needed` (Step 8, 10)

### Task 2: spike ของ `field`, `separator` และปุ่มของ `input-group`

งานนี้ได้ข้อค้นพบเป็นลายลักษณ์อักษร ไม่ได้โค้ดที่ส่ง ทดลองในไฟล์ story ชั่วคราว `packages/ui/src/components/spike.stories.tsx` แล้ว**ลบก่อนจบ**

**Files:**

- Create: `.superpowers/sdd/2026-12-13-shadcn-rebuild-m2b/spike-findings.md`
- Modify (เฉพาะเมื่อข้อค้นพบเปลี่ยนสัญญา): `docs/superpowers/plans/2026-12-13-shadcn-rebuild-m2b.md`

- [ ] **Step 1: `field`** ตอบด้วย `outerHTML` จริงใน nova: (ก) `FieldPrimitive.Root` ที่ `render` เป็น `<div role="group" data-slot="field" data-orientation="vertical">` คง tag, `role` และ attribute ทั้งสามหรือไม่ (ข) Base UI เพิ่ม attribute อะไรตอนพักและในแต่ละสถานะ (`data-invalid`, `data-disabled`, `data-touched`, `data-dirty`, `data-filled`, `data-focused`, `data-valid`) (ค) ส่ง `data-invalid="true"` เองแล้วทับค่าว่างของ Base UI ได้หรือไม่ (ง) `Field.Label`, `Field.Description`, `Field.Error` ที่ `render` เป็น element ของต้นทาง เพิ่ม attribute อะไร (`for`, `id`, `aria-describedby`) (จ) `Fieldset.Root` ที่ `render` เป็น element อื่น กับ `FieldLegend` (ฉ) ถ้าเชื่อมเสมอ (ไม่ต้องส่ง prop) DOM ตอนพักต่างจากต้นทางตรงไหน จดไว้เป็นทางเลือกของเจ้าของงาน (B13)
- [ ] **Step 2: `separator`** ลองตามลำดับแล้วหยุดที่ตัวแรกที่ได้ผล: `role={undefined}` กับ `aria-orientation={undefined}` ที่ `Separator` ของ Base UI; `role="none"`; element ธรรมดาผ่าน `renderElement` ผลที่ต้องได้: ไม่มี role `separator`, ไม่มี `aria-orientation`, `aria-hidden="true"`, `data-slot` กับ class เดิม และเส้นยังเห็นทั้งแนวนอนและแนวตั้ง
- [ ] **Step 3: ปุ่มของ `input-group`** render `InputGroupButton` ด้วยค่า `default`, `lg`, `icon`, `icon-lg` โดยส่ง `size` ต่อให้ `Button` (กฎขนาดของ Button เอง) ใน `InputGroup` ทั้ง `default` และ `lg` ครบ 8 style: ปุ่มล้นความสูงของ group หรือไม่ และ selector ของต้นทางที่อ่าน `data-size` ของปุ่มยังทำงานถูกหรือไม่ ตัดสินหนึ่งในสาม: ใช้กฎของ Button (0 ชื่อ), เพิ่ม `cn-input-group-button-size-<ค่า>` สี่ชื่อ, หรือตัดค่าที่ล้น
- [ ] **Step 4:** เขียน `spike-findings.md` (คำถาม, สิ่งที่ลอง, ผล, คำตัดสิน) ลบไฟล์ story ชั่วคราว ถ้าผลเลือกทางสำรองของ Task 3, 4 หรือ 7 ให้แก้สัญญาของ task นั้นในแผนนี้ให้เหลือทางเดียว และเติมผลในแถว B8 หรือ B13 ของตารางการตัดสินใจ `pnpm check` ผ่าน commit `docs: record the M2b spike findings in the plan` (ถ้าไม่มีอะไรเปลี่ยนในแผน ไม่ต้อง commit)

### Task 3: `separator`, `label`, `input`, `textarea`

**Files:**

- Modify: `packages/ui/src/components/separator.tsx`, `label.tsx`, `input.tsx`, `textarea.tsx`
- Create: `packages/ui/src/components/separator.stories.tsx`, `label.stories.tsx`, `input.stories.tsx`, `textarea.stories.tsx`
- Modify: `packages/ui/src/styles/athene/style-<style>.css` (8 ไฟล์), `packages/ui/scripts/replicas.test.ts`, `packages/ui/scripts/style.test.ts`, `packages/ui/UPSTREAM.md`, `.oxlintrc.json`, `README.md`

**Interfaces:**

- Consumes: guard ของ Task 1, ผลของ Task 2 Step 2, `renderElement` จาก `lib/render`
- Produces: `Separator` `decorative` (Task 4, 5 ใช้), `Label` `disabled` กับ `render` (Task 4), `Input` `controlSize` กับ `Textarea` `size` (Task 7)

**สัญญา** (รายการ: `### separator`, `### label`, `### input`, `### textarea`)

| Component   | prop          | ค่า              | ค่าเริ่มต้น                | สิ่งที่ render                                                                                                | attribute หรือ class ที่เพิ่ม                                              |
| ----------- | ------------- | --------------- | ---------------------- | --------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| `Separator` | `decorative`  | boolean         | `false` (DOM ของต้นทาง) | `true`: ไม่มี role `separator` ไม่มี `aria-orientation` มี `aria-hidden="true"` tag, `data-slot` และ class เดิม | ไม่มี                                                                   |
| `Label`     | `disabled`    | boolean         | `false`                | `<label>` เดิม ดูเหมือน control ที่ปิด                                                                          | class จาก `cva`: `cursor-not-allowed opacity-50` ไม่ตั้ง `data-disabled` |
| `Label`     | `render`      | element         | ไม่มี                    | element นั้นแทน `<label>` ผ่าน `renderElement`                                                               | ไม่มี                                                                   |
| `Input`     | `controlSize` | `default`, `lg` | `default`              | `<input>` เดิม `size` ตัวเลขของ HTML ยังส่งถึง `<input>`                                                       | `cn-input-control-size-lg`                                            |
| `Textarea`  | `size`        | `default`, `lg` | `default`              | `<textarea>` เดิม                                                                                          | `cn-textarea-size-lg`                                                 |
| `Textarea`  | `autoGrow`    | boolean         | `true` (ของต้นทาง)      | `false`: ความสูงตาม `rows` และผู้ใช้ลากปรับได้                                                                  | class ใน component: `field-sizing-fixed resize-y`                     |
| `Textarea`  | `render`      | element         | ไม่มี                    | element นั้นแทน `<textarea>` ผ่าน `renderElement`                                                            | ไม่มี                                                                   |

`Separator` `decorative` สองทางตามผลของ Task 2: (ก) ส่ง `role` กับ `aria-orientation` ที่ทับค่าของ Base UI ได้ ให้ทำที่ `Separator` ของ Base UI ตรง ๆ (ข) ถ้าทับไม่ได้ เมื่อ `decorative` ให้ render element ธรรมดาผ่าน `renderElement` ที่ตั้ง `data-slot`, class และ `data-orientation` เอง ซึ่งต้องมีแถวของ `separator.tsx` ใน `ALLOWED_REACTIVE_ATTRIBUTES` พร้อมเหตุผล (ชื่อและค่าเดียวกับที่ Base UI ตั้งให้ part นี้ในต้นทาง) `label.tsx` มี `"use client"` ส่วน `input.tsx` กับ `textarea.tsx` ไม่มี จึงห้ามมี hook ไม่ย้าย: `rows` ค่าเริ่มต้น 3 กับเพดาน `max-h-64` ของ textarea, การจางด้วยสีของ label, `data-disabled` ของ label

**story (จุดเริ่มของการจัดในสูตรข้อ 1):** `Themed` ของทั้งสี่ตัวไม่ย้าย; separator ที่เหลือย้ายได้ (`Decorative` เมื่อ prop ใช้ได้); label: `WrapsDisabledControl` กับ `DimmedByControl` ไม่ย้าย (ทดสอบสีของหน้าตาเดิม) `Associated` กับ `Wrapping` เขียน assertion ของ `fontSize` และ `display` ใหม่; input: `Sizes` เขียนใหม่เป็น `controlSize`; textarea: `AutoGrow` กับ `ManualRows` เขียนใหม่ (ค่า 80, 96 และ padding เป็นของเดิม) story ที่ต้องเพิ่ม: `SeparatorMatchesUpstream`, `LabelMatchesUpstream`, `InputMatchesUpstream`, `TextareaMatchesUpstream`, `InputSizeInEveryStyle`, `TextareaSizeInEveryStyle` และ `HtmlSizeAttribute` ของ input (Review Focus 2: `<Input size={20} controlSize="lg" />` ได้ attribute `size="20"` และผ่าน `tsc`)

- [ ] **Step 1: separator** ทำสูตรข้อ 1–9 (ไม่มีกฎใหม่ ข้ามข้อ 5) commit `feat: add decorative to Separator`
- [ ] **Step 2: label** ทำสูตรข้อ 1–9 (ไม่มีกฎใหม่) commit `feat: add disabled and render to Label`
- [ ] **Step 3: input** ทำสูตรข้อ 1–9 กฎ `cn-input-control-size-lg` 8 ไฟล์ และแถว "สูงเท่า `cn-button-size-lg`" ใน `SIZE_RULES` commit `feat: add controlSize to Input`
- [ ] **Step 4: textarea** ทำสูตรข้อ 1–9 กฎ `cn-textarea-size-lg` 8 ไฟล์ commit `feat: add size, autoGrow and render to Textarea`
- [ ] **Step 5:** สูตรข้อ 10: `pnpm --filter @athene-x/ui exec vitest run src/components/separator.stories.tsx src/components/label.stories.tsx src/components/input.stories.tsx src/components/textarea.stories.tsx` แล้ว `pnpm --filter @athene-x/ui exec vitest run src/examples/upstream.stories.tsx` แล้ว `pnpm check`

### Task 4: `field`

**Files:**

- Modify: `packages/ui/src/components/field.tsx`
- Create: `packages/ui/src/components/field.stories.tsx`
- Modify: `packages/ui/src/styles/athene/style-<style>.css` (8 ไฟล์), `packages/ui/scripts/patches.test.ts` (`ALLOWED_REACTIVE_ATTRIBUTES`), `packages/ui/scripts/replicas.test.ts`, `packages/ui/UPSTREAM.md`, `.oxlintrc.json`, `README.md`

**Interfaces:**

- Consumes: ผลของ Task 2 Step 1, `Separator` กับ `Label` ของ Task 3, `renderPart` จาก `lib/render`, `Field` กับ `Fieldset` ของ Base UI
- Produces: `Field` ที่เชื่อมกับ control ของ Base UI ได้, `FieldItem`, `FieldText` (Task 6, 9, 10 ใช้ใน story)

**สัญญา** (รายการ: `### field`) ทาง (ก) ใช้เมื่อ Task 2 ยืนยันว่า `Field.Root` ที่ `render` เป็น div ของต้นทางคง DOM เดิม

| part                                           | prop                                                                                                                                           | ค่าเริ่มต้น | สิ่งที่ render                                                                                                                                                         | attribute หรือ class ที่เพิ่ม                                                                                                         |
| ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| `Field`                                        | prop ของ `Field.Root`: `name`, `validate`, `validationMode`, `validationDebounceTime`, `invalid`, `disabled`, `touched`, `dirty`, `actionsRef` | ไม่ส่ง    | ไม่ส่งสักตัว: `<div role="group" data-slot="field" data-orientation>` ของต้นทางทุกประการ ส่งตัวใดตัวหนึ่ง: div เดิมผ่าน `Field.Root` ของ Base UI และ part ลูกรู้ผ่าน context        | สถานะ invalid กับ disabled ออกเป็น `data-invalid="true"` กับ `data-disabled="true"` (รูปที่ example ของต้นทางตั้งด้วยมือ กฎของต้นทางจึงทำงาน) |
| `FieldLabel`, `FieldDescription`, `FieldError` | ไม่มี prop ใหม่ (`FieldLabel` เพิ่ม `nativeLabel` ค่าเริ่มต้น `true`; `FieldError` เพิ่ม `match`)                                                         |         | ใน `Field` ที่เชื่อมแล้ว: element เดิมของต้นทางผ่าน `Field.Label`, `Field.Description`, `Field.Error` เพื่อให้ได้ `for`, `aria-describedby` และข้อความ validity นอกนั้น: ของต้นทาง | ไม่มี                                                                                                                              |
| `FieldSet`                                     | `render`                                                                                                                                       | ไม่มี     | ไม่ส่ง: `<fieldset>` ของต้นทาง ส่ง: element นั้นผ่าน `Fieldset.Root` ของ Base UI เพื่อให้ `FieldLegend` ตั้งชื่อกลุ่ม (เช่น `render={<RadioGroup />}`)                              | ไม่มี                                                                                                                              |
| `FieldItem` (part ใหม่)                         | prop ของ `Field.Item`                                                                                                                          |         | `Field.Item` ของ Base UI ให้ `FieldLabel` ตั้งชื่อตัวเลือกใน CheckboxGroup และ RadioGroup                                                                                 | `data-slot="field-item"`, `cn-field-item`                                                                                        |
| `FieldText` (part ใหม่)                         | prop ของ `<p>`                                                                                                                                 |         | `<p>` อธิบาย `FieldSet` โดยไม่ผูกกับ control (ผู้ใช้ชี้ด้วย `aria-describedby` เอง)                                                                                          | `data-slot="field-text"`, `cn-field-text`                                                                                        |
| `FieldContent`                                 | `render`                                                                                                                                       | ไม่มี     | element นั้นผ่าน `renderPart`                                                                                                                                         | ไม่มี                                                                                                                              |

ทาง (ข) เมื่อ Task 2 พบว่า DOM เปลี่ยน: `Field` ของต้นทางไม่ถูกแตะ และแถวแรกของตารางกลายเป็น part ใหม่ `FieldRoot` (`data-slot="field-root"`, class จาก `fieldVariants`, prop ของ `Field.Root`) แถวอื่นเหมือนเดิมโดย "`Field` ที่เชื่อมแล้ว" หมายถึงอยู่ใน `FieldRoot` ทั้งสองทาง: `FieldTitle` คง `data-slot="field-label"` ของต้นทาง, `data-invalid` กับ `data-disabled` ต้องมีแถวใน `ALLOWED_REACTIVE_ATTRIBUTES` พร้อมเหตุผล (ความหมายเดียวกับที่ `field-example.tsx` ตั้งด้วยมือ), กฎ `cn-field-item` กับ `cn-field-text` คิดจาก `cn-field` (แนวนอน) กับ `cn-field-description` ของ style นั้น ไม่ย้าย: `FieldSeparator` สองเส้น, การตัดข้อความซ้ำของ `FieldError`, class ของหน้าตาเดิม

**story (จุดเริ่ม):** `Themed`, `SoftTheme`, `EditorialTheme` ไม่ย้าย; `Validation` กับ `ExternalErrors` เขียน assertion ความสูง 36px และ `fontSize` ใหม่; `ErrorMessages`, `DisabledFieldSet`, `RadioGroupItems`, `Responsive`, `SectionText` ย้ายได้ control ใน story ใช้ prop ของต้นทางอย่างเดียว (Global Constraints) story ที่ต้องเพิ่ม: `FieldMatchesUpstream` ที่วาง `Input`, `Textarea`, `Checkbox`, `Switch` ของจริงใน `Field` แนวตั้งและแนวนอน พร้อม `FieldLabel`, `FieldDescription`, `FieldError` (Review Focus 1) และ `PlainFieldAddsNothing` ที่ assert ว่า `Field` ที่ไม่ส่ง prop ของเราไม่มี attribute ของ Base UI

- [ ] **Step 1:** ทำสูตรข้อ 1–3 (รายงานต้องบอกว่าใช้ทาง (ก) หรือ (ข) ตาม `spike-findings.md`)
- [ ] **Step 2:** ทำสูตรข้อ 4–7 กฎ `cn-field-item`, `cn-field-text` 8 ไฟล์
- [ ] **Step 3:** ทำสูตรข้อ 8 กับ example 23 ตัวที่ใช้ `Field` (ชื่ออยู่ในบรรทัด "ผู้ใช้ใน src" ของรายการ) ต้องผ่านครบ 8 style โดยข้อยกเว้นของ `FieldLight` และ `FieldDark` ไม่เพิ่ม
- [ ] **Step 4:** ทำสูตรข้อ 9–10 commit `feat: connect Field to Base UI and add FieldItem and FieldText`

### Task 5: `toggle`, `toggle-group`, `button-group`

**Files:**

- Modify: `packages/ui/src/components/toggle.tsx`, `button-group.tsx` (และ `toggle-group.tsx` เฉพาะเมื่อ type ของ `size` ไม่ตามมาจาก `toggleVariants` เอง)
- Create: `packages/ui/src/components/toggle.stories.tsx`, `toggle-group.stories.tsx`, `button-group.stories.tsx`
- Modify: `packages/ui/src/styles/athene/style-<style>.css` (8 ไฟล์), `packages/ui/scripts/replicas.test.ts`, `packages/ui/scripts/style.test.ts`, `packages/ui/UPSTREAM.md`, `.oxlintrc.json`, `README.md`

**Interfaces:**

- Consumes: `Separator` `decorative` ของ Task 3, `renderElement`
- Produces: `toggleVariants` ที่มีขนาดไอคอน, `ButtonGroup` `render`

**สัญญา** (รายการ: `### toggle`, `### toggle-group`, `### button-group`)

| Component                        | prop                | ค่า                               | ค่าเริ่มต้น           | สิ่งที่ render                                                                                        | attribute หรือ class ที่เพิ่ม                                                                                                          |
| -------------------------------- | ------------------- | -------------------------------- | ----------------- | ------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `Toggle`                         | `size`              | เพิ่ม `icon`, `icon-sm`, `icon-lg` | `default` (ต้นทาง) | ปุ่มเดิมเป็นสี่เหลี่ยมจัตุรัส                                                                                | `cn-toggle-size-icon`, `cn-toggle-size-icon-sm`, `cn-toggle-size-icon-lg` ใน `toggleVariants` ไม่ตั้ง `data-size` หรือ `data-variant` |
| `Toggle`                         | generic ของ `value` | type                             |                   | ไม่เปลี่ยน DOM                                                                                       | ไม่มี                                                                                                                               |
| `ToggleGroup`, `ToggleGroupItem` | `size`              | ได้ค่าไอคอนผ่าน `toggleVariants`    |                   | ของต้นทาง: ค่าของ group ชนะค่าของ item, `spacing` เป็นตัวเลข                                           | ไม่มี                                                                                                                               |
| `ButtonGroup`                    | `render`            | element                          | ไม่มี               | element นั้นแทน `<div role="group">` ผ่าน `renderElement` คง `role`, `data-slot`, `data-orientation` | ไม่มี                                                                                                                               |
| `ButtonGroupSeparator`           | `decorative`        | boolean (มาจาก `Separator` เอง)  | `false`           | ตาม `Separator`                                                                                   | ไม่มี                                                                                                                               |

`button-group.tsx` ไม่มี `"use client"`: `render` ของ `ButtonGroup` ใช้ `renderElement` (ไม่ใช่ `useRender` ที่ต้นทางเรียกใน `ButtonGroupText`) เพื่อไม่เพิ่มการเรียก hook ในไฟล์นี้ `buttonGroupVariants` ใช้ `cva` ของต้นทาง ไม่ย้าย: การข้ามลูกที่ซ่อน, margin ติดลบ, `flex-wrap` ของ toggle-group, item ชนะ group

**story (จุดเริ่ม):** `Themed` ของ toggle และ `Themed`, `SoftTheme`, `EditorialTheme` ของอีกสองตัวไม่ย้าย; toggle: `Uncontrolled` ตัด `data-variant`, `Controlled` ตัด `box-shadow` กับสีพื้น; toggle-group: `ItemOverrides` ไม่ย้าย (ขัดกับต้นทาง), `SingleSelection`, `MultipleVertical`, `NarrowTranslated` ตัด assertion px และ margin, `RightToLeft` ย้าย (Review Focus 4); button-group: `HiddenChildren` ไม่ย้าย แต่ส่วนที่ตรวจ separator `decorative` ย้ายเป็น story ใหม่ `DecorativeSeparator`, `Keyboard`, `Vertical`, `NarrowAndTranslated` เขียน assertion ของ margin ใหม่ตามวิธีต่อขอบของต้นทาง story ที่ต้องเพิ่ม: `ToggleMatchesUpstream`, `ToggleGroupMatchesUpstream`, `ButtonGroupMatchesUpstream`, `ToggleSizeInEveryStyle` (ปุ่มไอคอนกว้างเท่าสูง และสูงเท่าปุ่มข้อความขนาดเดียวกัน)

- [ ] **Step 1: toggle** ทำสูตรข้อ 1–9 กฎสามชื่อ 8 ไฟล์ และแถว "สูงเท่า" สามแถวใน `SIZE_RULES` commit `feat: add icon sizes to Toggle`
- [ ] **Step 2: toggle-group** ทำสูตรข้อ 1–3 และ 6–8 ถ้าไฟล์ component ไม่ต้องแก้ ไม่มี Patches, README และ override (จดในรายงาน) commit `test: move the ToggleGroup stories onto upstream's component`
- [ ] **Step 3: button-group** ทำสูตรข้อ 1–9 (ไม่มีกฎใหม่) commit `feat: add render to ButtonGroup`
- [ ] **Step 4:** สูตรข้อ 10: `pnpm --filter @athene-x/ui exec vitest run src/components/toggle.stories.tsx src/components/toggle-group.stories.tsx src/components/button-group.stories.tsx` แล้ว `pnpm --filter @athene-x/ui exec vitest run src/examples/upstream.stories.tsx` แล้ว `pnpm check`

### Task 6: `checkbox`, `radio-group`, `switch`

**Files:**

- Modify: `packages/ui/src/components/checkbox.tsx`, `radio-group.tsx`, `switch.tsx`
- Create: `packages/ui/src/components/checkbox.stories.tsx`, `radio-group.stories.tsx`, `switch.stories.tsx`
- Modify: `packages/ui/src/styles/athene/style-<style>.css` (8 ไฟล์), `packages/ui/scripts/replicas.test.ts`, `packages/ui/scripts/style.test.ts`, `packages/ui/UPSTREAM.md`, `.oxlintrc.json`, `README.md`
- Modify: `docs/superpowers/specs/2026-12-11-shadcn-standard-rebuild-design.md` (หัวข้อ 6.4: ข้อยกเว้น a11y เพิ่มของ Checkbox), `packages/ui/src/examples/a11y-exceptions.ts` (เฉพาะเมื่อ guard ชี้)

**Interfaces:**

- Consumes: `Field` ของ Task 4 (ใน story), ชุดไอคอน minus ของ `upstream/base/ui/input-otp.tsx`
- Produces: ไม่มี component อื่นใช้

**สัญญา** (รายการ: `### checkbox`, `### radio-group`, `### switch`)

| Component        | prop                        | ค่า                       | ค่าเริ่มต้น                    | สิ่งที่ render                                                                                  | attribute หรือ class ที่เพิ่ม                                                               |
| ---------------- | --------------------------- | ------------------------ | -------------------------- | ------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `Checkbox`       | `size`                      | `default`, `lg`          | `default`                  | กล่องเดิม                                                                                     | `cn-checkbox-size-lg` ไม่ตั้ง `data-size`                                                 |
| `Checkbox`       | (ไม่มี prop) **ข้อยกเว้น a11y** |                          |                            | เมื่อ `indeterminate`: ไอคอน minus แทนไอคอน check เมื่อไม่ `indeterminate`: DOM ของต้นทางทุกประการ | ไม่มี                                                                                    |
| `RadioGroup`     | `orientation`               | `vertical`, `horizontal` | `vertical` (grid ของต้นทาง) | `horizontal`: เรียงแนวนอนและตัดบรรทัด                                                          | class จาก `cva`: `flex flex-wrap` หลัง `cn-radio-group` ไม่ตั้ง `data-orientation` (B5)    |
| `RadioGroupItem` | `size`                      | `default`, `lg`          | `default`                  | วงเดิม                                                                                       | `cn-radio-group-item-size-lg` ไม่ตั้ง `data-size`                                         |
| `Switch`         | `size`                      | เพิ่ม `lg`                 | `default` (ต้นทาง)          | รางและ thumb เดิม                                                                            | `data-size="lg"` บน attribute ของต้นทาง, `cn-switch-size-lg`, `cn-switch-thumb-size-lg` |

ไอคอน minus ใช้ `IconPlaceholder` ชุดเดียวกับ `InputOTPSeparator` ของต้นทาง (lucide `MinusIcon`, tabler `IconMinus`, hugeicons `MinusSignIcon`, phosphor `MinusIcon`, remixicon `RiSubtractLine`) กฎ `lg` ของ switch เขียนใต้ `data-[size=lg]` ให้เจาะจงเท่ากับของต้นทาง และระยะเลื่อนของ thumb ต้องถูกทั้ง ltr และ rtl

**story (จุดเริ่ม):** `Themed` ของทั้งสามไม่ย้าย; checkbox: `Callbacks` ตัด `data-size`, `Mixed` ย้าย (ตรวจไอคอน minus); radio-group: `DisabledAndInvalid` ตัด `data-orientation`, `cursor` และสีกรอบ, `RightToLeft` ย้าย; switch: `Sizes`, `LongLabel`, `NativeButton`, `RightToLeft` เขียนค่า px ใหม่ตามต้นทาง ส่วนที่ทดสอบ `lg` ย้าย story ที่ต้องเพิ่ม: `…MatchesUpstream` สามตัว, `…SizeInEveryStyle` สามตัว, `LargeRightToLeft` ของ switch ที่รันทุก style (thumb ของ `lg` ชิดขอบถูกด้านใน `dir="rtl"` ทั้งเปิดและปิด) และ `HorizontalRightToLeft` ของ radio-group (Review Focus 4)

- [ ] **Step 1: checkbox** ทำสูตรข้อ 1–9 กฎ `cn-checkbox-size-lg` 8 ไฟล์ แถว "บวกขั้น" ใน `SIZE_RULES` แก้ README (แถว **a11y fix**) และ spec 6.4 (example ของต้นทางไม่มีตัวไหนใช้ `indeterminate` ตรวจแล้ว การแก้จึงไม่เปลี่ยน DOM ของ example) commit `feat: add size to Checkbox and show a minus when indeterminate`
- [ ] **Step 2: radio-group** ทำสูตรข้อ 1–9 กฎ `cn-radio-group-item-size-lg` 8 ไฟล์ commit `feat: add orientation and size to RadioGroup`
- [ ] **Step 3: switch** ทำสูตรข้อ 1–9 กฎสองชื่อ 8 ไฟล์ commit `feat: add the lg size to Switch`
- [ ] **Step 4:** สูตรข้อ 10: `pnpm --filter @athene-x/ui exec vitest run src/components/checkbox.stories.tsx src/components/radio-group.stories.tsx src/components/switch.stories.tsx` แล้ว `pnpm --filter @athene-x/ui exec vitest run src/examples/upstream.stories.tsx` แล้ว `pnpm check`

### Task 7: `input-group`

**Files:**

- Modify: `packages/ui/src/components/input-group.tsx`
- Create: `packages/ui/src/components/input-group.stories.tsx`
- Modify: `packages/ui/src/styles/athene/style-<style>.css` (8 ไฟล์), `packages/ui/scripts/replicas.test.ts`, `packages/ui/scripts/style.test.ts`, `packages/ui/UPSTREAM.md`, `.oxlintrc.json`, `README.md`

**Interfaces:**

- Consumes: `Input` กับ `Textarea` ของ Task 3, ผลของ Task 2 Step 3, `renderPart` จาก `lib/render`
- Produces: `InputGroup` `size` (Task 12 ส่ง `controlSize` ของ `ComboboxInput` เข้ามา)

**สัญญา** (รายการ: `### input-group`)

| part               | prop      | ค่า                                     | ค่าเริ่มต้น      | สิ่งที่ render                                                                                          | attribute หรือ class ที่เพิ่ม                                  |
| ------------------ | --------- | -------------------------------------- | ------------ | --------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| `InputGroup`       | `size`    | `default`, `lg`                        | `default`    | group เดิม control ข้างในสูงตาม group ไม่รับขนาดเอง                                                      | `cn-input-group-size-lg` ไม่ตั้ง `data-size`                 |
| `InputGroup`       | `render`  | element                                | ไม่มี          | element นั้นแทน `<div role="group">` ผ่าน `renderPart`                                                 | ไม่มี                                                       |
| `InputGroupAddon`  | `render`  | element                                | ไม่มี          | element นั้นแทน div                                                                                   | ไม่มี                                                       |
| `InputGroupAddon`  | `htmlFor` | id ของ control                         | ไม่มี          | ส่ง: เป็น `<label for>` ที่ผูกกับ control (ได้ทั้ง input และ textarea) ไม่ส่ง: div กับ `onClick` ของต้นทางตามเดิม | ไม่มี                                                       |
| `InputGroupButton` | `size`    | เพิ่ม `default`, `lg`, `icon`, `icon-lg` | `xs` (ต้นทาง) | ปุ่มเดิม ค่าใหม่ใช้กฎขนาดของ `Button` เอง                                                                 | ทาง (ก) ไม่มี ทาง (ข) `cn-input-group-button-size-<ค่า>` สี่ชื่อ |

ทางของ `InputGroupButton` ตามผลของ Task 2 Step 3: (ก) ส่ง `size` ต่อให้ `Button` และ `inputGroupButtonVariants` คืนค่าว่างสำหรับค่าใหม่ (0 ชื่อ) (ข) เพิ่มสี่ชื่อ หรือ (ค) ตัดค่าที่ล้นความสูงของ group แล้วจดใน README ว่ามีค่าไหน กฎ `cn-input-group-size-lg` ต้องแทน `h-*` ของ `cn-input-group` โดยไม่ทับ `has-[…]:h-auto` ของต้นทาง (addon แบบ block และ textarea ยังสูงอัตโนมัติ) ไม่เพิ่ม `data-slot` บน `InputGroupText` (B12) ไม่ย้าย: โครง grid, `--input-group-height`

**story (จุดเริ่ม):** `Themed`, `SoftTheme`, `EditorialTheme` ไม่ย้าย; `RenderProp` ตัด `data-size` กับ `display: grid`; `Search` กับ `InvalidAndDisabled` เขียนความสูงใหม่; `BlockAccessories` ย้าย story ที่ต้องเพิ่ม: `InputGroupMatchesUpstream` ที่มี `InputGroupInput`, addon สองฝั่ง และ `InputGroupButton` (Review Focus 1), `InputGroupSizeInEveryStyle` (รวมกรณี addon แบบ block ที่ `lg` ยังสูงอัตโนมัติ)

- [ ] **Step 1:** ทำสูตรข้อ 1–3
- [ ] **Step 2:** ทำสูตรข้อ 4–7 กฎ `cn-input-group-size-lg` 8 ไฟล์ และแถวใน `SIZE_RULES`
- [ ] **Step 3:** ทำสูตรข้อ 8 (ผู้ใช้: `combobox`, `command` และ example 8 ตัวในรายการ) แล้วข้อ 9–10 commit `feat: add size, render and htmlFor to InputGroup`

### Task 8: `native-select` และ `select`

**Files:**

- Modify: `packages/ui/src/components/native-select.tsx`, `select.tsx`
- Create: `packages/ui/src/components/native-select.stories.tsx`, `select.stories.tsx`
- Modify: `packages/ui/src/styles/athene/style-<style>.css` (8 ไฟล์), `packages/ui/scripts/replicas.test.ts`, `packages/ui/scripts/style.test.ts`, `packages/ui/UPSTREAM.md`, `.oxlintrc.json`, `README.md`

**Interfaces:**

- Consumes: `renderElement`, `Field` ของ Task 4 (ใน story)
- Produces: ไม่มี component อื่นใช้

**สัญญา** (รายการ: `### native-select`, `### select`)

| part            | prop                            | ค่า                | ค่าเริ่มต้น           | สิ่งที่ render                                                                                                     | attribute หรือ class ที่เพิ่ม                                                                           |
| --------------- | ------------------------------- | ----------------- | ----------------- | -------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `NativeSelect`  | `size`                          | เพิ่ม `lg` และตัวเลข | `default` (ต้นทาง) | `lg`: สูงขึ้นหนึ่งขั้น ตัวเลข: เป็น `size` ของ `<select>` หน้าตา `default` และเมื่อมากกว่า 1 เป็นโหมด listbox (ไม่มีไอคอนลูกศร) | `data-size="lg"` บน attribute ของต้นทาง (ตัวเลขได้ `data-size="default"`), `cn-native-select-size-lg` |
| `NativeSelect`  | `selectClassName`               | string            | ไม่มี               | class ที่ `<select>` ส่วน `className` ยังลงที่ wrapper ตามต้นทาง                                                      | ไม่มี                                                                                                |
| `NativeSelect`  | `render`                        | element           | ไม่มี               | element นั้นแทน `<select>` ผ่าน `renderElement`                                                                   | ไม่มี                                                                                                |
| `SelectTrigger` | `size`                          | เพิ่ม `lg`          | `default` (ต้นทาง) | trigger เดิม                                                                                                    | `data-size="lg"` บน attribute ของต้นทาง, `cn-select-trigger-size-lg`                                |
| `SelectContent` | `emptyLabel`                    | string            | ไม่มี               | ส่งและไม่มี children: หนึ่งรายการ `role="option"` ที่ `aria-disabled="true"` แสดงข้อความนั้น                             | `data-slot="select-empty"`, `cn-select-empty`                                                      |
| `SelectContent` | `listLabel`                     | string            | ไม่มี               | `aria-label` ของ list                                                                                          | ไม่มี                                                                                                |
| `SelectContent` | `collisionPadding`, `container` | ของ Base UI       | ของ Base UI       | ส่งต่อให้ Positioner และ Portal                                                                                   | ไม่มี                                                                                                |

`native-select.tsx` ไม่มี `"use client"` จึงห้ามมี hook โหมด listbox ทำงานเฉพาะเมื่อ `size` เป็นตัวเลขมากกว่า 1 `multiple` เปล่ายัง render แบบต้นทาง (B4) `cn-select-empty` เป็นชื่อใหม่ ไม่ใช้ `cn-select-empty-aria` ที่ค้างอยู่ในไฟล์ style ของต้นทาง เพราะไฟล์ component ของต้นทางไม่ได้ใช้และไม่รู้ความหมาย ไม่เพิ่ม `data-slot` บน Positioner (B12) ไม่ย้าย: `wrapperClassName`, ข้อความเริ่มต้น "Select an option" ของ `SelectValue`, ค่าเริ่มต้นของตำแหน่ง, `data-anchor-hidden:invisible`

**story (จุดเริ่ม):** `Themed` ของ native-select และ `Themed`, `SoftTheme`, `EditorialTheme` ของ select ไม่ย้าย; native-select: `InvalidAndNumericSize` เขียนใหม่เป็นทดสอบ `selectClassName`, `Sizes` เขียนความกว้างใหม่, `Multiple` ใช้ `size={3}`; select: `KeyboardAndForm` ส่ง `placeholder` เองและเขียนความสูงใหม่, `CompactAndUnavailable` เขียนความสูงใหม่ (`sm` ของต้นทางกับ `lg` ของเรา) story ที่ต้องเพิ่ม: `…MatchesUpstream` สองตัว, `…SizeInEveryStyle` สองตัว

- [ ] **Step 1: native-select** ทำสูตรข้อ 1–9 กฎ `cn-native-select-size-lg` 8 ไฟล์ commit `feat: add lg, a row count, selectClassName and render to NativeSelect`
- [ ] **Step 2: select** ทำสูตรข้อ 1–9 กฎ `cn-select-trigger-size-lg`, `cn-select-empty` 8 ไฟล์ commit `feat: add lg, emptyLabel and listLabel to Select`
- [ ] **Step 3:** สูตรข้อ 10: `pnpm --filter @athene-x/ui exec vitest run src/components/native-select.stories.tsx src/components/select.stories.tsx` แล้ว `pnpm --filter @athene-x/ui exec vitest run src/examples/upstream.stories.tsx` แล้ว `pnpm check`

### Task 9: `slider`

**Files:**

- Modify: `packages/ui/src/components/slider.tsx`
- Create: `packages/ui/src/components/slider.stories.tsx`
- Modify: `packages/ui/src/styles/athene/style-<style>.css` (8 ไฟล์), `packages/ui/scripts/replicas.test.ts`, `packages/ui/scripts/style.test.ts`, `packages/ui/UPSTREAM.md`, `.oxlintrc.json`, `README.md`
- Modify (เมื่อ Step 2 พิสูจน์ได้): `docs/superpowers/specs/2026-12-11-shadcn-standard-rebuild-design.md` (หัวข้อ 6.4), `packages/ui/src/examples/a11y-exceptions.ts` (เฉพาะเมื่อ guard ชี้)

**Interfaces:**

- Consumes: `Field` ของ Task 4 (ใน story)
- Produces: ไม่มี component อื่นใช้

**สัญญา** (รายการ: `### slider`)

| prop                                 | ค่า              | ค่าเริ่มต้น   | สิ่งที่ render                                                                                              | attribute หรือ class ที่เพิ่ม                                        |
| ------------------------------------ | --------------- | --------- | ------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| `size`                               | `default`, `lg` | `default` | Control, ราง และ thumb เดิม                                                                              | `cn-slider-size-lg` บน element ที่ถือ `cn-slider` ไม่ตั้ง `data-size` |
| `valueLabel`                         | string          | ไม่มี       | ชื่อของ thumb เมื่อมีตัวเดียว และ `<valueLabel> N` เมื่อมีมากกว่าสอง                                               | `aria-label` ที่ thumb                                            |
| `minimumLabel`, `maximumLabel`       | string          | ไม่มี       | ชื่อของ thumb ทั้งสองเมื่อมีสองตัว                                                                              | `aria-label` ที่ thumb                                            |
| `getAriaLabel`, `getAriaValueText`   | ฟังก์ชัน           | ไม่มี       | ส่งต่อให้ thumb ทุกตัว                                                                                       | ไม่มี                                                             |
| (ไม่มี prop) **ข้อยกเว้น a11y ถ้าพิสูจน์ได้** |                 |           | `value` หรือ `defaultValue` เป็นตัวเลข: thumb เดียว (ต้นทางสร้างสองจาก `[min, max]`) อาร์เรย์: ของต้นทางทุกประการ | ไม่มี                                                             |

`slider.tsx` ไม่มี `"use client"` จึงห้ามมี hook `aria-label`, `aria-labelledby`, `aria-describedby` ที่ root อยู่ที่ root ตามต้นทาง ไม่เพิ่ม `role="group"` ที่ root และไม่เพิ่ม `data-slot` บน Control (B12) ไม่มีค่าเริ่มต้นของชื่อ thumb ข้อยกเว้น `label` ของ `SliderLight`, `SliderDark`, `FieldLight`, `FieldDark` จึงคาดว่ายังอยู่

**story (จุดเริ่ม):** `Themed` ไม่ย้าย; `Vertical` เขียนความสูงใหม่; `FieldLabel` กับ `Controlled` (ส่งตัวเลข) ขึ้นกับ Step 2: ถ้าตัดการแก้ ให้เปลี่ยนเป็นอาร์เรย์; `Range`, `RangeInField`, `Keyboard`, `ManyThumbs` ส่ง label เองและไม่คาด `role="group"` ที่ root story ที่ต้องเพิ่ม: `SliderMatchesUpstream` (ใช้ค่าอาร์เรย์), `SliderSizeInEveryStyle`, และถ้า Step 2 พิสูจน์ได้ `NumberValueRendersOneThumb`

- [ ] **Step 1:** ทำสูตรข้อ 1–3
- [ ] **Step 2: พิสูจน์ก่อนแก้** เขียน story บน component ที่ยังไม่แก้: `<Slider defaultValue={50} />` แล้วนับ element ที่ `role="slider"` และอ่าน `aria-valuenow` ของแต่ละตัว ถ้ามีสองตัวทั้งที่ค่ามีตัวเดียว ถือว่าพิสูจน์แล้ว: แก้เป็น thumb เดียว ระบุ **a11y fix** ใน README และ spec 6.4 และตรวจว่า `SliderLight` กับ `SliderDark` ของ example (ซึ่งส่งตัวเลขที่บรรทัด 25) ยังผ่านครบ 8 style ถ้าพิสูจน์ไม่ได้: ไม่แก้ จดในรายงาน และ story ที่ส่งตัวเลขเปลี่ยนเป็นอาร์เรย์
- [ ] **Step 3:** ทำสูตรข้อ 4–7 กฎ `cn-slider-size-lg` 8 ไฟล์ และแถว "บวกขั้น" ใน `SIZE_RULES`
- [ ] **Step 4:** ทำสูตรข้อ 8–10 commit `feat: add size and thumb labels to Slider`

### Task 10: `input-otp`

**Files:**

- Modify: `packages/ui/src/components/input-otp.tsx`
- Create: `packages/ui/src/components/input-otp.stories.tsx`
- Modify: `packages/ui/src/styles/athene/style-<style>.css` (8 ไฟล์), `packages/ui/scripts/replicas.test.ts`, `packages/ui/scripts/style.test.ts`, `packages/ui/UPSTREAM.md`, `.oxlintrc.json`, `README.md`

**Interfaces:**

- Consumes: `warnOnce` จาก `lib/warn`, `Field` ของ Task 4 (ใน story)
- Produces: ไม่มี component อื่นใช้

**สัญญา** (รายการ: `### input-otp`)

| prop            | ค่า              | ค่าเริ่มต้น   | สิ่งที่ render                                                                                   | attribute หรือ class ที่เพิ่ม                                                           |
| --------------- | --------------- | --------- | -------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `controlSize`   | `default`, `lg` | `default` | ช่องเดิม `size` ตัวเลขของ HTML ยังส่งถึง `<input>`                                                 | `cn-input-otp-control-size-lg` ที่ container (`containerClassName`) ไม่ตั้ง `data-size` |
| `codeLabel`     | string          | ไม่มี       | `aria-label` ของ `<input>` เมื่อส่ง                                                             | ไม่มี                                                                                |
| (คำเตือนตอน dev) |                 |           | `warnOnce` เมื่อมี `id` แต่ไม่มี `<label>` ชี้มา และไม่มี `aria-label`, `aria-labelledby`, `codeLabel` | ไม่มี                                                                                |

ไฟล์นี้มี `"use client"` คำเตือนจึงใช้ `useEffect` ได้ แต่ต้องไม่ดังกับ example ของต้นทาง (`input-otp`, `field`) ถ้าดังให้ตัดคำเตือน ไม่ย้าย: wrapper `<div dir="ltr">`, ค่าเริ่มต้น `pattern` ตัวเลข `inputMode` และ `autoComplete`, `maxLength` 6 พร้อมสร้างช่องเอง, `aria-hidden` ของช่อง, separator แบบ `<span aria-hidden>`

**story (จุดเริ่ม):** `Themed` ไม่ย้าย; `Entry` ส่ง `pattern={REGEXP_ONLY_DIGITS}`, `inputMode` และ `maxLength` เองและตัด `box-shadow`; `Controlled` ตัด `aria-hidden` ของช่อง; `Grouped`, `States`, `Labelled`, `IdWithoutLabelWarns` ย้าย (ส่ง children และ `maxLength` ตามต้นทาง) story ที่ต้องเพิ่ม: `InputOTPMatchesUpstream`, `InputOTPSizeInEveryStyle`, `HtmlSizeAttribute` (Review Focus 2)

- [ ] **Step 1:** ทำสูตรข้อ 1–3
- [ ] **Step 2:** ทำสูตรข้อ 4–7 กฎ `cn-input-otp-control-size-lg` 8 ไฟล์ และแถว "สูงเท่า `cn-button-size-lg`" ใน `SIZE_RULES`
- [ ] **Step 3:** ทำสูตรข้อ 8–10 commit `feat: add controlSize and codeLabel to InputOTP`

### Task 11: `calendar`

**Files:**

- Modify: `packages/ui/src/components/calendar.tsx`
- Create: `packages/ui/src/components/calendar.stories.tsx`
- Modify: `packages/ui/src/styles/athene/style-<style>.css` (8 ไฟล์), `packages/ui/scripts/replicas.test.ts`, `packages/ui/scripts/style.test.ts`, `packages/ui/UPSTREAM.md`, `.oxlintrc.json`, `README.md`

**Interfaces:**

- Consumes: `Button` กับ `buttonVariants` ของ pilot (ต้นทางใช้อยู่แล้ว)
- Produces: `export type { DateRange }` (date picker ของ M3 ใช้)

**สัญญา** (รายการ: `### calendar`)

| prop                                   | ค่า              | ค่าเริ่มต้น   | สิ่งที่ render                                                                                    | attribute หรือ class ที่เพิ่ม                                  |
| -------------------------------------- | --------------- | --------- | --------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| `size`                                 | `default`, `lg` | `default` | ปฏิทินเดิม ช่องวันใหญ่ขึ้น                                                                            | `cn-calendar-size-lg` (ตั้ง `--cell-size`) ไม่ตั้ง `data-size` |
| `previousMonthLabel`, `nextMonthLabel` | string          | ไม่มี       | ส่ง: เป็น `labels.labelPrevious` และ `labels.labelNext` ของ DayPicker โดย `labels` ที่ผู้ใช้ส่งเองชนะ | ไม่มี                                                       |
| `export type { DateRange }`            | type            |           | ไม่เปลี่ยน DOM                                                                                   | ไม่มี                                                       |

ไม่ย้าย: การตัดเลขลำดับในชื่อปุ่มวัน (B4), `navLayout="around"` เป็นค่าเริ่มต้น, การ์ดมีขอบและเงา, หน้าตาของ caption วันนี้ ช่วงวันที่ และ dropdown

**story (จุดเริ่ม):** `Themed`, `SoftTheme`, `EditorialTheme` ไม่ย้าย; `Single`, `RangeInNarrowSpace`, `Translated` เขียน assertion ความสูงและขอบของวันนี้ใหม่ (ทดสอบ `size="lg"` เทียบกับค่าของต้นทาง); `PagedNavigationBelowCaption` ส่ง `navLayout` เอง; ที่เหลือ (`ControlledWithFooter`, `RequiredSelection`, `UnavailableDays`, `WeekStartsMonday`, `RightToLeft`, `RangeLimits`) ย้าย โดย story ที่หาปุ่มวันด้วยชื่อแบบไม่มีเลขลำดับต้องใช้ชื่อของต้นทางหรือส่ง `labels.labelDayButton` เอง story ที่ต้องเพิ่ม: `CalendarMatchesUpstream`, `CalendarSizeInEveryStyle`

- [ ] **Step 1:** ทำสูตรข้อ 1–3
- [ ] **Step 2:** ทำสูตรข้อ 4–7 กฎ `cn-calendar-size-lg` 8 ไฟล์ และแถว "บวกขั้น" ใน `SIZE_RULES`
- [ ] **Step 3:** ทำสูตรข้อ 8–10 commit `feat: add size and month navigation labels to Calendar`

### Task 12: `combobox`

**Files:**

- Modify: `packages/ui/src/components/combobox.tsx`
- Create: `packages/ui/src/components/combobox.stories.tsx`
- Modify: `packages/ui/src/styles/athene/style-<style>.css` (8 ไฟล์), `packages/ui/scripts/replicas.test.ts`, `packages/ui/scripts/style.test.ts`, `packages/ui/UPSTREAM.md`, `.oxlintrc.json`, `README.md`

**Interfaces:**

- Consumes: `InputGroup` `size` ของ Task 7, `useMergedRefs` จาก `lib/refs`, `warnOnce` จาก `lib/warn`
- Produces: `ComboboxClear` กับ `ComboboxStatus` เป็น export ใหม่ (tag input ของ M3 ใช้)

**สัญญา** (รายการ: `### combobox`) ข้อความทุกตัวไม่มีค่าเริ่มต้น (B4)

| part                         | prop                                                             | สิ่งที่ render                                                                                                  | attribute หรือ class ที่เพิ่ม                            |
| ---------------------------- | ---------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| `ComboboxInput`              | `controlSize`: `default`, `lg`                                   | ส่งเป็น `size` ของ `InputGroup` `size` ตัวเลขของ HTML ยังส่งถึง `<input>`                                         | ของ `InputGroup`                                    |
| `ComboboxInput`              | `inputClassName`, `openLabel`, `clearLabel`                      | class ที่ `<input>`; ข้อความส่งต่อให้ปุ่ม trigger และปุ่มล้างข้างใน ลำดับและเงื่อนไขของปุ่มตามต้นทาง                          | ไม่มี                                                 |
| `ComboboxTrigger`            | `openLabel`                                                      | `aria-label` เมื่อส่ง คำเตือนตอน dev เมื่อ trigger ไม่มีชื่อที่เข้าถึงได้หลัง mount                                         | ไม่มี                                                 |
| `ComboboxClear` (export ใหม่) | `clearLabel`                                                     | ปุ่มล้างของต้นทาง (ฟังก์ชันภายในที่ต้นทางไม่ export) DOM เดิม `aria-label` เมื่อส่ง                                        | ไม่มี                                                 |
| `ComboboxStatus` (part ใหม่)  | `loading`, `loadingLabel`                                        | `Combobox.Status` ของ Base UI แสดง `loadingLabel` ขณะ `loading`                                             | `data-slot="combobox-status"`, `cn-combobox-status` |
| `ComboboxContent`            | `collisionPadding`, `positionMethod`, `container`, `keepMounted` | ส่งต่อให้ Positioner และ Portal ค่าเริ่มต้นของ Base UI ค่าที่ต้นทางตั้งไว้ (`sideOffset`, `align`, `alignOffset`) ไม่เปลี่ยน | ไม่มี                                                 |
| `ComboboxList`               | `listLabel`                                                      | `aria-label` ของ list เมื่อส่ง                                                                                 | ไม่มี                                                 |
| `ComboboxEmpty`              | `emptyLabel`                                                     | ข้อความเมื่อไม่มี children                                                                                       | ไม่มี                                                 |
| `ComboboxChips`              | `size`: `default`, `lg`                                          | chips เดิม                                                                                                   | `cn-combobox-chips-size-lg` ไม่ตั้ง `data-size`        |
| `ComboboxChip`               | `removeLabel`                                                    | `aria-label` ของปุ่มเอาออกเมื่อส่ง                                                                               | ไม่มี                                                 |

ไฟล์นี้มี `"use client"` จึงใช้ `useRef` กับ `useEffect` ของคำเตือนได้ คำเตือนต้องไม่ดังกับ example ของต้นทาง (ถ้าดังให้ตัด) กฎ `cn-combobox-status` คิดจาก `cn-combobox-empty` ของ style นั้นโดยไม่มีเงื่อนไขซ่อน ข้อยกเว้น `button-name` กับ `label` ของ `ComboboxLight` และ `ComboboxDark` คาดว่ายังอยู่ เพราะข้อความเป็น opt-in ไม่ย้าย: `render` ค่าเริ่มต้นของ trigger เป็น Button outline, การแสดงสองปุ่มพร้อมกัน, `collisionPadding` 8, หน้าตาของ list กับ item

**story (จุดเริ่ม):** `Themed`, `SoftTheme`, `EditorialTheme` ไม่ย้าย; `Multiple` ตัด `min-height` 32px; `Keyboard`, `Async`, `Grouped`, `ChipsKeyboard`, `TriggerButton`, `UnnamedTriggerWarns` ย้ายโดยส่ง label ทุกตัวเอง และ assertion ที่พึ่งปุ่มสองตัวพร้อมกันเขียนใหม่ตามเงื่อนไขของต้นทาง story ที่ต้องเพิ่ม: `ComboboxMatchesUpstream`, `ComboboxSizeInEveryStyle` (ทั้ง `ComboboxInput` และ `ComboboxChips`)

- [ ] **Step 1:** ทำสูตรข้อ 1–3
- [ ] **Step 2:** ทำสูตรข้อ 4–7 กฎ `cn-combobox-status`, `cn-combobox-chips-size-lg` 8 ไฟล์ และแถวใน `SIZE_RULES`
- [ ] **Step 3:** ทำสูตรข้อ 8–10 commit `feat: add labels, sizes, ComboboxClear and ComboboxStatus to Combobox`

### Task 13: ตรวจรวม ตัวเลข และส่วนสรุปของรายการ

**Files:**

- Modify: `packages/ui/scripts/test-registry.ts`, `docs/superpowers/specs/2026-12-12-m2-inventory.md`, `docs/superpowers/specs/2026-12-11-shadcn-standard-rebuild-design.md` (เฉพาะเมื่อจำนวนข้อยกเว้นใน 6.4 ยังไม่ตรง)

- [ ] **Step 1:** ขยายข้อตรวจ directive ของ `registry:test` ให้ตรวจไฟล์ที่ติดตั้งจริงของ `input`, `textarea`, `native-select`, `slider`, `button-group` ว่าไม่ขึ้นต้นด้วย `"use client"` (Review Focus 3) เขียนให้ล้มก่อนด้วยไฟล์ทดลอง แล้วให้ผ่าน
- [ ] **Step 2:** `pnpm check` ผ่าน จดเวลาของ `pnpm --filter @athene-x/ui exec vitest run` กับจำนวน story test และ node test เทียบกับก่อนแผนนี้ (1672 story test, 181 node test, 83 วินาที) ถ้า Task 1 Step 8 ตั้งตัวแปร `ATHENE_AUDIT_EXCEPTIONS` ให้รันครบ 8 style อีกรอบพร้อมตัวแปรนั้น
- [ ] **Step 3:** `REGISTRY_URL=https://athene-x.github.io/ui/r pnpm --filter @athene-x/ui registry:build` สำเร็จ แล้ว `pnpm --filter @athene-x/ui registry:test` ทุกข้อ PASS (ก่อนแผนนี้ 80)
- [ ] **Step 4:** `pnpm --filter @athene-x/ui upstream:compare` ทั้ง 8 style: ไฟล์ที่แผนนี้แก้และ 4 ตัวนำร่องเป็น known ที่เหลือ equal ไม่มี differing
- [ ] **Step 5: แก้ส่วนสรุปของรายการ** ให้ตรงกับที่ทำจริง: แถว form ของตาราง "ตัวเลขหลัก" และ "ชื่อ `cn-*` ใหม่" (27 เป็นจำนวนจริง พร้อมยอดรวม), แถว form ของตาราง story (จำนวนที่ย้ายจริงจากตารางในรายงานของทุก task), ข้อ 1, 2, 3, 7, 8, 11 ของ "การตัดสินใจของผู้ดูแล" เติมว่า M2b ใช้ค่าตั้งต้นใด (ยังรอเจ้าของงานยืนยัน), ตารางเปลี่ยนชื่อของ form ให้ใช้ชื่อค่าของแผนนี้ และหัวข้อ "ยกไปแผนถัดไป" (ลบข้อที่ปิดแล้ว เติมสิ่งที่แผนนี้ทิ้งไว้)
- [ ] **Step 6: รายงานให้เจ้าของงาน** commit `docs: bring the M2 inventory in line with the form group as built` แล้วรายงาน:
  - เวลาและจำนวน story test ก่อนและหลัง ต่อ task
  - จำนวนชื่อ `cn-*` และกฎที่เพิ่มจริง เทียบกับ 20 ชื่อของแผนและ 27 ของรายการ
  - ตารางค่าตั้งต้นชั่วคราว B1–B13 พร้อมผลของ spike เพื่อให้ยืนยันหรือกลับ โดยเฉพาะ B3 (ไม่มี `xl`) และข้อยกเว้น a11y ที่เพิ่ม (Checkbox และ Slider ถ้าพิสูจน์ได้)
  - story ของ legacy ที่ไม่ย้าย ต่อ component พร้อมเหตุผล
  - ข้อยกเว้น a11y ของ example ที่ถูกลบหรือยังอยู่ ต่อ style

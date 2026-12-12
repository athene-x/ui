# M2: รายการสิ่งที่เราเพิ่มของ component ที่เหลือ

เอกสารนี้ประเมินงานที่เหลือของ M2 หลัง pilot 4 ตัว (Button, Badge, AlertDialog, Dialog) ว่า component อีก 60 ตัวต้องเพิ่มอะไรกลับบนโค้ดของต้นทาง เพื่อให้ผู้ดูแลใช้ขนาดงานและจัดลำดับแผนถัดไป แบ่งเป็นกลุ่ม หนึ่งหัวข้อระดับ 2 ต่อกลุ่ม แล้วหนึ่งหัวข้อระดับ 3 ต่อ component ที่มี 11 บรรทัดเท่ากันทุกตัว ไม่มีการแก้โค้ด

ทุกบรรทัดมาจากการอ่านไฟล์หรือรันคำสั่ง ไม่ได้มาจากความจำ: "legacy" คือ `packages/ui/legacy/components/<name>.tsx`, "src" คือ `packages/ui/src/components/<name>.tsx` (เท่ากับต้นทาง), จำนวนบรรทัดมาจาก `wc -l`, story นับจาก `export const` และ play นับจาก `play:` ในไฟล์ `<name>.stories.tsx` ของ legacy (story ที่เขียนเป็น `{ ...Themed }` ไม่มี `play:` ของตัวเองจึงไม่นับเป็น play), directive อ่านจากบรรทัดแรกของไฟล์ src, ผู้ใช้ใน src มาจากการ grep import ใน `src/components` และ `src/examples` (example เขียนโดยตัดท้าย `-example`) และชื่อ `cn-*` ที่คาดตั้งตามแบบของ pilot คือ `cn-<component>-<prop>-<value>` งาน S, M, L เทียบกับ pilot: Badge เป็น S, Button และ AlertDialog เป็น M, Dialog เป็น L จำนวนชื่อ `cn-*` ที่คาดนับเฉพาะกฎที่หน้าตาต่างกันตาม style (ตามกติกา class ที่เหมือนกันทุก style อยู่ใน component ไม่นับ) และมีหมายเหตุที่ชื่อซึ่งอาจย้ายไปอยู่ใน component ข้อสังเกตที่ใช้กับหลาย component: ขนาดของต้นทางแน่นกว่าของเดิมหนึ่งขั้นในหลายตัว (เช่น `h-8` ของ input ต้นทางเท่ากับ `sm` ของเดิม และ `size-4` ของ checkbox กับ radio เท่ากับ `sm` ของเดิม) ค่าของ `size` ที่จะเปิดจึงต้องตัดสินใจว่าจะแมปค่าเดิมไปที่ไหน ชื่อ `controlSize` ที่เสนอในบางรายการไม่ใช่ชื่อที่ pilot ตกลงไว้ ที่ไม่แน่ใจเขียนว่า `ไม่แน่ใจ:` พร้อมเหตุผลบนบรรทัดนั้น

## form

### button-group

- ขนาด: legacy 98 / src 87 · story 7 / play 5 · งาน S (เพิ่ม `render` กับ `decorative` ไม่มี part ใหม่ ไม่มีกฎ `cn-*` ใหม่)
- ชื่อซ้ำกับต้นทางแต่ความหมายต่าง: ไม่มี (`orientation` มีสองค่าเดียวกัน ความหมายเดียวกัน) · หมายเหตุ: ของเดิมส่ง `decorative` (ค่าเริ่มต้น `true`) ให้ `ButtonGroupSeparator` แต่ `src/components/separator.tsx` ยังไม่มี prop `decorative` จึงต้องดูผลของ separator ใน Task 12 ก่อน
- เพิ่ม: `render` บน `ButtonGroup` (ต้นทางมี `render` เฉพาะ `ButtonGroupText`); `decorative` บน `ButtonGroupSeparator` (ขึ้นกับ separator); export ครบเท่าต้นทาง 4 ตัว (`ButtonGroup`, `ButtonGroupSeparator`, `ButtonGroupText`, `buttonGroupVariants`) ไม่มี part ใหม่ ของเดิม `buttonGroupVariants` เป็นฟังก์ชัน ต้นทางเป็น `cva` ให้ใช้ของต้นทาง
- หน้าตาเริ่มต้นที่ของเดิมต่างจากต้นทาง (ไม่ย้าย): ต่อขอบด้วย margin ติดลบ `-ms-(--control-border-width)` และข้ามลูกที่ `hidden`, `[type=hidden]`, `aria-hidden=true`, `.sr-only` (ต้นทางใช้ `border-l-0` และนับลูกทุกตัวที่มี `data-slot`); `inline-flex rounded-md shadow-(--control-shadow)` และ `[&>*]:shadow-none`; `ButtonGroupText` ใช้ `min-h-9 rounded-md border bg-muted px-3 text-sm/snug` และตัดบรรทัดยาว (ต้นทางใช้ `cn-button-group-text`); separator `z-1 bg-input`
- ชื่อ cn-* ใหม่: ไม่มี (0) · ชื่อของต้นทางที่อาจต้องทับ: ไม่มี (ต้นทางมี `cn-button-group`, `cn-button-group-orientation-horizontal`, `cn-button-group-orientation-vertical`, `cn-button-group-text`, `cn-button-group-separator` และสองชื่อ `-ui-sdk` ที่ไฟล์ src ไม่ได้ใช้)
- ไอคอนที่เราเพิ่ม: ไม่มี (legacy ไม่ import ไอคอน)
- พฤติกรรมและ a11y ที่ story ของเดิมทดสอบ: Keyboard (tab ข้ามไปปุ่มถัดไป, Enter, ปุ่ม focus ได้ `z-index` 10, ปุ่ม disabled); Vertical (`render` เป็น `<section>`, `flex-direction: column`, tab ตามลำดับ); NarrowAndTranslated (กว้าง 160 ไม่ล้น, พิมพ์ใน input แล้ว tab ไปปุ่ม); HiddenChildren (ลูกที่ซ่อนไม่นับในการต่อขอบ, `data-orientation` ของ group และ separator, separator `decorative` ไม่อยู่ใน role)
- lib และ hook ที่ใช้: `renderElement` จาก `lib/render` สำหรับ `render` (ไม่มี hook); ต้นทางเรียก `useRender` ใน `ButtonGroupText` อยู่แล้ว
- directive: ต้นทาง ไม่มี `"use client"` · สิ่งที่เราเพิ่มต้องใช้ hook: ไม่ (`renderElement` เป็นแค่ clone) · ต้องมี `button-group-client.tsx`: ไม่ (P14)
- ผู้ใช้ใน src: component ไม่มี · example button-group, input-group
- story ที่ไม่ย้าย: Themed, SoftTheme, EditorialTheme (ใช้ `documentTheme` และ token `--control-border-width`, `--control-shadow`); HiddenChildren (กฎข้ามลูกที่ซ่อนไม่มีในต้นทางและเปลี่ยนการต่อขอบของ DOM ต้นทางโดยไม่มี prop ใหม่ ต้องตัดสินก่อน); Keyboard, Vertical, NarrowAndTranslated ย้ายได้แต่ assertion ของ margin `-1px` ต้องเขียนใหม่ตามวิธีต่อขอบของต้นทาง

### calendar

- ขนาด: legacy 220 / src 245 · story 13 / play 11 · งาน M (prop `size` กับ label สองตัว และข้อความของปุ่มวัน; หน้าตาเดิมต่างจากต้นทางมาก แต่ไม่ย้าย)
- ชื่อซ้ำกับต้นทางแต่ความหมายต่าง: ไม่มี (`buttonVariant`, `showOutsideDays`, `captionLayout` ความหมายเดียวกัน)
- เพิ่ม: `size` (`sm`, `default`) บน `Calendar`; `previousMonthLabel`, `nextMonthLabel` (ส่งเข้า `labels.labelPrevious`, `labels.labelNext` ของ DayPicker); ข้อความของปุ่มวันตัดเลขลำดับภาษาอังกฤษ ("1st" เป็น "1") เมื่อ locale ขึ้นต้นด้วย `en` และผู้ใช้ไม่ส่ง `labels.labelDayButton` (เปลี่ยน accessible name ของต้นทางโดยไม่มี prop ต้องเป็นข้อยกเว้น a11y หรือทำเป็น opt-in); `export type { DateRange }` จาก react-day-picker; `Calendar` กับ `CalendarDayButton` มีทั้งสองใน src แล้ว ไม่มี part ใหม่
- หน้าตาเริ่มต้นที่ของเดิมต่างจากต้นทาง (ไม่ย้าย): การ์ด `rounded-lg border bg-card p-6 shadow-(--surface-shadow)` (ต้นทาง `p-2` `bg-background` ไม่มีขอบ); วัน 36px ผ่าน `--calendar-day` (ต้นทาง `--cell-size` เท่า spacing 7); `navLayout="around"` เป็นค่าเริ่มต้น (react-day-picker ไม่มีค่าเริ่มต้น: `navLayout?: "around" | "after" | undefined`) ทำให้ปุ่มเลื่อนเดือนอยู่ข้างหัวเดือน; caption `text-base font-semibold`; วันนี้ใช้ขอบ `border-ring/60`; ช่วงวันที่ใช้ `rounded-e-none`/`rounded-s-none` บน DayButton; dropdown เป็นกล่องมีขอบ `shadow-(--control-shadow)`
- ชื่อ cn-* ใหม่: `cn-calendar-size-sm` (1) · ชื่อของต้นทางที่อาจต้องทับ: `cn-calendar` (ตั้ง `p-2`, `--cell-size` เท่า spacing 7 = 28px); ไม่แน่ใจ: ทั้ง `sm` (32px) และ `default` (36px) ของเดิมใหญ่กว่าต้นทาง จึงต้องตัดสินว่าค่า `sm` จะหมายถึงขนาดไหน
- ไอคอนที่เราเพิ่ม: IconChevronLeft, IconChevronRight, IconChevronDown มีชุด `IconPlaceholder` ครบ 5 library ใน `upstream/base/ui/calendar.tsx` แล้ว; IconChevronUp ต้นทางใน calendar ไม่มี (case `up` ตกไปที่ down) ชุดของ IconChevronUp มีอยู่ใน `accordion.tsx` และ `select.tsx` ของต้นทาง
- พฤติกรรมและ a11y ที่ story ของเดิมทดสอบ: Single (ปุ่มเดือนก่อนหน้าและถัดไป `aria-disabled` ที่ขอบช่วงที่อนุญาต, วันที่ disabled, คลิกและ ArrowRight+Enter เลือกวัน, `aria-selected`); RangeInNarrowSpace (เลือกช่วง, กลางช่วง `aria-selected`, ไม่ล้นความกว้าง, week number `rowheader`); Translated (ชื่อ grid เป็นเดือนภาษาไทย, เลือกเดือนจาก dropdown, ปุ่มถัดไป); ControlledWithFooter (footer `role=status`, เลือกและยกเลิกเลือก); RequiredSelection (คลิกวันที่เลือกแล้วไม่ยกเลิก); UnavailableDays (`disabled` ด้วยวันในสัปดาห์และก่อนวันที่ 3 เป็น `toBeDisabled`, `hidden` ซ่อนวัน, ArrowRight สี่ครั้งย้าย focus); WeekStartsMonday (`weekStartsOn={1}` หัวคอลัมน์ Mo ถึง Su); PagedNavigationBelowCaption (`navLayout="after"` ปุ่มอยู่ใต้หัวเดือน); RightToLeft (`dir="rtl"` locale `ar`, ปุ่มกลับด้าน); RangeLimits (`max={5}` จำกัดความยาวช่วง, `disabled` วันที่ 20)
- lib และ hook ที่ใช้: ไม่ใช้ lib ของเรา; ใช้ `labelDayButton`, `getDefaultClassNames` ของ react-day-picker; ไม่มี hook ใหม่ (ต้นทางมี `useRef`/`useEffect` ใน `CalendarDayButton` อยู่แล้ว)
- directive: ต้นทาง มี `"use client"` · สิ่งที่เราเพิ่มต้องใช้ hook: ไม่ · ต้องมี `calendar-client.tsx`: ไม่ (P14)
- ผู้ใช้ใน src: component ไม่มี · example calendar
- story ที่ไม่ย้าย: Themed, SoftTheme, EditorialTheme (token ธีม); Single, RangeInNarrowSpace, Translated ย้ายได้แต่ assertion ความสูง 36px/32px และ `borderTopStyle` ของวันนี้เป็นหน้าตาเดิม ต้องเขียนใหม่ให้ทดสอบเฉพาะ `size="sm"` เทียบกับค่าเริ่มต้นของต้นทาง

### checkbox

- ขนาด: legacy 48 / src 34 · story 6 / play 6 · งาน S (prop `size` สามค่า กับไอคอน indeterminate)
- ชื่อซ้ำกับต้นทางแต่ความหมายต่าง: ไม่มี (ต้นทางไม่มี `size`; ของเดิมไม่มีค่าที่ชนกัน)
- เพิ่ม: `size` (`sm`, `default`, `lg`; ต้นทาง `cn-checkbox` เป็น `size-4` เท่า `sm` ของเดิม ส่วน `default` 20px และ `lg` 24px ใหญ่กว่า จึงต้องตัดสินการแมปค่า); ไอคอน minus เมื่อ `indeterminate` (ต้นทางใส่ไอคอน check อย่างเดียวใน `CheckboxPrimitive.Indicator` จึงเปลี่ยน DOM ของต้นทางเมื่อใช้ `indeterminate` ต้องตัดสินว่าเป็นข้อยกเว้น a11y หรือเปิดด้วย prop); ไม่มี part หรือ export ใหม่
- หน้าตาเริ่มต้นที่ของเดิมต่างจากต้นทาง (ไม่ย้าย): `size-5` เป็นค่าเริ่มต้น (ต้นทาง `size-4`) และกรอบ `rounded-sm border-(length:--control-border-width) shadow-(--control-shadow)`; สีของ checked/indeterminate ด้วย `data-checked:bg-primary`; ไอคอน `[&>svg]:size-3.5`; ต้นทางตั้งสีผ่าน `cn-checkbox` และ `cn-checkbox-aria`; `data-size` ที่ของเดิมใส่บน root ไม่ย้าย (ต้นทางไม่มี prop `size` จึงห้ามเพิ่ม `data-size`)
- ชื่อ cn-* ใหม่: คาด 2 ชื่อสำหรับขนาดที่ใหญ่กว่าต้นทางสองขั้น (ชื่อค่าขึ้นกับการตัดสินข้างบน เช่น `cn-checkbox-size-lg`) (2) · ชื่อของต้นทางที่อาจต้องทับ: `cn-checkbox` (`size-4`), `cn-checkbox-indicator` (`[&>svg]:size-3.5`)
- ไอคอนที่เราเพิ่ม: IconCheck มีชุดครบ 5 library ใน `upstream/base/ui/checkbox.tsx` แล้ว; IconMinus มีชุดครบ 5 library ใน `upstream/base/ui/input-otp.tsx` (ใช้ซ้ำชุดนั้นได้) แต่ต้นทาง checkbox ไม่ใช้
- พฤติกรรมและ a11y ที่ story ของเดิมทดสอบ: FormControl (ส่งค่าในฟอร์ม, Space สลับ, คลิก label); Mixed (`aria-checked="mixed"`, สลับไอคอน check/minus, คลิกแล้วเป็น checked); DisabledAndReadOnly (`aria-disabled`, readOnly รับ focus แต่ Space ไม่เปลี่ยน); Callbacks (`onCheckedChange` เรียกตามลำดับ, disabled ไม่เรียก); Invalid (`aria-invalid`, `aria-required`, `aria-describedby`, ล้าง invalid เมื่อติ๊ก)
- lib และ hook ที่ใช้: ไม่มี (ไม่ใช้ `render`, refs, warn)
- directive: ต้นทาง มี `"use client"` · สิ่งที่เราเพิ่มต้องใช้ hook: ไม่ · ต้องมี `checkbox-client.tsx`: ไม่ (P14)
- ผู้ใช้ใน src: component ไม่มี · example checkbox, dialog, field, label
- story ที่ไม่ย้าย: Themed (ใช้ `data-theme`, ขนาด px และ `border-width` ของ token ธีม); Callbacks ย้ายได้แต่ต้องตัด assertion `data-size="default"` (ห้ามเพิ่ม `data-size`)

### combobox

- ขนาด: legacy 449 / src 323 · story 10 / play 8 · งาน L (ใหญ่ที่สุดในกลุ่ม: part ใหม่, label ห้าตัว, คำเตือนตอน dev ที่ใช้ ref และ effect, ลำดับและเงื่อนไข render ปุ่มใน `ComboboxInput` ต่างจากต้นทาง)
- ชื่อซ้ำกับต้นทางแต่ความหมายต่าง: `size` บน `ComboboxInput` | ต้นทาง: `size` ของ `<input>` ที่ส่งผ่าน `ComboboxPrimitive.Input.Props` (ตัวเลข จำนวนตัวอักษร) | ของเดิม: `sm`/`default`/`lg` ความสูงของ group (ตัดตัวเลขทิ้งด้วย `Omit<..., "size">`) | ชื่อใหม่ที่เสนอ `controlSize` (ชุดเดียวกับ `input`, `input-otp`) หรือใช้ของต้นทาง
- เพิ่ม: part และ export ใหม่ `ComboboxClear` (ต้นทางมี `ComboboxClear` เป็นฟังก์ชันภายในแต่ไม่ export) และ `ComboboxStatus` (`loading`, `loadingLabel` ค่าเดิม "Loading options"); `ComboboxTrigger` `openLabel` (ค่าเดิม "Show options") ตั้ง `aria-label` เมื่อไม่มี children และเตือนตอน dev เมื่อมีข้อความแต่ไม่มีชื่อ (aria-label ที่เพิ่มเองเปลี่ยน DOM ของต้นทาง ต้องเป็นข้อยกเว้น a11y หรือทำเมื่อส่ง prop); `ComboboxClear` `clearLabel` (ค่าเดิม "Clear selection"); `ComboboxInput` `inputClassName`, `openLabel`, `clearLabel`, `size`; `ComboboxContent` `collisionPadding`, `positionMethod`, `container`, `keepMounted`; `ComboboxList` `listLabel` (ค่าเดิม "Options" เป็น `aria-label`); `ComboboxEmpty` `emptyLabel` (ค่าเดิม "No options found" ต้นทางไม่มีข้อความเริ่มต้น); `ComboboxChips` `size` (`sm`, `default`, `lg`); `ComboboxChip` `removeLabel` (ค่าเดิม "Remove selection"; `showRemove` ต้นทางมีอยู่แล้ว)
- หน้าตาเริ่มต้นที่ของเดิมต่างจากต้นทาง (ไม่ย้าย): `ComboboxTrigger` ใช้ `Button variant="outline"` เป็น `render` ค่าเริ่มต้น (ต้นทางไม่มี `render`); `ComboboxContent` ตำแหน่งเท่าต้นทาง (`sideOffset` 6, `align="start"`) แต่ใส่ `collisionPadding` 8 และใช้ token `--surface-border-width`, `--popup-shadow`; `ComboboxInput` ของต้นทาง render addon ท้ายเสมอ โดยปุ่ม trigger มาก่อนและปุ่มล้างซ่อน trigger ผ่าน `group-has-data-[slot=combobox-clear]/input-group:hidden` ส่วนของเดิม render addon เมื่อมีปุ่มอย่างน้อยหนึ่งตัวและแสดงสองปุ่มพร้อมกัน (`className` ของ `ComboboxInput` ลงที่ group ทั้งสองฝั่ง ไม่ชนกัน); `ComboboxList` `max-h-72 p-1`; รายการ `grid grid-cols-[minmax(0,1fr)_1rem] gap-2 min-h-8` (ต้นทางใช้ `cn-combobox-item` และ indicator); chips `min-h-9` และใช้ `--control-border-width`; ต้นทางตั้ง `data-chips` และ `min-w-[calc(var(--anchor-width)+--spacing(7))]` บน content ของเดิมไม่มี
- ชื่อ cn-* ใหม่: `cn-combobox-status`, `cn-combobox-chips-size-sm`, `cn-combobox-chips-size-lg` (3) · ชื่อของต้นทางที่อาจต้องทับ: `cn-combobox-chips` (`min-h-8`), `cn-combobox-empty` (`hidden` และแสดงเมื่อ content ว่าง), `cn-combobox-list` (`max-h` ตามช่องที่เหลือ)
- ไอคอนที่เราเพิ่ม: IconCheck, IconChevronDown, IconX มีชุด `IconPlaceholder` ครบ 5 library ใน `upstream/base/ui/combobox.tsx` แล้ว (ไม่ต้องเพิ่มชุดใหม่)
- พฤติกรรมและ a11y ที่ story ของเดิมทดสอบ: Keyboard (tab เข้า input, พิมพ์กรอง, Enter เลือก, ปุ่มล้าง, ข้อความ empty เป็น `role=status`, Escape คืน focus); Multiple (chips, `min-height` 32px, เลือกและเอาออก); Async (โหลดแล้วเห็น `loadingLabel`, ไม่เห็น empty ระหว่างโหลด, ชื่อปุ่มเป็นภาษาไทยผ่าน `openLabel`); Grouped (`aria-expanded`, `aria-activedescendant`, `data-slot` ของ group, ArrowDown ไป item); ChipsKeyboard (Backspace ลบ chip ล่าสุด, ArrowLeft โฟกัส chip, Delete ลบ, focus กลับ input); TriggerButton (trigger มีข้อความ, `aria-expanded`, ช่องค้นหาในรายการได้ focus, ArrowDown+Enter เลือกแล้ว focus กลับ trigger); UnnamedTriggerWarns (เตือนเมื่อ trigger มีข้อความแต่ไม่มีชื่อ)
- lib และ hook ที่ใช้: `useMergedRefs` (`lib/refs`), `warnOnce` (`lib/warn`), `useRef` และ `useEffect` (ตรวจชื่อของ trigger หลัง mount)
- directive: ต้นทาง มี `"use client"` · สิ่งที่เราเพิ่มต้องใช้ hook: ใช่ · ต้องมี `combobox-client.tsx`: ไม่ (P14 บังคับเฉพาะไฟล์ที่ต้นทางไม่มี directive)
- ผู้ใช้ใน src: component ไม่มี · example combobox
- story ที่ไม่ย้าย: Themed, SoftTheme, EditorialTheme (token ธีม); Multiple ย้ายได้แต่ต้องตัด assertion `min-height` 32px ซึ่งเป็นหน้าตาเดิม

### field

- ขนาด: legacy 266 / src 224 · story 10 / play 8 · งาน L (ของเดิมสร้างบน Base UI Field/Fieldset ส่วนต้นทางเป็น `<div>` และ `<fieldset>` ธรรมดา การเชื่อม label, description, error กับ control ต้องเพิ่มโดยไม่เปลี่ยน DOM ของต้นทาง)
- ชื่อซ้ำกับต้นทางแต่ความหมายต่าง: `data-slot` ของ `FieldTitle` | ต้นทาง: `"field-label"` | ของเดิม: `"field-title"` | ใช้ของต้นทาง; นอกจากนั้น `FieldLegend` `variant` (`legend`, `label`), `Field` `orientation` (`vertical`, `horizontal`, `responsive`) และ `FieldError` `errors` ความหมายเดียวกัน
- เพิ่ม: part และ export ใหม่ `FieldItem` (`Field.Item` ของ Base UI ให้ FieldLabel ตั้งชื่อตัวเลือกใน CheckboxGroup/RadioGroup) และ `FieldText` (`data-slot="field-text"` อธิบาย FieldSet โดยไม่ผูกกับ control); `FieldContent` `render`; `FieldLabel` `nativeLabel` (ค่าเริ่มต้น `true`, `render` เป็น `<Label />`); `FieldError` `match`; `FieldSet` และ `Field` รับ prop ของ Base UI (`Field.Root`: `disabled`, `name`, `validate`, `invalid`, `validationMode` ฯลฯ ไล่จาก `FieldRoot.d.ts`) ซึ่งต้องทำโดยไม่เปลี่ยน `role="group"` ของ `Field` ต้นทาง (ไม่แน่ใจ: ไม่ได้ทดสอบ DOM ที่ Base UI `Field.Root` render; ใน `FieldRoot.js` ไม่พบ `role` จึงอาจต้องเป็น part ใหม่หรือ opt-in แทนการแทนที่ `Field`)
- หน้าตาเริ่มต้นที่ของเดิมต่างจากต้นทาง (ไม่ย้าย): `FieldSeparator` สองเส้นข้างข้อความ (ต้นทางเส้นเดียวกลางข้อความ `bg-background` และตั้ง `data-content`); `FieldError` ตัดข้อความซ้ำด้วย `trim()` และ list `ps-5` (ต้นทาง `ml-4`); `FieldLabel` ใช้ `font-(weight:--control-font-weight)`; `FieldSet` `gap-4 data-disabled:text-muted-foreground`; `FieldGroup` `min-w-0 gap-4`; `FieldDescription` ใช้ `text-sm/relaxed text-muted-foreground`
- ชื่อ cn-* ใหม่: `cn-field-item`, `cn-field-text` (2) · ชื่อของต้นทางที่อาจต้องทับ: ไม่มี (`FieldText` ใช้ตัวเดียวกับ `cn-field-description` ได้ถ้าเลือก)
- ไอคอนที่เราเพิ่ม: ไม่มี (legacy ไม่ import ไอคอน)
- พฤติกรรมและ a11y ที่ story ของเดิมทดสอบ: Validation (คลิก label โฟกัส input, `aria-describedby`, `aria-invalid` เมื่อ blur, error หายเมื่อแก้); ExternalErrors (`errors` สองข้อความเป็น list, `role=alert` เดียว, FormData); Responsive (stack ที่แคบ, row ที่กว้าง, ไม่ล้น); ErrorMessages (ข้อความเดียวไม่เป็น list, `children` ชนะ `errors`); DisabledFieldSet (fieldset disabled ส่งต่อไป control, label เป็น `span`, Tab ข้าม); RadioGroupItems (`FieldSet render={<RadioGroup />}` กับ `FieldItem`: radio ได้ `aria-invalid` และคำอธิบาย "Pick a priority." แล้วเลือก High ได้); SectionText (`FieldText` กับ `aria-describedby`)
- lib และ hook ที่ใช้: `renderPart` (`lib/render`) สำหรับ `FieldContent`; `Field`, `Fieldset` primitive ของ Base UI; ต้นทางใช้ `useMemo` ใน `FieldError`
- directive: ต้นทาง มี `"use client"` · สิ่งที่เราเพิ่มต้องใช้ hook: ไม่ · ต้องมี `field-client.tsx`: ไม่ (P14)
- ผู้ใช้ใน src: component ไม่มี · example button-group, calendar, card, checkbox, collapsible, combobox, dialog, field, input, input-group, input-otp, label, native-select, pagination, popover, radio-group, select, sheet, sidebar-floating, spinner, switch, textarea, toggle-group (มากที่สุดในกลุ่ม ทุกตัวต้อง render เหมือนต้นทาง)
- story ที่ไม่ย้าย: Themed, SoftTheme, EditorialTheme (token ธีม); Validation และ ExternalErrors มี assertion ความสูง 36px และ `fontSize` 14px ของ control (หน้าตาเดิม) ต้องเขียนใหม่; ทั้งชุด Validation, ExternalErrors, ErrorMessages, DisabledFieldSet, RadioGroupItems ย้ายได้เมื่อมีทางเชื่อม Base UI Field ที่ไม่เปลี่ยน DOM ต้นทางเท่านั้น

### input

- ขนาด: legacy 35 / src 19 · story 6 / play 6 · งาน S (prop เดียว สองกฎ)
- ชื่อซ้ำกับต้นทางแต่ความหมายต่าง: `size` | ต้นทาง: `size` ของ `<input>` ตัวเลข (จำนวนตัวอักษรที่เห็น) ผ่าน `React.ComponentProps<"input">` | ของเดิม: `sm`/`default`/`lg` ความสูงและ padding (ตัวเลขยังส่งต่อเป็น `size` ของ input) | ชื่อใหม่ที่เสนอ `controlSize` (`sm`, `lg`) หรือใช้ของต้นทางและตัดคีย์เวิร์ดทิ้ง
- เพิ่ม: คีย์เวิร์ดความสูงภายใต้ชื่อใหม่ข้างบน (ต้นทาง `cn-input` เป็น `h-8 px-2.5` เท่า `sm` ของเดิม ส่วน `default` `h-9` และ `lg` `h-10` ใหญ่กว่า จึงต้องตัดสินการแมปค่า); ไม่มี part หรือ export ใหม่
- หน้าตาเริ่มต้นที่ของเดิมต่างจากต้นทาง (ไม่ย้าย): `h-9 px-3 text-sm/relaxed` (ต้นทาง `cn-input` เป็น `h-8 px-2.5 text-base md:text-sm`); `border-(length:--control-border-width)` และ `shadow-(--control-shadow)`; `readonly` พื้น `bg-muted/50` และ disabled `bg-muted`; `file:me-2`
- ชื่อ cn-* ใหม่: คาด 2 ชื่อสำหรับขนาดที่ใหญ่กว่าต้นทางสองขั้น (ตั้งตามชื่อ prop ที่เสนอ เช่น `cn-input-control-size-lg`; ชื่อค่าขึ้นกับการตัดสิน) (2) · ชื่อของต้นทางที่อาจต้องทับ: `cn-input` (`h-8 px-2.5`)
- ไอคอนที่เราเพิ่ม: ไม่มี
- พฤติกรรมและ a11y ที่ story ของเดิมทดสอบ: Sizes (ความสูง 32, 36, 40 และเลขส่งต่อเป็น attribute `size`); Controlled (tab, พิมพ์, ค่าตรงกับ state); UncontrolledInForm (`data-slot`, ฟอนต์จาก className, ความกว้าง, `onValueChange`, Enter ส่งฟอร์ม, `required` เป็น invalid); States (`aria-invalid`, `aria-describedby`, readOnly พิมพ์ไม่ได้, disabled `not-allowed`); FileInput (อัปโหลดไฟล์)
- lib และ hook ที่ใช้: ไม่มี
- directive: ต้นทาง ไม่มี `"use client"` · สิ่งที่เราเพิ่มต้องใช้ hook: ไม่ · ต้องมี `input-client.tsx`: ไม่ (P14)
- ผู้ใช้ใน src: component input-group, sidebar (และ `button.stories`, `dialog.stories`) · example button-group, card, collapsible, combobox, dialog, field, input, input-group, label, popover, select, sheet, table, tabs, toggle-group
- story ที่ไม่ย้าย: Themed (token ธีม); Sizes ย้ายได้เฉพาะส่วนคีย์เวิร์ดที่เพิ่ม และ assertion เลข 32/36/40 ต้องเขียนใหม่ตามค่าของต้นทาง

### input-group

- ขนาด: legacy 142 / src 149 · story 7 / play 5 · งาน M (prop `size`, `render` สองจุด, `htmlFor`; ต้นทางตั้งความสูงตายตัวใน `cn-input-group`)
- ชื่อซ้ำกับต้นทางแต่ความหมายต่าง: ไม่มี (`align` ของ `InputGroupAddon` มีสี่ค่าเดียวกัน `InputGroupButton` ค่าเริ่มต้น `size="xs"` `variant="ghost"` `type="button"` เหมือนกัน)
- เพิ่ม: `size` (`sm`, `default`, `lg`) บน `InputGroup` (ต้นทางไม่มี); `render` บน `InputGroup` และ `InputGroupAddon`; `InputGroupAddon` `htmlFor` (เปลี่ยน add-on ที่ไม่ใช่ปุ่มเป็น `<label>` ผูกกับ control; ต้นทางให้คลิก add-on แล้ว focus `input` ผ่าน `onClick` ซึ่งเจอแต่ `input` ไม่เจอ `textarea`); `data-slot="input-group-text"` บน `InputGroupText` (ต้นทางไม่มี `data-slot` บน element นี้); ไม่มี part ใหม่ export ครบ 6 ตัวเท่าต้นทาง
- หน้าตาเริ่มต้นที่ของเดิมต่างจากต้นทาง (ไม่ย้าย): จัดวางด้วย `grid grid-cols-[auto_minmax(0,1fr)_auto]` และ addon ใช้ `col-start`/`row-start` (ต้นทาง `flex` กับ `order-first`/`order-last`); ความสูงจาก `--input-group-height` ผ่าน `size` (ต้นทาง `h-8`); `shadow-(--control-shadow)` และ `border-(length:--control-border-width)`; `InputGroupInput` ใช้ `min-h-[calc(...)]`
- ชื่อ cn-* ใหม่: `cn-input-group-size-sm`, `cn-input-group-size-lg` (2) · ชื่อของต้นทางที่อาจต้องทับ: `cn-input-group` (`h-8` และ `has-[>[data-align=...]]:h-auto`), `cn-input-group-input`
- ไอคอนที่เราเพิ่ม: ไม่มี
- พฤติกรรมและ a11y ที่ story ของเดิมทดสอบ: Search (คลิก addon โฟกัส input, ปุ่มล้างเปิดเมื่อมีข้อความ, Enter ล้างแล้วคืน focus); BlockAccessories (addon บนและล่าง, textarea, ไม่ล้น); InvalidAndDisabled (`aria-invalid` และ disabled ทั้ง group, ความสูงตาม `size`); RenderProp (`render` เป็น `<fieldset>`, addon เป็น `<span>`, `htmlFor` ที่ไม่ใส่ไม่ focus control)
- lib และ hook ที่ใช้: `renderPart` (`lib/render`); ไม่มี hook
- directive: ต้นทาง มี `"use client"` · สิ่งที่เราเพิ่มต้องใช้ hook: ไม่ · ต้องมี `input-group-client.tsx`: ไม่ (P14)
- ผู้ใช้ใน src: component combobox, command · example button-group, calendar, combobox, dialog, empty, input-group, kbd, spinner
- story ที่ไม่ย้าย: Themed, SoftTheme, EditorialTheme (token ธีม); RenderProp ต้องตัด assertion `data-size="default"` (ห้ามเพิ่ม `data-size`) และ `display: grid`; Search, InvalidAndDisabled มี assertion ความสูง 36/32/40 ที่ต้องเขียนใหม่

### input-otp

- ขนาด: legacy 162 / src 92 · story 7 / play 7 · งาน M (label, คำเตือนตอน dev, `size`, ค่าเริ่มต้นของชุดตัวอักษร)
- ชื่อซ้ำกับต้นทางแต่ความหมายต่าง: `size` | ต้นทาง: `size` ของ `<input>` ตัวเลข (ผ่าน `OTPInputProps` ซึ่งต่อจาก `InputHTMLAttributes`) | ของเดิม: `sm`/`default` ขนาดช่อง (ตัดตัวเลขทิ้งด้วย `Omit<OTPInputProps, "size">`) | ชื่อใหม่ที่เสนอ `controlSize` (เหมือน `input`) หรือใช้ของต้นทาง
- เพิ่ม: `codeLabel` (ค่าเดิม "Verification code" ตั้ง `aria-label` เมื่อไม่มี aria-label, aria-labelledby และ id; เปลี่ยน DOM ของต้นทางเมื่อไม่ส่ง prop จึงต้องเป็นข้อยกเว้น a11y หรือไม่มีค่าเริ่มต้น); คำเตือนตอน dev เมื่อมี `id` แต่ไม่มี label ชี้มา; `size` (ชื่อใหม่ข้างบน); `maxLength` ค่าเริ่มต้น 6 พร้อมสร้างช่องให้เองเมื่อไม่ส่ง children (ต้นทางต้องส่ง children); ไม่มี part ใหม่
- หน้าตาเริ่มต้นที่ของเดิมต่างจากต้นทาง (ไม่ย้าย): ค่าเริ่มต้น `pattern={REGEXP_ONLY_DIGITS}`, `inputMode="numeric"`, `autoComplete="one-time-code"` (ต้นทางรับตัวอักษรทุกชนิด) ต้องตัดสินใจแยกเพราะเปลี่ยนพฤติกรรมต้นทาง; ครอบด้วย `<div dir="ltr" data-slot="input-otp-wrapper">` (เปลี่ยนโครง DOM); ช่อง `aria-hidden="true"` และแสดง `placeholderChar`; ช่อง `size-9 rounded-md border shadow-(--control-shadow)` และ separator เป็น `<span aria-hidden>` (ต้นทาง `role="separator"`); caret เป็น `animate-pulse`
- ชื่อ cn-* ใหม่: `cn-input-otp-size-sm` (1) · ชื่อของต้นทางที่อาจต้องทับ: `cn-input-otp-slot` (ขนาดช่อง)
- ไอคอนที่เราเพิ่ม: IconMinus มีชุดครบ 5 library ใน `upstream/base/ui/input-otp.tsx` แล้ว (ต้นทางใช้อยู่ใน `InputOTPSeparator`)
- พฤติกรรมและ a11y ที่ story ของเดิมทดสอบ: Entry (`autocomplete`, `inputmode`, tab, slot active, พิมพ์ตัวอักษรที่ไม่ใช่เลขถูกตัด, `onComplete`); Grouped (วาง "12 34" ได้ 1234, Backspace); States (`aria-invalid`, คำอธิบาย); Labelled (`<label htmlFor>` ตั้งชื่อ, ไม่มี `aria-label` เมื่อมี id); Controlled (ค่าจาก state, ล้างค่า); IdWithoutLabelWarns (คำเตือนครั้งเดียวด้วย `console.warn`)
- lib และ hook ที่ใช้: `warnOnce` (`lib/warn`), `useEffect`, `useContext` (`OTPInputContext`)
- directive: ต้นทาง มี `"use client"` · สิ่งที่เราเพิ่มต้องใช้ hook: ใช่ (`useEffect` ของคำเตือน) · ต้องมี `input-otp-client.tsx`: ไม่ (P14 บังคับเฉพาะไฟล์ที่ต้นทางไม่มี directive)
- ผู้ใช้ใน src: component ไม่มี · example field, input-otp
- story ที่ไม่ย้าย: Themed (ใช้ `data-theme`); Entry ย้ายได้แต่ต้องตัด assertion ที่พึ่ง pattern ตัวเลขเริ่มต้นและ `box-shadow` ของ token ธีม; Controlled ตัด assertion `aria-hidden` ของช่อง (ต้นทางไม่ตั้ง)

### label

- ขนาด: legacy 28 / src 19 · story 6 / play 6 · งาน S
- ชื่อซ้ำกับต้นทางแต่ความหมายต่าง: ไม่มี (`disabled` ไม่ใช่ attribute ของ `<label>` จึงไม่ชนกับ `React.ComponentProps<"label">` ของต้นทาง)
- เพิ่ม: `disabled` (ตั้ง `data-disabled` ให้ label ดูเหมือน control ที่ปิด); `render` (ต้นทาง `Label` เป็น `<label>` ตรง ๆ ไม่มี `render`); ไม่มี part หรือ export ใหม่
- หน้าตาเริ่มต้นที่ของเดิมต่างจากต้นทาง (ไม่ย้าย): `text-sm/snug font-(weight:--control-font-weight) wrap-anywhere gap-2 min-w-0` (ต้นทาง `cn-label`: `gap-2 text-sm leading-none font-medium`); ทำให้จางด้วยสี `text-muted-foreground` เมื่อ control ข้างเคียงหรือที่ห่อไว้ disabled (`peer-disabled`, `has-[:disabled]`, `data-disabled`) ส่วนต้นทางทำให้จางด้วย `opacity-50` ผ่าน `peer-disabled` และ `group-data-[disabled=true]`
- ชื่อ cn-* ใหม่: `cn-label-disabled` (1; ถ้าสีหรือ opacity ตอน disabled เหมือนกันทุก style ให้อยู่ใน component เป็น 0) · ชื่อของต้นทางที่อาจต้องทับ: ไม่มี
- ไอคอนที่เราเพิ่ม: ไม่มี
- พฤติกรรมและ a11y ที่ story ของเดิมทดสอบ: Associated (คลิก label โฟกัส input); Wrapping (label ห่อ input, `display: grid`); Disabled (คลิก label ของ input ที่ disabled ไม่โฟกัส, `cursor: not-allowed`); WrapsDisabledControl (label ที่ห่อ control ที่ disabled ไม่ถูกทำให้ disabled เอง); DimmedByControl (จางตาม control ผ่าน `peer-disabled` และ group)
- lib และ hook ที่ใช้: `renderElement` (`lib/render`); ไม่มี hook
- directive: ต้นทาง มี `"use client"` · สิ่งที่เราเพิ่มต้องใช้ hook: ไม่ · ต้องมี `label-client.tsx`: ไม่ (P14)
- ผู้ใช้ใน src: component field (และ `dialog.stories`) · example button-group, label, sidebar, slider, switch
- story ที่ไม่ย้าย: Themed (token ธีม); WrapsDisabledControl และ DimmedByControl (ทดสอบสีที่ของเดิมใส่ให้ label เมื่อ control disabled ซึ่งเป็นหน้าตาเริ่มต้น ต้นทางใช้ `opacity-50` ไม่ใช่ prop ใหม่); Associated และ Wrapping มี assertion `fontSize` 14px และ `display: grid` ที่ต้องเขียนใหม่

### native-select

- ขนาด: legacy 78 / src 70 · story 6 / play 6 · งาน M (`className` ชี้คนละ element กับของต้นทาง, โหมด listbox)
- ชื่อซ้ำกับต้นทางแต่ความหมายต่าง: `className` | ต้นทาง: ใส่ที่ `<div data-slot="native-select-wrapper">` ครอบ select | ของเดิม: ใส่ที่ `<select>` เอง และมี `wrapperClassName` แยกสำหรับ wrapper | ใช้ของต้นทาง (`className` ที่ wrapper) ตัด `wrapperClassName` และเสนอชื่อใหม่ `selectClassName` สำหรับ `<select>` · หมายเหตุเรื่อง `size`: ต้นทางนิยาม `size` เป็น `sm`/`default` เองและตัด `size` ของ `<select>` ออกแล้ว ค่า `lg` กับตัวเลขจึงเป็นการเพิ่มค่าของ prop เดิม ไม่ใช่ชื่อชน แต่เป็นเรื่องเดียวกับ `input`, `input-otp`, `ComboboxInput` ที่ต้องตัดสินครั้งเดียวว่า `size` ตัวเลขของ HTML กับคีย์เวิร์ดความหนาแน่นจะอยู่ใต้ชื่อเดียวกันหรือไม่
- เพิ่ม: `size` ค่า `lg` (ต้นทางมี `sm`, `default` และตัด `size` ของ `<select>` ออกด้วย `Omit`) และตัวเลข (จำนวนแถวของ listbox); `selectClassName` (ชื่อที่เสนอ); `render` (element แทน `<select>`); โหมด listbox เมื่อ `multiple` หรือ `size` มากกว่า 1 ซ่อนลูกศรและใช้ `min-h-9 px-3 py-2` (ต้นทางแสดงลูกศรทับ `multiple` ด้วย จึงเปลี่ยน DOM ของต้นทาง ต้องเป็นข้อยกเว้นหรือเปิดด้วย prop); ไม่มี part ใหม่ export ครบ 3 ตัวเท่าต้นทาง
- หน้าตาเริ่มต้นที่ของเดิมต่างจากต้นทาง (ไม่ย้าย): wrapper `inline-block` และ select `block w-full` กับ `h-9 ps-3 pe-9` (ต้นทาง `h-8`, `w-fit` ผ่าน `cn-native-select`); ลูกศร `IconChevronDown` ที่ `end-3` (ต้นทางใช้ `IconSelector`); `scheme-light dark:scheme-dark`; `NativeSelectOption` ของต้นทางใส่ `bg-[Canvas] text-[CanvasText]` ของเดิมไม่มี; `data-size` บน wrapper และ select ที่ต้นทางตั้งเอง ของเดิมไม่ตั้ง
- ชื่อ cn-* ใหม่: `cn-native-select-size-lg` (1); โหมด listbox (ซ่อนลูกศร และ `min-h`/padding ของ list) เป็นโครงสร้างจึงอยู่ใน component ไม่นับ · ชื่อของต้นทางที่อาจต้องทับ: `cn-native-select` (`h-8`, `data-[size=sm]:h-7`, `pr-8`), `cn-native-select-icon`
- ไอคอนที่เราเพิ่ม: IconChevronDown (legacy) ไม่ต้องเพิ่ม: ต้นทางใช้ชุด `IconSelector` อยู่แล้วและชุด IconChevronDown มีใน `upstream/base/ui/select.tsx`
- พฤติกรรมและ a11y ที่ story ของเดิมทดสอบ: Selection (`toBeInvalid`, tab, เลือกด้วย `selectOptions`, `onChange`); Sizes (ความกว้าง 128, ลูกศร `aria-hidden`); Multiple (`size="3"`, ไม่มีลูกศร, เลือกหลายค่า); Controlled (state, ปุ่มล้าง, ค่าเริ่มต้นเป็น placeholder option); InvalidAndNumericSize (`data-slot` ของ wrapper และ select, `className` ลงที่ select, `aria-invalid`)
- lib และ hook ที่ใช้: `renderElement` (`lib/render`); ไม่มี hook
- directive: ต้นทาง ไม่มี `"use client"` · สิ่งที่เราเพิ่มต้องใช้ hook: ไม่ · ต้องมี `native-select-client.tsx`: ไม่ (P14)
- ผู้ใช้ใน src: component ไม่มี · example dialog, field, input, native-select, select
- story ที่ไม่ย้าย: Themed (ใช้ `data-theme`); InvalidAndNumericSize ต้องเขียนใหม่ (assert `className` บน select ซึ่งเป็นความหมายเดิมของ `className`; ย้ายเป็นทดสอบ `selectClassName`); Sizes assert ความกว้าง 128 ต้องเขียนใหม่

### radio-group

- ขนาด: legacy 76 / src 37 · story 7 / play 7 · งาน S (สอง prop ที่ต้นทางไม่มี สามกฎ)
- ชื่อซ้ำกับต้นทางแต่ความหมายต่าง: ไม่มี (`RadioGroupPrimitive.Props` ใน Base UI ไม่มี `orientation` ตามที่ตรวจใน `RadioGroup.d.ts`)
- เพิ่ม: `orientation` (`vertical`, `horizontal`) บน `RadioGroup` (ตั้ง `data-orientation`; `horizontal` เป็น `flex flex-wrap`); `size` (`sm`, `default`, `lg`) บน `RadioGroupItem`; ไม่มี part หรือ export ใหม่
- หน้าตาเริ่มต้นที่ของเดิมต่างจากต้นทาง (ไม่ย้าย): `grid gap-x-4 gap-y-2` (ต้นทาง `cn-radio-group` เป็น `grid gap-2`); item `size-5` (ต้นทาง `size-4` เท่า `sm` ของเดิม จึงต้องตัดสินการแมปค่าของ `size`) กรอบ `border-(length:--control-border-width) shadow-(--control-shadow)`; จุดกลางใช้ `bg-primary` ผ่าน `data-slot="radio-group-indicator"` (ต้นทางใช้ `cn-radio-group-indicator-icon`); `data-size` บน item ของเดิม (ห้าม)
- ชื่อ cn-* ใหม่: คาด 2 ชื่อสำหรับขนาดที่ใหญ่กว่าต้นทางสองขั้น (เช่น `cn-radio-group-item-size-lg`) (2); `orientation="horizontal"` (`flex flex-wrap`) เหมือนกันทุก style จึงอยู่ใน component ผ่าน `cva` ไม่นับ · ชื่อของต้นทางที่อาจต้องทับ: `cn-radio-group` (`grid gap-2` ที่ `horizontal` ต้องเป็น flex), `cn-radio-group-item` (`size-4`), `cn-radio-group-indicator-icon` (`size-2`)
- ไอคอนที่เราเพิ่ม: ไม่มี
- พฤติกรรมและ a11y ที่ story ของเดิมทดสอบ: KeyboardAndForm (tab, ลูกศรย้าย focus และเลือก, ส่งค่าในฟอร์ม, `aria-disabled`); ReadOnly (`aria-readonly`, คลิกไม่เปลี่ยน); Wraps (`flex-wrap`, ไม่ล้น); Controlled (ค่าจาก state, `onValueChange`); DisabledAndInvalid (`data-orientation`, disabled คลิกไม่ได้, invalid); RightToLeft (ลูกศรกลับทิศ)
- lib และ hook ที่ใช้: ไม่มี
- directive: ต้นทาง มี `"use client"` · สิ่งที่เราเพิ่มต้องใช้ hook: ไม่ · ต้องมี `radio-group-client.tsx`: ไม่ (P14)
- ผู้ใช้ใน src: component ไม่มี · example field, radio-group
- story ที่ไม่ย้าย: Themed (ใช้ `data-theme`); DisabledAndInvalid ย้ายได้ (ต้นทางก็เป็น `grid`) แต่ต้องตัด assertion `cursor` และสีกรอบของ invalid ซึ่งเป็นหน้าตาเดิม

### select

- ขนาด: legacy 260 / src 220 · story 7 / play 5 · งาน M (หลายแต่ละ prop เล็ก ค่าเริ่มต้นหลายตัวต่างจากต้นทาง)
- ชื่อซ้ำกับต้นทางแต่ความหมายต่าง: ไม่มี (`placeholder` ของ `SelectValue` และ `size` ของ `SelectTrigger` ความหมายเดียวกับต้นทาง; ต้นทางมี `placeholder` จาก `SelectPrimitive.Value` อยู่แล้ว) · หมายเหตุ: ค่าเริ่มต้น "Select an option" ของเดิมไม่มีในต้นทางจึงไม่ย้าย
- เพิ่ม: `SelectTrigger` `size` ค่า `lg` (ต้นทาง `sm`, `default` และตั้ง `data-size` เอง); `SelectContent` `emptyLabel` (แสดง `role="option"` ที่ disabled เมื่อไม่มี children; ค่าเดิม "No options found" ต้องเป็นไม่มีข้อความจนกว่าจะส่ง prop), `listLabel` (ค่าเดิม "Options" เป็น `aria-label` ของ list ต้องเป็นไม่ตั้งค่าเริ่มต้นเพื่อคง DOM ต้นทาง), `collisionPadding`, `container` (portal); `data-slot="select-positioner"` บน Positioner; ไม่มี part หรือ export ใหม่
- หน้าตาเริ่มต้นที่ของเดิมต่างจากต้นทาง (ไม่ย้าย): ค่าเริ่มต้นของตำแหน่ง `sideOffset` 6, `align="start"`, `alignItemWithTrigger={false}` (ต้นทาง 4, `center`, `true`); trigger `w-full h-9 px-3` (ต้นทาง `w-fit`, `h-8`); popup ใช้ `--surface-border-width`, `--popup-shadow` (ต้นทางใช้ `cn-menu-target cn-menu-translucent`); item เป็น `grid-cols-[1fr_1rem]`; ลูกศรของ trigger เป็น `IconChevronDown` (ต้นทาง `IconSelector`); `SelectValue` ค่าเริ่มต้น `truncate`
- ชื่อ cn-* ใหม่: `cn-select-trigger-size-lg`, `cn-select-empty` (2) · ชื่อของต้นทางที่อาจต้องทับ: `cn-select-trigger` (`data-[size=default]:h-8 data-[size=sm]:h-7`); ต้นทางมี `cn-select-empty-aria` อยู่ในไฟล์ CSS แต่ `select.tsx` ไม่ได้ใช้ (ใช้ชื่อนี้แทนหรือตั้งใหม่ ต้องตัดสิน)
- ไอคอนที่เราเพิ่ม: IconCheck, IconChevronDown, IconChevronUp มีชุด `IconPlaceholder` ครบ 5 library ใน `upstream/base/ui/select.tsx` แล้ว (ไม่ต้องเพิ่มชุดใหม่)
- พฤติกรรมและ a11y ที่ story ของเดิมทดสอบ: KeyboardAndForm (placeholder, `aria-required`, tab, ArrowDown เปิด list); CompactAndUnavailable (`size` sm และ lg, item disabled, Enter เปิด); MultipleAndScrollable (`aria-multiselectable`, End เลื่อน list); ControlledAndInvalid (`data-slot`, `data-size`, คลิกเลือกแล้ว `onValueChange`, `aria-invalid`)
- lib และ hook ที่ใช้: ไม่มี (ไม่ใช้ `render`, refs, warn)
- directive: ต้นทาง มี `"use client"` · สิ่งที่เราเพิ่มต้องใช้ hook: ไม่ · ต้องมี `select-client.tsx`: ไม่ (P14)
- ผู้ใช้ใน src: component ไม่มี · example button-group, combobox, dialog, field, input, pagination, select, table, toggle-group
- story ที่ไม่ย้าย: Themed, SoftTheme, EditorialTheme (token ธีม); KeyboardAndForm ต้องแก้ assertion ข้อความ "Select an option" (ส่ง `placeholder` เอง) และความสูง 36px; CompactAndUnavailable assert ความสูง 32/40 ต้องเขียนใหม่

### slider

- ขนาด: legacy 102 / src 51 · story 9 / play 9 · งาน M (ชื่อ accessible ของ thumb และ `size`)
- ชื่อซ้ำกับต้นทางแต่ความหมายต่าง: `aria-label`, `aria-labelledby`, `aria-describedby` | ต้นทาง: ตกที่ root (`SliderPrimitive.Root` รับ `...props`) | ของเดิม: ย้ายไปที่ thumb เมื่อมีตัวเดียว (หลาย thumb ใช้ `role="group"` ที่ root ร่วมกับชื่อ thumb) | ใช้ของต้นทาง (ที่ root) และให้ `valueLabel`, `minimumLabel`, `maximumLabel` ตั้งชื่อ thumb; ส่วน `thumbAlignment="edge"` ค่าเริ่มต้นเหมือนต้นทาง
- เพิ่ม: `size` (`sm`, `default`, `lg` ขนาด thumb และพื้นที่กด); `valueLabel` (ชื่อของ slider ตัวเดียวที่ไม่มี label), `minimumLabel` (ค่าเดิม "Minimum value"), `maximumLabel` ("Maximum value") ตั้งชื่อ thumb ของช่วงสองหัว และ `${ariaLabel ?? valueLabel ?? "Value"} N` เมื่อมากกว่าสองหัว (ต้นทางไม่ตั้งชื่อ thumb จึงเป็นการแก้ a11y ที่เปลี่ยน DOM ต้นทาง ต้องเป็นข้อยกเว้น); `getAriaLabel`, `getAriaValueText` ส่งผ่านไป thumb; `role="group"` พร้อม `aria-label` ที่ root เมื่อมีหลาย thumb; `data-slot="slider-control"` บน Control (ต้นทางไม่มี `data-slot` ที่ Control); จำนวน thumb: ต้นทางสร้างจาก `value` หรือ `defaultValue` ที่เป็นอาร์เรย์ ถ้าเป็นตัวเลขจะสร้างสอง thumb (`[min, max]`) ส่วนของเดิมนับเป็น thumb เดียว (story FieldLabel ส่ง `defaultValue={1}` และ Controlled ส่ง `defaultValue={30}` กับ `value` ตัวเลข) การแก้เปลี่ยน DOM ของต้นทางเมื่อใช้ prop ของต้นทาง ต้องตัดสินเป็นข้อยกเว้นหรือไม่แก้; ไม่มี part ใหม่
- หน้าตาเริ่มต้นที่ของเดิมต่างจากต้นทาง (ไม่ย้าย): track `h-1.5 bg-muted-foreground/70` (ต้นทาง `h-1`) และ thumb `size-(--slider-thumb)` 16 ถึง 24px (ต้นทาง `size-3` 12px) border-(length:--control-border-width) shadow-(--control-shadow)`(ต้นทางใช้`cn-slider-track`, `cn-slider-thumb`); ความสูงแถวจาก `--slider-control`; แนวตั้งสูง `h-40`(ต้นทาง`data-vertical:h-full`)
- ชื่อ cn-* ใหม่: `cn-slider-size-sm`, `cn-slider-size-lg` (2) · ชื่อของต้นทางที่อาจต้องทับ: `cn-slider` (`data-vertical:min-h-40`), `cn-slider-thumb` (`size-3` และ `after:-inset-2`), `cn-slider-track` (`h-1`)
- ไอคอนที่เราเพิ่ม: ไม่มี
- พฤติกรรมและ a11y ที่ story ของเดิมทดสอบ: Single (ค่า, tab, ArrowRight เปลี่ยนค่าเป็น 20); RangeInField (`role=group`, สอง slider); Range (ชื่อกลุ่ม, ArrowRight เปลี่ยน thumb แรกเป็น 25 ส่วน thumb ที่สองคง 60); FieldLabel (ชื่อจาก `FieldLabel`, ArrowRight เปลี่ยนค่าจาก 1 เป็น 1.5); Vertical (`aria-orientation`, disabled); Keyboard (ตัวเดียวไม่มี `role=group`, End ไปค่าสูงสุด, `onValueChange`); Controlled (reset, `min`); ManyThumbs (ชื่อ "Value N" ของแต่ละ thumb)
- lib และ hook ที่ใช้: ไม่มี hook; ตรรกะเลือกชื่อ thumb ในตัว component (`getAriaLabel`)
- directive: ต้นทาง ไม่มี `"use client"` · สิ่งที่เราเพิ่มต้องใช้ hook: ไม่ · ต้องมี `slider-client.tsx`: ไม่ (P14)
- ผู้ใช้ใน src: component ไม่มี · example field, progress, slider
- story ที่ไม่ย้าย: Themed (ใช้ `data-theme`); Vertical ต้องเขียนใหม่ (assert ความสูง 160 ซึ่งมาจาก `h-40` ของเดิม); FieldLabel และ Controlled ใช้ค่าตัวเลขเดี่ยว ผลบนต้นทางเป็นสอง thumb จึงต้องรอการตัดสินเรื่องจำนวน thumb

### switch

- ขนาด: legacy 44 / src 31 · story 12 / play 12 · งาน S (เพิ่มค่า `lg` ของ prop ต้นทาง)
- ชื่อซ้ำกับต้นทางแต่ความหมายต่าง: ไม่มี (`size` ของต้นทางคือ `sm`/`default` ความหมายเดียวกับของเดิม)
- เพิ่ม: `size` ค่า `lg` (ต้นทางตั้ง `data-size` เองอยู่แล้วจึงไม่ใช่ attribute ใหม่); ไม่มี prop, part หรือ export ใหม่
- หน้าตาเริ่มต้นที่ของเดิมต่างจากต้นทาง (ไม่ย้าย): `h-6 w-(--switch-width)` กับ `--switch-thumb` (ต้นทาง `cn-switch` และ `cn-switch-thumb`); กรอบ `border-(length:--control-border-width) shadow-(--control-shadow)`; ตอน checked เปลี่ยนสีพื้น `data-checked:bg-primary` และเลื่อน thumb ด้วย `--switch-travel` พร้อมกฎ `:dir(rtl)`; thumb `aria-hidden`
- ชื่อ cn-* ใหม่: `cn-switch-size-lg`, `cn-switch-thumb-size-lg` (2) · ชื่อของต้นทางที่อาจต้องทับ: `cn-switch`, `cn-switch-thumb` (ขนาดตาม `data-size`)
- ไอคอนที่เราเพิ่ม: ไม่มี
- พฤติกรรมและ a11y ที่ story ของเดิมทดสอบ: FormControl (ส่งค่า "off"/"on", Space สลับ, thumb เลื่อน); DisabledAndReadOnly; Controlled (`onCheckedChange` พร้อม `"none"`, รีเซ็ต); Sizes (`data-size` และขนาด); DisabledWithLabel (opacity 0.5, `not-allowed`, label ไม่จาง); WithField (คำอธิบาย, `<label>`, ตำแหน่งเทียบกับ label); Required (`aria-required`, `checkValidity` เป็น false); Invalid (`aria-invalid`, `data-invalid`); RightToLeft (thumb ชิดขอบถูกด้าน); LongLabel (label ตัดบรรทัดไม่ดัน switch); NativeButton (`nativeButton` และ `type="button"`)
- lib และ hook ที่ใช้: ไม่มี
- directive: ต้นทาง มี `"use client"` · สิ่งที่เราเพิ่มต้องใช้ hook: ไม่ · ต้องมี `switch-client.tsx`: ไม่ (P14)
- ผู้ใช้ใน src: component ไม่มี · example dialog, field, switch
- story ที่ไม่ย้าย: Themed (ใช้ `data-theme`); Sizes, LongLabel, NativeButton, RightToLeft ต้องแก้ assertion ความกว้าง 40 และตำแหน่ง inset ตามขนาดของต้นทาง ส่วนที่ทดสอบ `lg` ย้ายได้

### textarea

- ขนาด: legacy 43 / src 17 · story 5 / play 5 · งาน S
- ชื่อซ้ำกับต้นทางแต่ความหมายต่าง: ไม่มี (`<textarea>` ไม่มี attribute `size`; `rows` ของเดิมตั้งค่าเริ่มต้น 3 ซึ่งต้นทางไม่ตั้ง)
- เพิ่ม: `size` (`sm`, `default` padding และความสูงต่ำสุด); `autoGrow` (ต้นทางมี `field-sizing-content` เป็นพฤติกรรมเริ่มต้นอยู่แล้ว ค่า `false` ใช้ `resize-y` และ `rows` แทน; ค่าเดิมคือ `true`); `render`; ไม่มี part ใหม่
- หน้าตาเริ่มต้นที่ของเดิมต่างจากต้นทาง (ไม่ย้าย): `rows={3}` ค่าเริ่มต้น; `max-h-64 resize-none overflow-y-auto` เมื่อ autoGrow (ต้นทางไม่จำกัดความสูง); `min-h-20 px-3 py-2` (ต้นทาง `min-h-16`); readonly พื้น `bg-muted/50`; `shadow-(--control-shadow)`
- ชื่อ cn-* ใหม่: `cn-textarea-size-sm` (1); `autoGrow={false}` (`resize-y`) เหมือนกันทุก style จึงอยู่ใน component ไม่นับ · ชื่อของต้นทางที่อาจต้องทับ: `cn-textarea` (`px-2.5 py-2`)
- ไอคอนที่เราเพิ่ม: ไม่มี
- พฤติกรรมและ a11y ที่ story ของเดิมทดสอบ: AutoGrow (สูงขึ้นตามข้อความ จนถึงเพดาน); ManualRows (`rows`, `resize: vertical`); States (`aria-invalid`, `aria-describedby`, readOnly พิมพ์ไม่ได้); Controlled (`data-slot`, ค่าและ `onChange` ของ state)
- lib และ hook ที่ใช้: `renderElement` (`lib/render`); ไม่มี hook
- directive: ต้นทาง ไม่มี `"use client"` · สิ่งที่เราเพิ่มต้องใช้ hook: ไม่ · ต้องมี `textarea-client.tsx`: ไม่ (P14)
- ผู้ใช้ใน src: component input-group · example dialog, field, input-group, label, textarea
- story ที่ไม่ย้าย: Themed (ใช้ `data-theme`); AutoGrow และ ManualRows ต้องเขียนใหม่ (assert 80, 96 และ `paddingLeft` 10px ซึ่งมาจากค่าเริ่มต้นและ padding ของเดิม)

### toggle

- ขนาด: legacy 63 / src 43 · story 5 / play 5 · งาน S (เพิ่มค่าของ prop ต้นทางสามค่า)
- ชื่อซ้ำกับต้นทางแต่ความหมายต่าง: ไม่มี (`variant` มี `default`, `outline` และ `size` มี `default`, `sm`, `lg` ความหมายเดียวกัน)
- เพิ่ม: `size` ค่า `icon`, `icon-sm`, `icon-lg` (สี่เหลี่ยมจัตุรัสสำหรับปุ่มไอคอน); generic `<Value>` ของ `value`; ไม่มี prop อื่น part หรือ export ใหม่ (ของเดิมตั้ง `data-variant`, `data-size` บน `Toggle` ซึ่งต้นทางไม่ตั้งจึงห้ามเพิ่ม)
- หน้าตาเริ่มต้นที่ของเดิมต่างจากต้นทาง (ไม่ย้าย): สถานะกดใช้ `aria-pressed:bg-primary aria-pressed:text-primary-foreground` (ต้นทาง `cn-toggle` ใช้ `hover:bg-muted` และสถานะ on ใน `cn-toggle-aria`); `min-h-9 min-w-9 px-3` (ต้นทาง `cn-toggle-size-default` เป็น `h-8 min-w-8 px-2.5`, `sm` `h-7`, `lg` `h-9` จึงต่างกันที่ขนาดของชื่อค่าเดียวกัน); `border-(length:--control-border-width) shadow-(--control-shadow)`; `wrap-anywhere`
- ชื่อ cn-* ใหม่: `cn-toggle-size-icon`, `cn-toggle-size-icon-sm`, `cn-toggle-size-icon-lg` (3) · ชื่อของต้นทางที่อาจต้องทับ: ไม่มี (`toggleVariants` ของต้นทางเก็บชื่อผ่าน `cva` เพิ่มค่าได้)
- ไอคอนที่เราเพิ่ม: ไม่มี
- พฤติกรรมและ a11y ที่ story ของเดิมทดสอบ: Controlled (tab, Space สลับ `aria-pressed`, ค่าตาม state); Disabled (`disabled` ไม่เรียก callback); Sizes (วนทุกค่า `size` ของเดิมรวมปุ่มไอคอนและกดปุ่มที่สี่ได้ `aria-pressed`); Uncontrolled (`type="button"`, `data-slot`, Enter สลับ)
- lib และ hook ที่ใช้: ไม่มี
- directive: ต้นทาง มี `"use client"` · สิ่งที่เราเพิ่มต้องใช้ hook: ไม่ · ต้องมี `toggle-client.tsx`: ไม่ (P14)
- ผู้ใช้ใน src: component toggle-group · example toggle
- story ที่ไม่ย้าย: Themed (ใช้ `data-theme`); Uncontrolled ต้องตัด assertion `data-variant="default"` (ห้ามเพิ่ม `data-variant`); Controlled ตัด assertion `box-shadow` และสีพื้นของสถานะกด (หน้าตาเดิม)

### toggle-group

- ขนาด: legacy 86 / src 89 · story 9 / play 7 · งาน S (ต้นทางมี `spacing`, `orientation`, `variant`, `size` ครบแล้ว สิ่งที่เพิ่มมีน้อย)
- ชื่อซ้ำกับต้นทางแต่ความหมายต่าง: ลำดับความสำคัญของ `variant`/`size` ที่ item | ต้นทาง: ค่าจาก `ToggleGroup` ชนะค่าที่ใส่ที่ `ToggleGroupItem` (`context.variant || variant`) | ของเดิม: ค่าที่ item ชนะ (`size ?? appearance.size`) | ใช้ของต้นทาง; และ `spacing` ในทั้งสองฝั่งเป็นตัวเลข (หน่วย spacing ของ gap) ซึ่งต่างจาก `spacing` (`default`, `sm`) ของ overlay ใน pilot ไม่ควรเพิ่มค่าข้อความใน prop นี้
- เพิ่ม: ไม่มี prop, part หรือ export ใหม่; เกิดจาก `toggle`: ค่า `size` `icon`, `icon-sm`, `icon-lg` ผ่าน `toggleVariants`; เพิ่มได้ `flex-wrap` เมื่อแคบ (ของเดิมมี ต้นทางไม่มี ต้องเป็น opt-in ถ้าเอา)
- หน้าตาเริ่มต้นที่ของเดิมต่างจากต้นทาง (ไม่ย้าย): `spacing={0}` ใช้ `buttonGroupVariants` ต่อขอบด้วย margin ติดลบ (ต้นทางใช้ `data-[spacing=0]` กับ `border-l-0`); `flex-wrap items-center` ค่าเริ่มต้น; gap ผ่าน `--toggle-group-gap` (ต้นทาง `--gap` และ `data-spacing`)
- ชื่อ cn-* ใหม่: ไม่มี (0) · ชื่อของต้นทางที่อาจต้องทับ: ไม่มี
- ไอคอนที่เราเพิ่ม: ไม่มี
- พฤติกรรมและ a11y ที่ story ของเดิมทดสอบ: SingleSelection (tab, ลูกศรย้าย focus, `aria-pressed`, ต่อขอบ); MultipleVertical (แนวตั้ง, ลูกศรลง, เลือกหลายตัว); NarrowTranslated (ไม่ล้น, padding, gap); Controlled (`onValueChange` ได้อาร์เรย์, ยกเลิกเลือก); ItemOverrides (`data-slot`, `data-size`, `data-variant` ระดับ item); RightToLeft (ลูกศรกลับทิศ)
- lib และ hook ที่ใช้: ไม่มี (context ของ React ที่ต้นทางมีอยู่แล้ว)
- directive: ต้นทาง มี `"use client"` · สิ่งที่เราเพิ่มต้องใช้ hook: ไม่ · ต้องมี `toggle-group-client.tsx`: ไม่ (P14)
- ผู้ใช้ใน src: component ไม่มี · example card, toggle-group
- story ที่ไม่ย้าย: Themed, SoftTheme, EditorialTheme (token ธีม); ItemOverrides (ทดสอบว่า item ชนะ group ซึ่งขัดกับต้นทาง ไม่ย้าย); SingleSelection, MultipleVertical, NarrowTranslated ย้ายได้เฉพาะส่วน `size` ของ `toggle` ที่เพิ่ม ส่วน assertion px และ margin เป็นหน้าตาเดิม

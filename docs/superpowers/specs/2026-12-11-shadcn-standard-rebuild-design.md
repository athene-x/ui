# Athene-X UI: สร้างใหม่บนมาตรฐาน shadcn

สถานะ: **อนุมัติแล้ว** · 2026-12-11 · แก้ D3 เมื่อ 2026-12-12 (เพิ่มอย่างเดียว)

## 1. เจตนา

Athene-X UI จะเปลี่ยนจาก "ชุด component ที่มีหน้าตาของตัวเองและ theme ตอน runtime" เป็น "ชุด component ของ shadcn ฝั่ง Base UI ทั้งหมด ที่แก้ engine เป็นแบบของเรา บวก component ที่เราเพิ่มเอง" แจกแยกตาม style ของ shadcn

เหตุผลคือ compatibility: โปรเจกต์ที่ตั้งค่า shadcn ไว้แล้ว (เลือก style, icon library, สี และ radius ของตัวเอง) ต้องติดตั้ง component ของเราแล้วได้หน้าตาเข้ากับโปรเจกต์ทันที หน้าตาเป็นเรื่องของ client app เท่านั้น library ไม่กำหนด

งานนี้เริ่มใหม่จากต้นทางของ shadcn ไม่ใช่การแปลง component ปัจจุบัน

## 2. การตัดสินใจของเจ้าของงาน

| #   | เรื่อง                                          | ทางเลือกที่พิจารณา                                                                                            | ที่ตัดสินแล้ว                                                                                                                                                            |
| --- | --------------------------------------------- | --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D1  | URL เดิม `/r/{name}.json` และหน้าตาปัจจุบัน        | (ก) แช่แข็งเป็นไฟล์ static (ข) ชี้ไป style ใหม่ตัวหนึ่ง (ค) ถอดออก                                                  | **(ค) ถอดออก** มีโปรเจกต์ภายในที่รับผลเพียงตัวเดียว และจะย้ายไปใช้ registry ใหม่                                                                                               |
| D2  | ที่ติดตั้งใน client                                | (ก) `components/athene-x` เหมือนเดิม อยู่คู่กับ `components/ui` ของ shadcn ได้ (ข) `components/ui` แทนที่ของ shadcn | **(ก)** เพราะ engine ของเราต่างจากของ shadcn (ดู D3) จึงอยู่คู่กับ `components/ui` โดยไม่แทนที่                                                                                |
| D3  | prop ของเราที่ชนกับของ shadcn                    | (ก) ของเราชนะ (ข) ของ shadcn ชนะ เลิกกติกาข้อนั้น (ค) เพิ่มอย่างเดียว                                              | **(ค) เพิ่มอย่างเดียว** (แก้เมื่อ 2026-12-12 เดิมเลือก ก): ชื่อและค่า prop ของ shadcn คงเดิมทุกตัว ของเราเพิ่มเป็น prop, ค่า และ part ใหม่ เหมือนที่ ReUI ทำ สิ่งที่ชื่อซ้ำแต่ความหมายต่างให้ใช้ชื่อใหม่ |
| D4  | component ที่เราเพิ่มเอง 15 ตัว และ lib            | เก็บ หรือ ตัด                                                                                                | **เก็บทั้งหมด**                                                                                                                                                        |
| D5  | กฎของต้นทางที่ยังไม่แก้ แต่ไม่ผ่าน a11y (เช่น contrast) | (ก) หน้าตาของต้นทางชนะ บันทึกเป็นข้อยกเว้น (ข) a11y ชนะ ทับกฎครบ 8 style                                          | **(ก)** เพราะเป้าหมายแรกคือ compat บางจุดจึงอาจถอยจากระดับ a11y ของวันนี้ ส่วนกฎที่เราเขียนเองต้องผ่าน a11y เสมอ                                                                  |

(เพิ่มเมื่อ 2026-12-14, M3a) D4: `code-block-copy-button` ไม่มี item แยก เพราะ `CodeBlockCopyButton` อยู่ใน `code-block` ของต้นทางแล้ว และ item แยกจะชนชื่อ export ของต้นทาง (ค่าตั้งต้น M3 รอเจ้าของงานตรวจ)

(เพิ่มเมื่อ 2026-12-16, M3c) D4: `gantt` อยู่ใน M3d (R14 ของแผน M3c: ขนาดใหญ่เกือบสามเท่าของ `stepper` จึงมีแผนของตัวเอง) M3c ทำ `data-table` และ `kanban`

(เพิ่มเมื่อ 2026-12-16, M3d) D4: `gantt` เสร็จใน M3d เขียนใหม่บน part ต้นทาง (`Button`, `Tooltip`, `Collapsible`) ครบ 8 style คง part และ prop ของ legacy (ยกเว้นตาราง G ของแผน M3d) และตรรกะวันที่ `src/lib/gantt.ts` เป็น item `gantt-dates` (`registry:lib`) แยกจาก item `gantt`

## 3. เป้าหมาย

- โปรเจกต์ที่ใช้ style `base-*` ของ shadcn ตัวใดก็ได้ ติดตั้ง component ของเราแล้วหน้าตาตรงกับ style นั้น
- ค่าใน `components.json` ของ client มีผลเหมือนกับ component ของ shadcn: `style`, `iconLibrary`, `menuColor`, `menuAccent`, `rtl`
- ตามต้นทางได้: style ใหม่ กฎที่เปลี่ยน หรือ component ใหม่ของ shadcn นำเข้าได้ด้วย diff ที่รีวิวได้
- สิ่งที่ engine ของเราเพิ่มคงอยู่ (หัวข้อ 6.4) โดยไม่เปลี่ยนความหมายของ prop ของ shadcn
- component ที่เราเพิ่มเองใช้ได้ครบทุก style

**ไม่ใช่เป้าหมาย**

- การสลับ theme ตอน runtime ด้วย `data-theme` และ token `--control-*`, `--surface-*`, `--popup-shadow`
- หน้าตาของ Athene-X เอง หน้าตาปัจจุบันและ URL `/r/{name}.json` ถอดออก (ดู D1)
- style ฝั่ง Radix ของ shadcn (เราใช้ Base UI อย่างเดียว) และ style รุ่นเก่า `new-york`, `default`
- ความตรงระดับ pixel ของส่วนที่เราเพิ่ม เพราะไม่มีต้นทางให้เทียบ

**สิ่งที่ถือว่าล้มเหลวแม้ทำงานได้**

- แก้ไฟล์ style ของ shadcn จนนำรุ่นใหม่มาแทนตรง ๆ ไม่ได้
- component ต่างจากต้นทางโดยไม่มีบันทึกว่าต่างตรงไหนและทำไม
- ชื่อ `cn-*` ที่ไม่มีกฎใน style ใด style หนึ่ง หลุดไปถึง client (ผลคือ class ว่างโดยไม่มี error)
- โปรเจกต์ที่ติดตั้งไว้แล้วถูกทิ้งโดยไม่มีวิธีย้ายที่เขียนไว้

## 4. ข้อเท็จจริงที่ตรวจแล้ว (2026-12-11)

ต้นทาง: repo `shadcn-ui/ui` สาขา `main` commit `c666d3cf934d` (2026-12-07) license MIT

- ต้นทางอยู่ที่ `apps/v4/registry/bases/base/ui/*.tsx` (64 component) และ `apps/v4/registry/styles/style-<name>.css` (8 ไฟล์: vega, nova, maia, lyra, mira, luma, sera, rhea ไฟล์ละราว 445 กฎ)
- component ต้นทางเก็บโครงสร้างเป็น class ตรง ๆ และเก็บหน้าตาเป็นชื่อ `cn-<component>[-part][-variant-x][-size-x]` ไฟล์ style บอกว่าแต่ละชื่อคือ class อะไร ในรูป `.style-nova { .cn-button { @apply … } }`
- เรามี component ชื่อตรงกับต้นทาง 63 จาก 64 ตัว (ขาด `sonner`) และมีเพิ่มเอง 15 ตัว: `checkbox-group`, `code-block-copy-button`, `data-table`, `date-picker`, `description-list`, `file-upload`, `gantt`, `kanban`, `masked-input`, `number-field`, `page-header`, `stepper`, `tag-input`, `time-picker`, `timeline`
- `shadcn/utils` (4.24.1) export `createStyleMap` และ `transformStyle` ซึ่งเป็นตัวที่ build ของ shadcn ใช้แทนชื่อ `cn-*` ด้วย class ของ style
- **วางกฎของเราทับได้โดยไม่แก้ไฟล์ต้นทาง** ถ้าสร้าง map แยกไฟล์แล้วรวมเป็น object (`{ ...upstream, ...ours }`) ชื่อซ้ำของเราชนะ แต่ถ้าต่อไฟล์ CSS เข้าด้วยกันแล้วสร้าง map ครั้งเดียว class ของสองฝั่งจะปนกัน ห้ามทำแบบนั้น
- **ชื่อที่ไม่มีกฎกลายเป็น string ว่างโดยไม่มี error** จึงต้องมี test ตรวจ
- **CLI แปลงให้ registry ภายนอกตอนติดตั้งจริง** ทดลองติดตั้ง item ที่ทำเองจาก URL แบบ `/r/{style}/{name}.json` ลง client ที่ตั้ง `style: base-nova`, `iconLibrary: lucide`, `rtl: true`, `menuColor: inverted` ผลคือ:
  - `{style}` ถูกแทนด้วยค่า `style` ของ client
  - `<IconPlaceholder lucide="…" tabler="…" …/>` กลายเป็น import จาก `lucide-react` และบรรทัด import ของ `IconPlaceholder` หายไป
  - `cn-menu-target`, `cn-menu-translucent` และ `cn-rtl-flip` ถูกแทนตามค่าของ client
  - class เชิงกายภาพ (`ml-`, `pr-`) กลายเป็นเชิงตรรกะ (`ms-`, `pe-`)
  - **CLI ไม่ได้เพิ่ม package ไอคอนลง `package.json` ของ client** โปรเจกต์ต้องมีอยู่แล้ว (โปรเจกต์ที่ `shadcn init` มี)
- registry อื่นที่ทำแบบนี้อยู่แล้ว (ReUI) ใช้ URL `/r/{style}/{name}.json` และส่ง `IconPlaceholder` ค้างไว้ให้ CLI แปลงเช่นกัน
- prop ที่ชื่อซ้ำกับต้นทางแต่ความหมายต่าง ตรวจแล้ว 2 จุด (รายการเต็มเป็นงานของ M2) ตาม D3 ฝั่งของเราต้องเปลี่ยนไปใช้ชื่อใหม่ หรือใช้ของต้นทางแทน:

  | component          | ต้นทาง                                                            | ของเดิมของเรา                                                                                    | หลัง M2 (ตาม D3)                                                                               |
  | ------------------ | ---------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
  | Badge              | `variant`: default, secondary, destructive, outline, ghost, link | `variant`: neutral, brand, success, warning, destructive และ `appearance`: soft, solid, outline | คง `variant` ของต้นทาง เพิ่มค่า brand, success, warning เพิ่ม `appearance` และ `size` ไม่มี `neutral` |
  | AlertDialogContent | `size`: default, sm (ความกว้าง)                                   | `width`: sm, default และ `size` คือระยะห่างด้านใน                                                  | คง `size` ของต้นทาง ระยะห่างด้านในคือ `spacing` ไม่มี `width`                                       |

  ส่วนที่เป็นการเพิ่ม ไม่ชน: Button `brand`/`success`/`warning`/`loading`/`startIcon`/`endIcon`, Alert `info`/`success`/`warning`, Card `variant`, Progress `variant`, Avatar `variant`

## 5. แนวทางที่พิจารณา

1. **Fork ต้นทางแล้วแก้ในที่ พร้อมสำเนาต้นฉบับไว้เทียบ (เลือก)** คัดลอกต้นทางที่ commit ที่ระบุ เก็บสำเนาที่ไม่แก้ด้วยมือไว้ใน repo แล้วแก้ engine ในไฟล์ของเรา กฎ style ของเราแยกไฟล์วางทับ ได้ component ไฟล์เดียวต่อชื่อ แก้ภายในได้เต็มที่ และเห็น diff กับต้นทางเสมอ ต้นทุนคือการ merge เมื่อต้นทางเปลี่ยนไฟล์ที่เราแก้
2. **ห่อ (wrap)** เก็บไฟล์ต้นทางไว้ไม่แตะ แล้วเขียน component ของเราครอบ ไม่เลือกเพราะ client ได้สองชั้นต่อ component และกติกาของเราหลายข้อ (part ใหม่, a11y, ปุ่มปิด) ต้องแก้ข้างใน ครอบจากข้างนอกไม่ได้
3. **แปลง component ปัจจุบันเป็นชื่อ `cn-*`** ไม่เลือกเพราะเจ้าของงานให้เริ่มใหม่ และชื่อที่ตั้งเองจะไม่ตรงกับต้นทาง ทำให้ใช้ไฟล์ style ของ shadcn ตรง ๆ ไม่ได้

เจ้าของงานเลือกทิศทาง "เริ่มใหม่จาก shadcn แล้วแก้เป็นแบบของเรา" ส่วนกลไกในข้อ 1 (สำเนาต้นฉบับ, กฎแยกไฟล์) เป็นข้อเสนอของผู้ร่าง

## 6. การออกแบบ

### 6.1 โครงใน `packages/ui`

```text
upstream/                       สำเนาต้นฉบับ ห้ามแก้ด้วยมือ
  UPSTREAM.json                 repo, commit, วันที่
  LICENSE                       MIT notice ของ shadcn
  base/ui/*.tsx                 64 ไฟล์
  base/{hooks,lib}/*            ที่ component อ้างถึง
  styles/style-<name>.css       8 ไฟล์
src/components/*.tsx            เริ่มจากสำเนาของ upstream/base/ui แล้วแก้ engine
src/styles/athene/style-<name>.css   กฎของเราต่อ style: ชื่อที่เพิ่ม และชื่อที่จงใจทับ
src/styles/globals.css          token ที่เราเพิ่ม (หัวข้อ 6.5)
src/lib, src/hooks              เหมือนเดิม
scripts/                        vendor-upstream, build-registry, test-registry
```

### 6.2 การนำเข้าและตามต้นทาง

- นำเข้าจากไฟล์ดิบใน repo ของ shadcn ที่ commit ที่ระบุ ไม่ใช้ `shadcn add` เพราะผลของมันถูกแปลงเป็น style เดียวแล้ว
- script `vendor-upstream` ดึงไฟล์ลง `upstream/` และเขียน `UPSTREAM.json`
- อัปเดต: ทำตามขั้นตอนใน `UPSTREAM.md` รัน script กับ commit ใหม่ แล้ว merge สามทางต่อไฟล์ (ต้นฉบับเก่า, ต้นฉบับใหม่, ไฟล์ของเรา) ไฟล์ style ของต้นทางถูกแทนทั้งไฟล์ ไม่ต้อง merge
- ฐานและปลายของการ merge สามทางคือ tree ที่ `vendor-upstream --write-src=<dir>` สร้างจากแต่ละ pin (import ที่เขียนใหม่และจัดรูปด้วย oxfmt แล้ว) ไม่ใช่ไฟล์ดิบใน `upstream/` และห้ามรัน `--write-src` ลง `src/` ตรง ๆ เพราะจะทับ patch ทั้งหมด ไฟล์ใน `src/` ที่ต่างจากต้นทางต้องอยู่ในรายการ Patches ของ `UPSTREAM.md` ซึ่งมี test (`scripts/patches.test.ts`) ตรวจว่ารายการตรงกับไฟล์ที่ต่างจริงทุกไฟล์
- `diff upstream/base/ui/<name>.tsx src/components/<name>.tsx` คือคำตอบของคำถามว่า "ของเราต่างตรงไหน" จึงให้แก้เท่าที่กติกาหัวข้อ 6.4 ต้องการ ไม่จัดรูปหรือเปลี่ยนชื่อโดยไม่จำเป็น
- pin เวอร์ชัน `shadcn` แบบตรงตัว เพราะ `createStyleMap`/`transformStyle` และรูปของต้นทางใน `apps/v4` ไม่ใช่ API ที่ shadcn รับประกัน

### 6.3 ไฟล์ style

- ไฟล์ของต้นทางคงเดิมทุก byte
- กฎของเราอยู่ใน `src/styles/athene/style-<name>.css` รูปเดียวกับต้นทาง มีสองชนิด:
  - **ชื่อที่เพิ่ม** เช่น `cn-button-variant-brand` หรือชื่อของ component ที่เราเพิ่มเอง
  - **ชื่อที่ทับของต้นทาง** ทำได้ แต่ต้องมี comment บอกเหตุผลเหนือกฎ
- build สร้าง map แยกไฟล์แล้วรวมเป็น object ของเราชนะ
- style ใหม่ของ shadcn = ไฟล์ต้นทางหนึ่งไฟล์ + ไฟล์กฎของเราหนึ่งไฟล์
- รูปร่างและความหนาแน่น (radius, ความสูง, padding, ขนาดตัวอักษร) ของ component ที่ชื่อตรงกับต้นทางมาจากต้นทาง กฎของเราเพิ่มเฉพาะสิ่งที่ prop และ part ที่เราเพิ่มต้องใช้ กฎของ component ที่เราเพิ่มเองให้ยึดรูปร่างจาก component ต้นทางที่ใกล้ที่สุดใน style เดียวกัน
- (เพิ่มเมื่อ 2026-12-14, M3a) กฎของ component ที่เราเพิ่มเองทุกชื่อมีแถวใน `SOURCED_RULES` (`packages/ui/scripts/sourced-rules.test.ts`) ที่บอกว่าคัดจากกฎต้นทางข้อไหนใน style เดียวกัน และ test ตรวจครบ 8 style
- ระยะห่างด้านในของ overlay เป็นของที่เราเพิ่ม ใช้ prop `spacing` (`default`, `sm`) เพราะ `size` เป็นของต้นทางใน AlertDialog ต้นทางไม่มีชื่อสำหรับเรื่องนี้ (padding อยู่ในกฎ `cn-dialog-content` ตรง ๆ) จึงเป็นชื่อใหม่ของเราต่อ overlay ครบ 8 style โดยค่า `default` คือ padding ของต้นทางใน style นั้น และ `sm` ลดลงหนึ่งขั้นจากค่านั้น ส่วน `width` ของ Dialog เป็นโครงสร้าง ใช้ class ใน component เหมือนกันทุก style

### 6.4 "แบบของเรา" ที่แก้ลงบนต้นทาง

แหล่งอ้างอิงคือ README ปัจจุบัน และ component กับ story ปัจจุบัน ซึ่งเป็นตัวกำหนดพฤติกรรม ให้ย้ายพฤติกรรมและ story มา ไม่ย้าย class

- ชื่อและค่า prop ของต้นทางคงเดิมทุกตัว component ที่ใช้ด้วย prop ของต้นทางอย่างเดียวต้อง render เหมือนของต้นทาง (ยกเว้น attribute `data-*` ที่เพิ่ม)
- ค่า `variant` ที่เราเพิ่มเป็นสี (`brand`, `success`, `warning`) และ Badge มี `appearance` แยกสำหรับสีเหล่านั้น
- ระยะห่างด้านในของ overlay คือ `spacing` และความกว้างของ Dialog คือ `width` ส่วน `size` คงความหมายของต้นทาง
- ปุ่มปิดของ Dialog, Sheet, Drawer, Popover คงหน้าตาของต้นทาง ชื่อของปุ่มมาจาก prop `closeLabel`
- `render` แทน element และ prop ของ element ชนะ part ที่เป็น server ใช้ `renderElement` (ส่ง element เป็น JSX เพื่อให้ CLI แปลง class แบบ rtl)
- ข้อความทุกตัวที่เราเพิ่มมาจาก prop `xxxLabel` และข้อความที่ต้นทางเขียนตายตัวให้เปิดเป็น prop โดยค่าเริ่มต้นเท่ากับของต้นทาง
- invalid ผ่าน `Field` หรือ `aria-invalid` มี prop `invalid` เฉพาะ NumberField, DatePicker, FileUpload
- part ที่เราเพิ่มมี `data-slot` และ prop ที่เราเพิ่มออกเป็น attribute ชื่อใหม่ (`data-appearance`, `data-width`, `data-spacing`, `data-loading`, `data-corner-close`) เราไม่เพิ่ม `data-variant` และ `data-size` บน component ที่ต้นทางไม่ได้ใส่ เพราะกฎของต้นทางมี selector ที่ติด attribute สองชื่อนี้ของลูก (เช่น `group-has-data-[variant=ghost]/message`, `has-data-[size=sm]`)
- คำเตือนตอน dev ผ่าน `warnOnce`
- การแก้ a11y ที่ component ปัจจุบันมี ข้อที่ทำงานโดยไม่ต้องใช้ prop ของเราจึงเป็นข้อยกเว้นของกฎ "render เหมือนต้นทาง" ณ M2b มีเจ็ดข้อด้านล่าง (Button สองข้อ AlertDialog สองข้อ Calendar หนึ่งข้อ Checkbox หนึ่งข้อ Slider หนึ่งข้อ) แผนที่เพิ่มข้อยกเว้นต้องเพิ่มที่นี่ด้วย ทุกข้อต้องอยู่ในตาราง README:
  - Button: `render` element ที่มี `href` คง semantics ของลิงก์ (ไม่ใส่ `role="button"`) ส่วน `<a>` ที่ไม่มี `href` ยังเป็นปุ่มเหมือนต้นทาง และ `render` ที่เป็น tag อื่นตั้ง `nativeButton={false}` เองถ้าไม่ได้ส่งมา
  - AlertDialogCancel ได้ focus ก่อนเมื่อ dialog เปิด ยกเว้นเปิดด้วย touch ซึ่งคงพฤติกรรมของต้นทาง
  - AlertDialogMedia เป็น `aria-hidden`
  - Calendar: `CalendarDayButton` ส่ง `ref` ให้ `Button` (ต้นทางสร้าง ref และสั่ง focus ใน effect แต่ไม่ได้ผูก) ทำให้กดลูกศรแล้ว focus ย้ายไปวันใหม่ตามวงแหวน focus ไม่ค้างที่วันเดิม ไม่เปลี่ยน DOM หรือหน้าตา
  - Checkbox (M2b): เมื่อ `indeterminate` (ประกาศเป็น `aria-checked="mixed"`) indicator แสดงไอคอน minus แทนไอคอน check ของต้นทาง ตามสถานะของ Base UI จึงครอบคลุม checkbox `parent` ของ `CheckboxGroup` ด้วย เมื่อไม่ indeterminate เป็น DOM ของต้นทาง
  - Slider: `value` หรือ `defaultValue` ที่เป็นตัวเลข หรือไม่ส่งค่าเลย สร้าง thumb เดียว (ต้นทางสร้างสอง thumb จาก `[min, max]` ทั้งที่มีค่าเดียว ทำให้มี `role="slider"` สองตัวที่อ่านค่าเดียวกัน) อาร์เรย์ยังได้ thumb ตามจำนวนของมันเหมือนต้นทาง
  - Command (M2c): เนื้อหาใน `CommandEmpty` ที่เป็นข้อความล้วน (string, number, `emptyLabel`) ห่อด้วย `role="option" aria-disabled="true"` (listbox ที่มีแต่ข้อความล้ม axe `aria-required-children`); ลูกที่เป็น element คงของต้นทางและ a11y fix ไม่ครอบคลุม
  - Carousel (M2d): ปุ่ม `CarouselPrevious` และ `CarouselNext` ที่เลื่อนต่อไม่ได้ได้ `focusableWhenDisabled` ของ Base UI (เฉพาะตอนเลื่อนไม่ได้) จึงเป็น `aria-disabled="true"` แทน `disabled` ปุ่มที่ถือ focus อยู่เมื่อถึงสไลด์แรกหรือสุดท้ายจึงไม่ทำ focus หลุดไปที่หน้า และลูกศรซ้ายขวาของ carousel ยังทำงาน (ต้นทาง focus หลุดไป `body` และลูกศรไม่ทำงาน) ปุ่มที่เลื่อนไม่ได้อยู่ในลำดับ Tab หน้าตา disabled เท่าต้นทาง ปุ่มที่เลื่อนได้ และปุ่มที่ผู้ใช้ส่ง `disabled` เอง เป็น DOM ของต้นทาง ปุ่มที่ไม่เป็น `:disabled` แล้วจึงต้องแต่งด้วย `aria-disabled:` แทน `disabled:`
  - Tabs (M2d): `Tabs` ส่ง `orientation` ให้ Base UI Root (ต้นทางอ่านค่าแล้วตั้งแค่ `data-orientation`) ทำให้แนวตั้งได้ `aria-orientation="vertical"` และลูกศรขึ้นลงย้าย focus หน้าตาไม่เปลี่ยน
  - MessageScroller (M2d): เมื่อกดปุ่มกระโดดที่ถือ focus อยู่ focus ย้ายไป viewport (primitive ของต้นทางเรียก `blur()` ก่อนเลื่อน focus จึงหลุดไป `body`) เว้นแต่ `onClick` ของผู้ใช้เรียก `preventDefault` ปุ่มที่ไม่ได้ถือ focus ไม่ย้าย focus และหน้าตากับ DOM ไม่เปลี่ยน
  - Sidebar (M2c): `SidebarTrigger` มี `aria-expanded` (สถานะของแผงบน desktop หรือของ sheet บนมือถือ) และ `aria-controls` ที่ชี้ `id` ของแผง (เฉพาะ `Sidebar` แบบยุบได้ตัวแรกใต้ provider ได้ `id` บน `sidebar-container` หรือ `SheetContent` บนมือถือ จาก `useId` ของ provider หรือ `id` ของมันเอง ตัวอื่นไม่มี `id` เหมือนต้นทาง แบบ `collapsible="none"` ไม่ถูกชี้ และเมื่อไม่มีแผงให้ชี้ trigger ไม่ตั้งทั้งสอง attribute) variant ของปุ่มต้นทางทาสีปุ่มที่ `aria-expanded="true"` เป็นสถานะกด (ghost, outline, secondary) trigger จึงใช้ class ของ variant ที่ตัดชื่อ `aria-expanded:` ออก หน้าตาและ class ของผู้ใช้จึงเหมือนต้นทางทุก variant
  - Sidebar (M2c): แผงแบบ `offcanvas` ที่ยุบอยู่ตั้ง `inert` บน `sidebar-inner` และ `SidebarRail` ในแผงแบบ `offcanvas` เรนเดอร์ผ่าน portal ไปท้าย `sidebar-container` (นอกส่วนที่ inert, containing block เดิม ตำแหน่งเดิม) เพื่อให้ pointer เปิดแผงกลับได้ เป็นการย้ายตำแหน่งใน DOM ที่เป็นส่วนของ a11y fix นี้ แบบ `icon` และ `none` คง DOM ของต้นทาง
- พฤติกรรม promise ของ `AlertDialogAction` (เมื่อ `onClick` คืน promise ปุ่มแสดง loading, Cancel ถูกปิด, Escape ถูกกัน และ dialog ปิดเมื่อ resolve) ทำงานโดยไม่ต้องใช้ prop ของเราเช่นกัน แต่ไม่ใช่การแก้ a11y และไม่อยู่ในเจ็ดข้อข้างบน README ระบุไว้ตามจริง รอผู้ดูแลตัดสินว่าจะคงไว้ หรือให้ทำงานเฉพาะเมื่อส่ง prop ของเรา (ข้อ 3 ของการตัดสินใจใน `docs/superpowers/specs/2026-12-12-m2-inventory.md`)
- **directive ของต้นทาง:** ไฟล์ที่ต้นทางไม่มี `"use client"` ต้องไม่มีต่อไป และสิ่งที่ไฟล์นั้น export ต้องเรียกจาก server component ได้เหมือนเดิม (เช่น `buttonVariants()`) โค้ดที่ต้องใช้ hook, effect หรือ ref แยกไป `src/components/<name>-client.tsx` ซึ่งเป็น registry item `<name>-client` ของตัวเอง และไม่ import `<name>.tsx` ตัวอย่างคือ `button.tsx` กับ `button-client.tsx` `scripts/patches.test.ts` ตรวจว่า component ที่เราแก้คง directive ของต้นทาง และถ้าต้นทางไม่มี directive ก็ไม่เรียก hook ที่ไฟล์ต้นทางไม่ได้เรียก, `*-client.tsx` ทุกไฟล์ขึ้นต้นด้วย `"use client"` และมีเฉพาะสำหรับ component ที่อยู่ใน Patches ส่วนการที่ไฟล์ client ไม่ import `<name>.tsx` ตรวจด้วย lint `import/no-cycle` (เพิ่มเมื่อ 2026-12-15, M3b) component ที่เราเพิ่มเองขึ้นต้นด้วย `"use client"` เมื่อไฟล์เรียก hook, สร้างหรือส่ง ref หรือส่งฟังก์ชันที่สร้างในไฟล์ลงไปให้ element หรือ component (N1; ฟังก์ชันที่สร้างแล้วเรียกเองตอน render ไม่นับ) และ control ที่ element รับค่าไม่ใช่ field control ของ Base UI อ่าน label, description, error, invalid, disabled จาก `Field` ที่ครอบด้วย `useEnclosingField` โดย prop ของผู้เรียกชนะเสมอ (N2) (ค่าตั้งต้น M3b รอเจ้าของงานตรวจ)

**กติกาเมื่อชื่อซ้ำกับต้นทาง (ตาม D3):** ของต้นทางคงเดิม ของเราใช้ชื่อใหม่ สิ่งที่เราเพิ่มทุกจุดอยู่ในตาราง "Additions to shadcn" ของ README และชื่อของเดิมที่เปลี่ยนไปอยู่ในวิธีย้ายของ M4

### 6.5 Build และ registry

- ต่อ style: รวม map (6.3) แล้ว `transformStyle` ทุกไฟล์ เขียนเป็น `/r/base-<style>/<name>.json` รวม 8 ชุด
- client ตั้ง `"@athene-x": "https://athene-x.github.io/ui/r/{style}/{name}.json"` โปรเจกต์ที่ไม่ได้ใช้ style ของ shadcn ระบุ style ตรง ๆ ใน URL ได้ เช่น `…/r/base-nova/{name}.json`
- **ดัชนี:** ทุก folder `base-<style>` และ `radix-<style>` มี `registry.json` ของตัวเอง เพื่อให้ `shadcn search` และ `shadcn list` ใช้ได้
- **ค้างไว้ให้ CLI แปลง:** `IconPlaceholder`, `cn-menu-*`, `cn-rtl-flip` และ class เชิงกายภาพ build ของเราไม่แตะ
- **dependency ระหว่าง item:** ต้นทางเขียนชื่อเปล่า (`registryDependencies: ["button"]`) ซึ่งใน registry ภายนอกจะชี้ไป registry ของ shadcn build ต้องเขียนเป็น URL ของเราใน style เดียวกัน (ต่อยอดจาก `finalize` ปัจจุบัน)
  - (เพิ่มเมื่อ 2026-12-16, M3c) item ของเราใส่ใน `dependencies` ทุก package ที่ไฟล์ของ item import เป็นค่านอกเหนือ `tokens` พร้อมรุ่นหรือช่วงรุ่นที่ item ระบุ (`data-table`: `@tanstack/react-table@^9`; `kanban`: `@dnd-kit/react`, `@dnd-kit/dom`, `@dnd-kit/helpers` ที่ 0.5.3; `gantt` และ `gantt-dates`: `date-fns@4.4.0`, เพิ่มเมื่อ 2026-12-16, M3d) มี guard ใน `scripts/` ตรวจ (เพิ่มอย่างเดียว)
- **import:** ตอน fork ให้เปลี่ยน import ระหว่าง component ของต้นทาง (`@/registry/bases/base/...`) เป็นชื่อ package (`@athene-x/ui/...`) แล้ว build เขียนกลับเป็น alias ของ client ด้วย `toRegistryImports` เหมือนเดิม
- **ที่ติดตั้ง:** ตาม D2
- **item `tokens`:** โปรเจกต์ที่ไม่เคย `shadcn init` (เริ่มจาก `@import "tailwindcss"` เปล่า) ยังเป็นเป้าหมายที่รองรับเหมือนวันนี้ `tokens` จึงยังส่ง token มาตรฐานของ shadcn (ชุด neutral), `tw-animate-css` และ `shadcn/tailwind.css` พร้อมส่วนที่เราเพิ่ม (`--brand`, `--success`, `--warning` พร้อม foreground และ keyframes ของ loading) ทั้งหมดเป็นค่าเริ่มต้นใน `@layer base` ค่าของโปรเจกต์ชนะเสมอ ค่าเริ่มต้นอยู่ใต้ `:where(:root)` และ `:where(.dark)` เพื่อไม่ให้ CLI รวมเข้ากับกฎ `:root` และ `.dark` ของโปรเจกต์ (CLI จะแทน declaration ในกฎที่ selector ตรงกัน) และ item `tokens` ติด dependency `@base-ui/react`, `class-variance-authority`, `tw-animate-css` และ `shadcn` มาด้วย ที่ตัดออกคือ `--control-*`, `--surface-*`, `--popup-shadow` และ `--theme-font-*` (ข้อเสนอของผู้ร่าง)
- **ถอดออกจาก registry ใหม่:** item `theme-editorial`, `theme-soft`, `theme-bold` ย้ายไปเป็นตัวอย่างการแต่งจากฝั่ง client ใน demo app
  - (เพิ่มเมื่อ 2026-12-16, M4) theme ตัวอย่างใน demo app เลื่อนออกไปหลัง M4 (Q11 ของแผน M4): theme เดิมใช้ token ที่ถอดแล้ว (`--control-*`, `--surface-*`) จึงต้องเขียนใหม่ทั้งชุดบน token ของ shadcn `MIGRATION.md` บอกว่า theme เป็นของโปรเจกต์ และชี้ไฟล์เดิมที่ `41a44d5:packages/ui/legacy/themes/`
- **style ที่เราไม่ได้ build:**
  - `radix-<style>`: ส่งชุดเดียวกับ `base-<style>` (engine เป็น Base UI ไม่ว่ากรณีใด) เป็นข้อเสนอของผู้ร่าง
  - `new-york`, `default`: ไม่รองรับ README บอกให้ระบุ style ใน URL
- **URL เดิม:** ถอดออกตาม D1 build ไม่เขียน `/r/<name>.json` ที่ระดับบนสุดอีก (ยกเว้น `registry.json` ที่เป็นดัชนี)
- **package ไอคอน:** README ระบุว่าโปรเจกต์ต้องมี package ของ `iconLibrary` ที่ตั้งไว้ ไอคอนทุกตัวที่เราเพิ่มต้องระบุชื่อครบทุก library ที่ `IconPlaceholder` ของต้นทางรองรับ (lucide, tabler, hugeicons, phosphor, remixicon)

### 6.6 การพัฒนาใน repo

- ต้นทางใน `src` มีชื่อ `cn-*` ตอน dev จึงแปลงด้วยตัวเดียวกับ build (Vite plugin ที่เรียก `transformStyle`) โดยเลือก style ด้วย env `ATHENE_STYLE` (ค่าเริ่มต้น `nova`) เปลี่ยน style ต้องเปิด Storybook ใหม่ ไม่ใช้วิธีโหลดไฟล์ style เป็น CSS เพราะกฎแบบ `.style-nova .cn-button` มี specificity สูงกว่า class ที่ client ส่งมา ผลตอน dev จึงจะต่างจากที่ client ได้
- `IconPlaceholder` สำหรับ dev เป็น component ภายใน repo ที่ render ไอคอนของ library เดียว ไม่เข้า registry
- งานทำบน branch แยก `main` ยังเป็นของเดิมจนถึง M4 เพราะ push เข้า `main` deploy registry ทันที

### 6.7 การทดสอบ

1. **ครบกฎ:** ทุกชื่อ `cn-*` ที่เราเพิ่มต้องมีกฎในทุก style ส่วนชื่อที่มีอยู่ใน source ของต้นทางอาจว่างได้ เพราะต้นทางเองมีราว 60 ชื่อที่ไม่มีกฎโดยตั้งใจ และผล build ต้องไม่มี `cn-*` เหลือนอกรายการที่ยอมให้เหลือ (`LEFTOVER_NAMES` ใน `scripts/build-registry.ts`) ซึ่งคือชื่อที่ CLI แปลง กับ `cn-calendar-caption`, `cn-calendar-caption-label`, `cn-calendar-dropdown-root`, `cn-input-otp` และ `cn-toast` ที่ JSON ของ shadcn เองก็เหลือไว้ (อยู่นอก `className` และ `cva`) อยู่ใน `pnpm check`
2. **ตรงต้นทาง:** ไฟล์ที่ยังไม่แก้ ผล build ของเราต้องตรงกับ JSON ที่ shadcn เผยแพร่ใน style เดียวกัน ใช้ยืนยัน M1 และหลังอัปเดตต้นทาง (ต้องใช้ network จึงไม่อยู่ใน `pnpm check`)
3. **พฤติกรรม:** story ที่มี `play` รันใน style อ้างอิงหนึ่งตัว คือ `nova` ผ่าน `referencePlay` (`src/internal/story.ts`) ที่คืน `play` เฉพาะใน style อ้างอิงและ `undefined` ใน style อื่น ค่า pixel ใน story ผูกกับ style นี้
4. **ทุก style:** ทุก story render ได้และผ่าน a11y ในทั้ง 8 style โดยไม่รัน `play` ตัดสินด้วย token ชุด neutral ของ item `tokens` ทั้ง light และ dark dark ของสิ่งที่เราเพิ่มตรวจด้วย story `Matrix` (ทุกค่าของ prop ที่เพิ่ม) กับคู่ dark ที่สร้างด้วย `inDark` (เช่น `MatrixDark`) กฎของต้นทางที่ไม่ผ่านจัดการตาม D5: ถ้าเป็น (ก) ให้ปิดเฉพาะกฎ axe ข้อนั้นใน story นั้น และบันทึกในรายการข้อยกเว้นไฟล์เดียวที่รีวิวได้
   **story ของเราทดสอบสิ่งที่เราเพิ่ม:** variant ของต้นทางที่กฎของต้นทางเองไม่ผ่าน axe (มีข้อยกเว้นบันทึกไว้สำหรับ example ของมัน) ไม่ render ใน story ที่มองเห็นของเรา พร้อม comment บอกเหตุผล (เช่น `destructive` ของ Button และ Badge) container ที่ `hidden` ใช้ได้เฉพาะข้อตรวจที่ไม่เกี่ยวกับหน้าตา หรือ markup ที่จงใจผิดเพื่อทดสอบคำเตือนตอน dev พร้อม comment และไม่ทับกฎของต้นทางเพื่อให้ผ่าน
5. **ติดตั้งจริง:** `registry:test` สร้าง client อย่างน้อยสองแบบ (`base-nova` + lucide และ `base-lyra` + tabler + `rtl`) ตัวหนึ่งเริ่มจาก CSS เปล่า อีกตัวมี theme ของตัวเองแล้ว เหมือน test ปัจจุบัน) ติดตั้งจาก URL แบบ `{style}` แล้วตรวจว่าไม่มี `IconPlaceholder` และ `cn-*` เหลือ, typecheck ผ่าน และ CSS ของโปรเจกต์ไม่ถูกทับ

### 6.8 กติกาของ repo ที่เปลี่ยน

ตามต้นทางเพื่อให้ diff เล็ก คู่มือของทีมต้องแก้ตามใน M4

| เรื่อง             | เดิม                               | ใหม่                                               |
| ---------------- | --------------------------------- | ------------------------------------------------- |
| class ทิศทาง      | เชิงตรรกะ (`ps-`, `pe-`) ใน source | เชิงกายภาพใน source ให้ CLI แปลงเมื่อ client ตั้ง `rtl` |
| `cn`             | `@athene-x/ui/lib/utils`          | `import { cn } from "cn"`                         |
| ไอคอน            | import จาก Tabler ตรง ๆ           | `IconPlaceholder` ระบุชื่อครบทุก library              |
| หน้าตา            | class ใน component                | ชื่อ `cn-*` + กฎในไฟล์ style                         |
| theme            | `data-theme` + token ควบคุม        | ไม่มี เป็นของ client                                 |
| import ของ React | `import type * as React`          | ตามต้นทางในไฟล์ที่ fork                               |

(เพิ่มเมื่อ 2026-12-14, M3a) แถว class ทิศทางใช้กับไฟล์ที่มีต้นทาง component ที่เราเพิ่มเองใช้ class เชิงตรรกะ (`ms-`, `ps-`, `start-`, `border-s`, `text-start`) เพราะไม่มี diff กับต้นทางให้รักษา (ค่าตั้งต้น M12 รอเจ้าของงานตรวจ)

## 7. ลำดับงาน

- **M0 ฐาน** branch, `vendor-upstream` พร้อมสำเนาต้นฉบับและ license, build ต่อ style, test "ครบกฎ", Storybook ที่สลับ style ได้, `IconPlaceholder` สำหรับ dev
- **M1 ต้นทางล้วนผ่าน registry ของเรา** component ทั้ง 64 ตัวยังไม่แก้ ผ่าน test "ตรงต้นทาง" และ "ติดตั้งจริง" จุดนี้พิสูจน์สายการผลิตทั้งหมดก่อนใส่อะไรของเรา
- **M2 ใส่แบบของเรา** เริ่มด้วยรายการ prop ที่ชนครบทุก component แล้วทำทีละกลุ่ม (form, overlay, menu, แสดงข้อมูล, layout, chat/AI) แต่ละกลุ่ม: แก้ engine, กฎของเราครบ 8 style, ย้าย story, README
- **M3 component ที่เราเพิ่มเอง 15 ตัว** เขียนในรูป `cn-*` พร้อมกฎครบ 8 style
- **M4 เปลี่ยนผ่าน** merge เข้า `main` (URL เดิมหายไปพร้อมกัน ตาม D1), README, คู่มือของทีม, วิธีย้ายสำหรับโปรเจกต์ที่ติดตั้งแล้ว (เปลี่ยน URL ใน `components.json`, ติดตั้งซ้ำ, ตาราง prop ที่เปลี่ยน) และแจ้งโปรเจกต์ภายในที่รับผลก่อน merge

(เพิ่มเมื่อ 2026-12-16, M4) ฝั่ง branch ทำตามแผน M4; การ merge และการแจ้งโปรเจกต์ภายในเป็นของเจ้าของงาน

## 8. ปล่อยให้ผู้ลงมือ

- รูปของ `vendor-upstream` และวิธี merge สามทาง
- รายการชื่อที่ CLI แปลง (ดูจากสิ่งที่เหลือใน JSON ที่ shadcn เผยแพร่)
- ยืนยันว่า CLI ลบ import ของ `IconPlaceholder` ไม่ว่า path ใด ถ้าไม่ ให้ build เขียน path เป็นของต้นทาง
- การจัด project ของ Vitest สำหรับ test ข้อ 3 และ 4
- style อ้างอิงของ test เปลี่ยนได้ถ้ามีเหตุผล
- ลำดับกลุ่มใน M2

## 9. ความเสี่ยง

- **ปริมาณกฎของเรา** จำนวนชื่อที่เราเพิ่มคูณ 8 style ยังไม่รู้จนกว่าจะทำรายการใน M2
- **ต้นทางเปลี่ยนรูป** ชื่อ `cn-*` และไฟล์ style เป็นของภายในของ shadcn อาจถูกเปลี่ยนชื่อได้ จึง pin commit และมี test "ตรงต้นทาง"
- **ไอคอน 5 library** ทุกไอคอนที่เราเพิ่มต้องหาชื่อที่ตรงกันครบ
- **Badge** สีที่เราเพิ่ม (`brand`, `success`, `warning`) และ `appearance` ไม่มีกฎของต้นทาง จึงต้องเขียนกฎสีเองครบทุก style ใช้ได้แค่กฎรูปร่างของต้นทาง

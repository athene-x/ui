import assert from "node:assert/strict"
import { test } from "node:test"

import {
  applyMask,
  caretIndex,
  extract,
  fitSlots,
  formatRaw,
  isMaskComplete,
  isValidThaiId,
  maskPattern,
  masks,
  slotCount,
  unmask,
} from "../src/lib/mask.ts"

const samples = {
  thaiMobile: { raw: "0812345678", formatted: "081-234-5678" },
  thaiLandline: { raw: "021234567", formatted: "02-123-4567" },
  thaiId: { raw: "1234567890121", formatted: "1-2345-67890-12-1" },
  card: { raw: "4242424242424242", formatted: "4242 4242 4242 4242" },
} as const

const presets = Object.keys(samples) as (keyof typeof samples)[]

test("masks holds the Thai presets", () => {
  assert.deepEqual(masks, {
    thaiMobile: "###-###-####",
    thaiLandline: "##-###-####",
    thaiId: "#-####-#####-##-#",
    card: "#### #### #### ####",
  })
})

test("slotCount counts every token and no literal", () => {
  assert.equal(slotCount(""), 0)
  assert.equal(slotCount("---"), 0)
  assert.equal(slotCount("#A*"), 3)
  assert.equal(slotCount("+66 ## ### ####"), 9)
  assert.equal(slotCount("a-#"), 1)
  assert.deepEqual(
    presets.map((name) => slotCount(masks[name])),
    [10, 9, 13, 16]
  )
})

test("extract reads raw, formatted and half-typed text alike", () => {
  const mask = masks.thaiMobile
  assert.deepEqual(extract(mask, ""), { raw: "", overflow: false })
  assert.deepEqual(extract(mask, "0812345678"), {
    raw: "0812345678",
    overflow: false,
  })
  assert.deepEqual(extract(mask, "081-234-5678"), {
    raw: "0812345678",
    overflow: false,
  })
  assert.deepEqual(extract(mask, "081-2"), { raw: "0812", overflow: false })
  assert.deepEqual(extract(mask, "081-"), { raw: "081", overflow: false })
})

test("extract skips characters that fit no slot", () => {
  assert.equal(extract("###-###", "0a8 1--2/3x4").raw, "081234")
  assert.equal(extract("###", "abc").raw, "")
  assert.equal(extract("###", "-.-").raw, "")
})

test("extract matches each token type", () => {
  assert.equal(extract("###", "1a2b3").raw, "123")
  assert.equal(extract("AAA", "1a2B3c").raw, "aBc")
  assert.equal(extract("****", "a1-B_2").raw, "a1B2")
  assert.equal(extract("AAA-####", "ab1c234").raw, "abc234")
  // Only Latin letters and ASCII digits fit, whatever the token.
  assert.equal(extract("AAA", "กขค").raw, "")
  assert.equal(extract("***", "é١").raw, "")
})

test("extract stores Thai numerals as ASCII digits", () => {
  assert.equal(extract("###", "๐๕๙").raw, "059")
  assert.equal(extract("**-**", "a๑-๒b").raw, "a12b")
  assert.deepEqual(extract("###", "๑๒๓๔"), { raw: "123", overflow: true })
})

test("extract keeps literal digits out of the value", () => {
  const mask = "+66 ## ### ####"
  assert.equal(extract(mask, "+66 81 234 5678").raw, "812345678")
  assert.equal(extract(mask, "812345678").raw, "812345678")
  assert.equal(extract(mask, "+66 6").raw, "6")
  assert.equal(extract(mask, "+66").raw, "")
})

test("extract reports overflow only for a character that would have fit", () => {
  assert.equal(extract("###", "123").overflow, false)
  assert.equal(extract("###", "1234").overflow, true)
  assert.equal(extract("###", "123a").overflow, false)
  assert.equal(extract("###", "123-").overflow, false)
  assert.equal(extract("AAA", "abc1").overflow, false)
  assert.equal(extract("AAA", "abcd").overflow, true)
  // The last slot decides what counts as fitting.
  assert.equal(extract("A#", "a1b").overflow, false)
  assert.equal(extract("A#", "a12").overflow, true)
  assert.deepEqual(extract(masks.thaiMobile, "081-2394-5678"), {
    raw: "0812394567",
    overflow: true,
  })
})

test("extract reports overflow in a mask that ends with a literal", () => {
  assert.deepEqual(extract("(##)", "(12)"), { raw: "12", overflow: false })
  assert.deepEqual(extract("(##)", "(12)3"), { raw: "12", overflow: true })
  // A character typed in the middle pushes the last one out.
  assert.deepEqual(extract("(##)", "(132)"), { raw: "13", overflow: true })
  assert.deepEqual(extract("##%", "123"), { raw: "12", overflow: true })
  assert.deepEqual(extract("##%", "12a"), { raw: "12", overflow: false })
})

test("extract with a mask that has no slots keeps nothing", () => {
  assert.deepEqual(extract("---", "1-2"), { raw: "", overflow: false })
  assert.deepEqual(extract("", "123"), { raw: "", overflow: false })
})

test("applyMask formats a raw value", () => {
  for (const name of presets) {
    assert.equal(
      applyMask(masks[name], samples[name].raw),
      samples[name].formatted
    )
  }
  assert.equal(applyMask("AAA-####", "abc1234"), "abc-1234")
  assert.equal(applyMask("+66 ## ### ####", "812345678"), "+66 81 234 5678")
})

test("applyMask leaves a formatted value as it is", () => {
  for (const name of presets) {
    const { formatted } = samples[name]
    assert.equal(applyMask(masks[name], formatted), formatted)
  }
  assert.equal(applyMask("+66 ## ### ####", "+66 81 234"), "+66 81 234")
})

test("applyMask leaves off the literals after the last character", () => {
  const mask = masks.thaiMobile
  assert.equal(applyMask(mask, ""), "")
  assert.equal(applyMask(mask, "0"), "0")
  assert.equal(applyMask(mask, "081"), "081")
  assert.equal(applyMask(mask, "081-"), "081")
  assert.equal(applyMask(mask, "0812"), "081-2")
  assert.equal(applyMask("+66 ##", ""), "")
  assert.equal(applyMask("+66 ##", "8"), "+66 8")
  assert.equal(applyMask("(##)", "1"), "(1")
})

test("a complete value gets the literals the mask ends with", () => {
  assert.equal(applyMask("(##)", "12"), "(12)")
  assert.equal(applyMask("(##)", "(12)"), "(12)")
  assert.equal(applyMask("## kg", "75"), "75 kg")
  assert.equal(applyMask("## kg", "7"), "7")
  for (const mask of ["(##)", "## kg", "A-#!"]) {
    const full = applyMask(mask, "a1b2c3".repeat(2))
    assert.match(full, new RegExp(`^(?:${maskPattern(mask)})$`, "v"), mask)
    assert.equal(isMaskComplete(mask, full), true)
  }
})

test("formatRaw and fitSlots read a raw value, so literal digits survive", () => {
  assert.equal(unmask("0#-###", "0123"), "123")
  assert.equal(fitSlots("0#-###", "0123"), "0123")
  assert.equal(formatRaw("0#-###", "0123"), "00-123")
  assert.equal(fitSlots("##0##", "1205"), "1205")
  assert.equal(formatRaw("##0##", "1205"), "12005")
  assert.equal(unmask("##0##", formatRaw("##0##", "1205")), "1205")
  assert.equal(fitSlots("###-###", "0x8๑-2345678"), "081234")
  assert.equal(fitSlots("A#", "1a2"), "a2")
  assert.equal(fitSlots("---", "123"), "")
  assert.equal(formatRaw("---", "123"), "")
  assert.equal(formatRaw(masks.thaiMobile, "0812345678"), "081-234-5678")
  assert.equal(formatRaw(masks.thaiMobile, "0812"), "081-2")
})

test("applyMask drops what doesn't fit and what is past the last slot", () => {
  assert.equal(applyMask("###-###", "0x8 1/2,3.4"), "081-234")
  assert.equal(applyMask("###-###", "0812345678"), "081-234")
  assert.equal(applyMask("###", "๑๒๓"), "123")
  assert.equal(applyMask("---", "123"), "")
  assert.equal(applyMask("", "123"), "")
})

test("unmask strips literals and anything that doesn't fit", () => {
  for (const name of presets) {
    const { raw, formatted } = samples[name]
    assert.equal(unmask(masks[name], formatted), raw)
    assert.equal(unmask(masks[name], raw), raw)
  }
  assert.equal(unmask(masks.thaiMobile, ""), "")
  assert.equal(unmask(masks.thaiMobile, " 081 234 5678 "), "0812345678")
  assert.equal(unmask(masks.thaiMobile, "081-234-56789999"), "0812345678")
  assert.equal(unmask(masks.thaiMobile, "๐๘๑-๒๓๔"), "081234")
  assert.equal(unmask("AAA-####", "abc-12"), "abc12")
})

test("unmask never returns more characters than the mask has slots", () => {
  for (const mask of ["", "---", "#", "(##)", "A-*-#", masks.card]) {
    const raw = unmask(mask, "a1b2c3d4e5f6g7h8i9j0k1l2m3n4")
    assert.ok(raw.length <= slotCount(mask), `${mask} gave ${raw}`)
  }
})

test("caretIndex puts the caret straight after the counted character", () => {
  const mask = masks.thaiMobile
  const at = (count: number) => caretIndex(mask, 12, count)
  // 081-234-5678: before a literal, not after it.
  assert.deepEqual(
    [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(at),
    [1, 2, 3, 5, 6, 7, 9, 10, 11, 12]
  )
  assert.equal(caretIndex("+66 ##", 6, 1), 5)
  assert.equal(caretIndex("+66 ##", 6, 2), 6)
})

test("caretIndex with no characters goes to the first slot", () => {
  assert.equal(caretIndex(masks.thaiMobile, 12, 0), 0)
  assert.equal(caretIndex("+66 ##", 6, 0), 4)
  // An empty field has no prefix to step over.
  assert.equal(caretIndex("+66 ##", 0, 0), 0)
  assert.equal(caretIndex("---", 0, 0), 0)
  assert.equal(caretIndex("", 0, 0), 0)
})

test("caretIndex past the last slot goes to the end of the text", () => {
  assert.equal(caretIndex(masks.thaiMobile, 12, 11), 12)
  assert.equal(caretIndex(masks.thaiMobile, 5, 99), 5)
  assert.equal(caretIndex("---", 0, 1), 0)
})

test("isMaskComplete is true once every slot is filled", () => {
  for (const name of presets) {
    const { raw, formatted } = samples[name]
    assert.equal(isMaskComplete(masks[name], raw), true)
    assert.equal(isMaskComplete(masks[name], formatted), true)
    assert.equal(isMaskComplete(masks[name], raw.slice(0, -1)), false)
    assert.equal(isMaskComplete(masks[name], formatted.slice(0, -1)), false)
    assert.equal(isMaskComplete(masks[name], `${raw}9`), true)
    assert.equal(isMaskComplete(masks[name], ""), false)
  }
  assert.equal(isMaskComplete("AAA-####", "abc-123x"), false)
  assert.equal(isMaskComplete("AAA-####", "abc-1234"), true)
})

// Browsers compile a `pattern` attribute anchored and with the `v` flag.
function asPattern(mask: string) {
  return new RegExp(`^(?:${maskPattern(mask)})$`, "v")
}

test("maskPattern matches a complete value only", () => {
  for (const name of presets) {
    const { raw, formatted } = samples[name]
    const pattern = asPattern(masks[name])
    assert.equal(pattern.test(formatted), true)
    assert.equal(pattern.test(formatted.slice(0, -1)), false)
    assert.equal(pattern.test(`${formatted}1`), false)
    assert.equal(pattern.test(raw), false)
    assert.equal(pattern.test(""), false)
  }
})

test("maskPattern translates each token type", () => {
  assert.equal(maskPattern("#A*"), "[0-9][A-Za-z][A-Za-z0-9]")
  assert.equal(maskPattern(""), "")
  const pattern = asPattern("A-#-*")
  assert.equal(pattern.test("x-1-y"), true)
  assert.equal(pattern.test("x-1-2"), true)
  assert.equal(pattern.test("1-1-y"), false)
  assert.equal(pattern.test("x-x-y"), false)
  assert.equal(pattern.test("x-1-_"), false)
  // The pattern is ASCII only, as the stored value is.
  assert.equal(asPattern("#").test("๑"), false)
})

test("maskPattern escapes literals that mean something in a pattern", () => {
  assert.equal(
    maskPattern("+66 (##) #/#.#"),
    String.raw`\+66 \([0-9][0-9]\) [0-9]\/[0-9]\.[0-9]`
  )
  const literals = " !\"$%&'()+,-./:;<=>?@[\\]^_`{|}~กé"
  for (const literal of literals) {
    const pattern = asPattern(`#${literal}#`)
    assert.equal(pattern.test(`1${literal}2`), true, `literal ${literal}`)
    assert.equal(pattern.test("1x2"), false, `literal ${literal}`)
  }
})

test("isValidThaiId checks the last digit", () => {
  assert.equal(isValidThaiId("1234567890121"), true)
  assert.equal(isValidThaiId("1-2345-67890-12-1"), true)
  assert.equal(isValidThaiId("๑-๒๓๔๕-๖๗๘๙๐-๑๒-๑"), true)
  for (const last of [0, 2, 3, 4, 5, 6, 7, 8, 9]) {
    assert.equal(isValidThaiId(`123456789012${last}`), false)
  }
  // Remainder 1 gives a check digit of 10, which is written as 0.
  assert.equal(isValidThaiId("1234567890180"), true)
  assert.equal(isValidThaiId("1234567890181"), false)
})

test("isValidThaiId needs exactly 13 digits", () => {
  assert.equal(isValidThaiId(""), false)
  assert.equal(isValidThaiId("123456789012"), false)
  assert.equal(isValidThaiId("12345678901210"), false)
  assert.equal(isValidThaiId("1-2345-67890-12"), false)
  assert.equal(isValidThaiId("abcdefghijklm"), false)
})

test("a pasted number with the prefix's digits but not its + still loses the prefix", () => {
  const mask = "+66 ##-###-####"
  assert.equal(unmask(mask, "66812345678"), "812345678")
  assert.equal(applyMask(mask, "66812345678"), "+66 81-234-5678")
  assert.equal(unmask(mask, " 66 81 234 5678"), "812345678")
  // A value that only starts with the same digits fits the slots: kept.
  assert.equal(unmask(mask, "668123456"), "668123456")
  assert.equal(unmask(mask, "6"), "6")
  assert.equal(unmask(mask, "+66 81-234-5678"), "812345678")
  // A mask with no letters or digits before its first slot is unchanged.
  assert.equal(unmask("###-###-####", "0812345678"), "0812345678")
})

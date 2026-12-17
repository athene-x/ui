/**
 * Mask helpers shared by MaskedInput and by server code that formats or
 * cleans stored values, so they live outside the client component.
 *
 * Mask tokens: `#` a digit, `A` a Latin letter, `*` a letter or digit.
 * Any other character is a literal that is inserted for the person.
 */

const patternTokens: Record<string, string> = {
  "#": "[0-9]",
  A: "[A-Za-z]",
  "*": "[A-Za-z0-9]",
}

const tokens: Record<string, RegExp> = Object.fromEntries(
  Object.entries(patternTokens).map(([token, pattern]) => [
    token,
    new RegExp(`^${pattern}$`),
  ])
)

/** Common masks for Thai apps. */
const masks = {
  /** Mobile number, `081-234-5678`. */
  thaiMobile: "###-###-####",
  /** Bangkok landline, `02-123-4567`. */
  thaiLandline: "##-###-####",
  /** National ID or company tax ID, `1-2345-67890-12-3`. */
  thaiId: "#-####-#####-##-#",
  /** Payment card number, `4242 4242 4242 4242`. */
  card: "#### #### #### ####",
} as const

function isSlot(char: string) {
  return char in tokens
}

function slotCount(mask: string) {
  return [...mask].filter(isSlot).length
}

// Thai keyboards can type Thai numerals (๐–๙); store them as ASCII digits.
function toAsciiDigits(text: string) {
  return text.replace(/[๐-๙]/g, (digit) => String(digit.charCodeAt(0) - 0x0e50))
}

/**
 * A number pasted as `66812345678` carries the digits of a `+66 ` prefix
 * without its `+`, so the walk below would read them as the first digits of
 * the value. When the text starts with the prefix's letters and digits and
 * has more of them than the slots hold, they are that prefix and are taken
 * off. A value that only starts with the same digits fits the slots, so it
 * is kept.
 */
function withoutBarePrefix(mask: string, text: string) {
  const chars = [...mask]
  const firstSlot = chars.findIndex(isSlot)
  const leading = firstSlot === -1 ? chars : chars.slice(0, firstSlot)
  const prefix = leading.filter((char) => /[A-Za-z0-9]/.test(char)).join("")
  const trimmed = text.trimStart()
  if (prefix === "" || !trimmed.startsWith(prefix)) return text
  const count = (trimmed.match(/[A-Za-z0-9]/g) ?? []).length
  return count > slotCount(mask) && count - prefix.length <= slotCount(mask)
    ? trimmed.slice(prefix.length)
    : text
}

/**
 * Walks `text` against the mask, keeping characters that fit a slot and
 * skipping literals and anything that doesn't fit. Walking in step with the
 * mask (rather than filtering) keeps literal digits such as a `+66` prefix
 * out of the value. `overflow` is true when more fitting characters followed
 * than the mask has slots.
 */
function extract(mask: string, text: string) {
  const chars = [...mask]
  const lastSlot = chars.filter(isSlot).at(-1)
  let position = 0
  let raw = ""
  let overflow = false
  for (const char of withoutBarePrefix(mask, toAsciiDigits(text))) {
    const literal = chars[position]
    if (literal !== undefined && !isSlot(literal) && char === literal) {
      position++
      continue
    }
    while (position < chars.length && !isSlot(chars[position]!)) position++
    // Past the last slot, including the literals a mask may end with.
    const slot = chars[position] ?? lastSlot
    if (slot === undefined || !tokens[slot]!.test(char)) continue
    if (position < chars.length) {
      raw += char
      position++
    } else {
      overflow = true
    }
  }
  return { raw, overflow }
}

/**
 * Keeps the characters of a raw value that fit the mask's slots, in order.
 * Unlike `unmask` it never reads a character as a literal, so a raw value
 * survives masks whose literals are digits or letters, such as `0#-###`.
 */
function fitSlots(mask: string, raw: string) {
  const slots = [...mask].filter(isSlot)
  let fitted = ""
  for (const char of toAsciiDigits(raw)) {
    const slot = slots[fitted.length]
    if (slot === undefined) break
    if (tokens[slot]!.test(char)) fitted += char
  }
  return fitted
}

/**
 * Formats a value that is already raw. Literals after the last character are
 * left off, so a half-typed value has no trailing separator; a complete one
 * gets the literals the mask ends with, such as the `)` of `(##)`.
 */
function formatRaw(mask: string, raw: string) {
  const fitted = fitSlots(mask, raw)
  if (fitted === "") return ""
  const complete = fitted.length === slotCount(mask)
  let formatted = ""
  let index = 0
  for (const char of mask) {
    if (index >= fitted.length && !complete) break
    formatted += isSlot(char) ? fitted[index++] : char
  }
  return formatted
}

/**
 * Formats a raw or formatted value with the mask:
 * `applyMask("###-###-####", "0812345678")` gives `081-234-5678`.
 */
function applyMask(mask: string, value: string) {
  return formatRaw(mask, unmask(mask, value))
}

/**
 * Strips the mask's literals and anything that doesn't fit:
 * `unmask("###-###-####", "081-234-5678")` gives `0812345678`.
 * Use it on the server, since a form submits the formatted text.
 */
function unmask(mask: string, text: string) {
  return extract(mask, text).raw
}

/**
 * Where the caret goes in the formatted text after `count` characters of the
 * value: straight after the last one, before any literal that follows it.
 */
function caretIndex(mask: string, formattedLength: number, count: number) {
  const chars = [...mask]
  if (count === 0) {
    return Math.min(Math.max(chars.findIndex(isSlot), 0), formattedLength)
  }
  let seen = 0
  for (let index = 0; index < chars.length; index++) {
    if (isSlot(chars[index]!) && ++seen === count) return index + 1
  }
  return formattedLength
}

/** Whether `value` fills every slot of the mask. */
function isMaskComplete(mask: string, value: string) {
  return unmask(mask, value).length === slotCount(mask)
}

/**
 * A native `pattern` that only matches a complete value, so an unfinished
 * one fails validation with `patternMismatch`.
 */
function maskPattern(mask: string) {
  return [...mask]
    .map(
      (char) =>
        patternTokens[char] ??
        char.replace(/[\\^$.*+?()[\]{}|/]/g, (c) => `\\${c}`)
    )
    .join("")
}

/**
 * Checks the last digit of a Thai national ID or company tax ID. Accepts the
 * formatted or raw value.
 */
function isValidThaiId(value: string) {
  const digits = toAsciiDigits(value).replace(/\D/g, "")
  if (digits.length !== 13) return false
  let sum = 0
  for (let index = 0; index < 12; index++) {
    sum += Number(digits[index]) * (13 - index)
  }
  return (11 - (sum % 11)) % 10 === Number(digits[12])
}

export {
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
}

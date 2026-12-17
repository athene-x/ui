const units = ["byte", "kilobyte", "megabyte", "gigabyte"] as const

/**
 * Turns a byte count into text such as "1,023 bytes", "1.5 kB" or "10 GB"
 * (English, one decimal at most, gigabytes the largest unit).
 */
function formatFileSize(bytes: number): string {
  let value = bytes
  let unit = 0
  // Compares the value as it will be written, so a size just under the next
  // unit (1,048,575 bytes) reads "1 MB", not "1,024 kB".
  while (rounded(value, unit) >= 1024 && unit < units.length - 1) {
    value /= 1024
    unit += 1
  }
  return new Intl.NumberFormat("en", {
    style: "unit",
    unit: units[unit],
    unitDisplay: unit === 0 ? "long" : "short",
    maximumFractionDigits: unit === 0 ? 0 : 1,
  }).format(value)
}

/** The value rounded as `formatFileSize` writes it in that unit. */
function rounded(value: number, unit: number) {
  return unit === 0 ? Math.round(value) : Math.round(value * 10) / 10
}

export { formatFileSize }

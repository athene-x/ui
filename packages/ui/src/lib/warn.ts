// The messages already logged. The registry's own browser tests clear the set
// between tests through this global key; nothing is exported, so a client has
// no reset to call by accident.
const warned: Set<string> = ((
  globalThis as { [key: symbol]: Set<string> | undefined }
)[Symbol.for("athene-x.warn-once")] ??= new Set<string>())

/**
 * Logs a development warning about how a component is used, once per
 * message, so a check that runs on every render doesn't flood the console.
 * Does nothing in production.
 */
function warnOnce(message: string, ...details: unknown[]) {
  if (process.env.NODE_ENV === "production" || warned.has(message)) return
  warned.add(message)
  console.warn(message, ...details)
}

export { warnOnce }

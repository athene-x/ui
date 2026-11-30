const warned = new Set<string>()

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

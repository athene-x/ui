import { useMemo } from "react"
import type * as React from "react"

/**
 * One ref callback that fills several refs, such as a component's own ref
 * and the one its caller passed. A callback ref's cleanup function is kept:
 * it runs when the node goes, and refs without one are set to null.
 */
function mergeRefs<T>(
  ...refs: (React.Ref<T> | undefined)[]
): React.RefCallback<T> {
  return (node) => {
    const cleanups = refs.map((ref) => {
      if (typeof ref === "function") {
        const cleanup = ref(node)
        return typeof cleanup === "function" ? cleanup : () => ref(null)
      }
      if (!ref) return undefined
      ref.current = node
      return () => {
        ref.current = null
      }
    })
    return () => {
      for (const cleanup of cleanups) cleanup?.()
    }
  }
}

/**
 * `mergeRefs` that stays the same callback while its refs do. A new callback
 * on every render would detach and re-attach each ref every time.
 */
function useMergedRefs<T>(
  first?: React.Ref<T>,
  second?: React.Ref<T>,
  third?: React.Ref<T>
): React.RefCallback<T> {
  return useMemo(() => mergeRefs(first, second, third), [first, second, third])
}

export { mergeRefs, useMergedRefs }

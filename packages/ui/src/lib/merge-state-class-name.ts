import { cn } from "@workspace/ui/lib/utils"

export function mergeStateClassName<State>(
  baseClassName: string,
  className: string | ((state: State) => string | undefined) | undefined
) {
  if (typeof className === "function") {
    return (state: State) => cn(baseClassName, className(state))
  }

  return cn(baseClassName, className)
}

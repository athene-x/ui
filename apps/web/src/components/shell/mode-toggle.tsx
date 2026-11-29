"use client"

import { useTheme } from "next-themes"
import { useSyncExternalStore } from "react"

import { Label } from "@athene-x/ui/components/label"
import { Switch } from "@athene-x/ui/components/switch"

const subscribe = () => () => {}

// The resolved mode is only available in the browser after hydration.
function useMounted() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  )
}

export function ModeToggle() {
  const { resolvedTheme, setTheme } = useTheme()
  const mounted = useMounted()
  const isDark = mounted && resolvedTheme === "dark"

  return (
    <div className="flex items-center gap-2">
      <Label htmlFor="dark-mode" className="sr-only md:not-sr-only">
        Dark mode
      </Label>
      <Switch
        id="dark-mode"
        size="sm"
        checked={isDark}
        disabled={!mounted}
        onCheckedChange={(checked) => setTheme(checked ? "dark" : "light")}
      />
    </div>
  )
}

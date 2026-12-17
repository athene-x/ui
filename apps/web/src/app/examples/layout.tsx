import type * as React from "react"

import { Toaster as SonnerToaster } from "@athene-x/ui/components/sonner"
import { Toaster } from "@athene-x/ui/components/toast"

// The toast and sonner examples call toast(): each needs its own Toaster,
// which the app's shell is not around a lone example to provide.
export default function ExampleLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      {children}
      <Toaster />
      <SonnerToaster />
    </>
  )
}

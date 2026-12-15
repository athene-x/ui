import type * as React from "react"

import { Toaster } from "@athene-x/ui/components/toast"

// The toast examples call toast(); the app's shell, which holds the Toaster
// elsewhere, is not around a lone example.
export default function ExampleLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      {children}
      <Toaster />
    </>
  )
}

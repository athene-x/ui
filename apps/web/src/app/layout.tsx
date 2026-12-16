import { Geist_Mono, Inter } from "next/font/google"
import type * as React from "react"

import {
  DirectionProvider,
  type TextDirection,
} from "@athene-x/ui/components/direction"
import { cn } from "@athene-x/ui/lib/utils"

import { ThemeProvider } from "@/components/theme-provider"

import "./globals.css"

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-app-sans",
})

const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-app-mono",
})

const direction: TextDirection = "ltr"

// The style this build resolves (STYLE, set in next.config.ts): its class
// turns on the `style-<style>:` variant that upstream's examples use.
const styleClass = `style-${process.env.ATHENE_STYLE}`

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      dir={direction}
      suppressHydrationWarning
      className={cn(
        "font-sans antialiased",
        styleClass,
        inter.variable,
        fontMono.variable
      )}
    >
      <body>
        <DirectionProvider direction={direction}>
          <ThemeProvider>{children}</ThemeProvider>
        </DirectionProvider>
      </body>
    </html>
  )
}

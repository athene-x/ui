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

// Where this page was rendered, read by scripts/check-hydration.ts: the time
// zone and locale of the server (or of the build, for a prerendered page),
// so the check can confirm the browser's differ from them.
function renderZone() {
  const { timeZone, locale } = Intl.DateTimeFormat().resolvedOptions()
  return `${timeZone} ${locale}`
}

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
      <head>
        <meta name="render-zone" content={renderZone()} />
      </head>
      <body>
        <DirectionProvider direction={direction}>
          <ThemeProvider>{children}</ThemeProvider>
        </DirectionProvider>
      </body>
    </html>
  )
}

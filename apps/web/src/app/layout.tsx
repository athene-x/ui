import { Geist_Mono, Inter } from "next/font/google"
import { cookies } from "next/headers"
import type * as React from "react"

import {
  DirectionProvider,
  type TextDirection,
} from "@athene-x/ui/components/direction"
import { cn } from "@athene-x/ui/lib/utils"

import { ThemeProvider } from "@/components/theme-provider"
import { parseStyle, STYLE_COOKIE, styleClass } from "@/lib/theme"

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

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const style = parseStyle((await cookies()).get(STYLE_COOKIE)?.value)

  return (
    <html
      lang="en"
      dir={direction}
      suppressHydrationWarning
      className={cn(
        "font-sans antialiased",
        // Set on the server so the first paint already uses the chosen style.
        styleClass(style),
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

import {
  Fraunces,
  Geist_Mono,
  Inter,
  Nunito,
  Space_Grotesk,
} from "next/font/google"
import { cookies } from "next/headers"
import type * as React from "react"

import {
  DirectionProvider,
  type TextDirection,
} from "@athene-x/ui/components/direction"
import { cn } from "@athene-x/ui/lib/utils"

import { ThemeProvider } from "@/components/theme-provider"
import { parseTheme, THEME_COOKIE } from "@/lib/theme"

import "./globals.css"

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-app-sans",
})

const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-app-mono",
})

// Fonts the themes in @athene-x/ui/themes refer to.
const fontSerif = Fraunces({
  subsets: ["latin"],
  variable: "--font-app-serif",
})

const fontRounded = Nunito({
  subsets: ["latin"],
  variable: "--font-app-rounded",
})

const fontGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-app-grotesk",
})

const direction: TextDirection = "ltr"

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const theme = parseTheme((await cookies()).get(THEME_COOKIE)?.value)

  return (
    <html
      lang="en"
      dir={direction}
      suppressHydrationWarning
      // Set on the server so the first paint already uses the chosen theme.
      data-theme={theme === "default" ? undefined : theme}
      className={cn(
        "font-sans antialiased",
        inter.variable,
        fontMono.variable,
        fontSerif.variable,
        fontRounded.variable,
        fontGrotesk.variable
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

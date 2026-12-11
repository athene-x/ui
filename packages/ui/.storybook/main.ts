import type { StorybookConfig } from "@storybook/react-vite"

import { STYLES, type StyleName } from "../scripts/style.ts"
import { atheneStyle } from "../scripts/vite-style-plugin.ts"

function styleFromEnv(): StyleName {
  const style = process.env.ATHENE_STYLE ?? "nova"
  if (!(STYLES as readonly string[]).includes(style)) {
    throw new Error(
      `ATHENE_STYLE must be one of ${STYLES.join(", ")}; got "${style}"`
    )
  }
  return style as StyleName
}

const config: StorybookConfig = {
  framework: "@storybook/react-vite",
  stories: ["../src/**/*.stories.tsx"],
  addons: ["@storybook/addon-a11y", "@storybook/addon-vitest"],
  // Vitest adds one atheneStyle per project (vitest.config.ts). Adding it
  // here as well would transform first and give every project this style.
  viteFinal(viteConfig) {
    if (process.env.VITEST) {
      return viteConfig
    }
    return {
      ...viteConfig,
      plugins: [
        ...(viteConfig.plugins ?? []),
        atheneStyle({ style: styleFromEnv() }),
      ],
    }
  },
}

export default config

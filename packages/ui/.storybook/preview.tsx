import type { Preview } from "@storybook/react-vite"

import "../src/styles/globals.css"
import "../src/themes/editorial.css"
import "../src/themes/soft.css"
import "../src/themes/bold.css"

const preview: Preview = {
  parameters: {
    a11y: { test: "error" },
  },
  globalTypes: {
    theme: {
      description: "Color theme",
      toolbar: {
        title: "Theme",
        icon: "mirror",
        items: [
          { value: "light", title: "Light" },
          { value: "dark", title: "Dark" },
        ],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: {
    theme: "light",
  },
  decorators: [
    (Story, context) => {
      document.documentElement.classList.toggle(
        "dark",
        context.globals.theme === "dark"
      )

      return (
        <div className="bg-background p-4 font-sans text-foreground antialiased">
          <Story />
        </div>
      )
    },
  ],
}

export default preview

import type { Preview } from "@storybook/react-vite"

import "./preview.css"

const preview: Preview = {
  parameters: {
    a11y: {
      test: "error",
      // The Example scaffold's title (src/internal/example.tsx) is dev-only
      // page chrome, not a shipped component. The selector matches only that
      // title div, never anything inside [data-slot="example-content"].
      context: {
        exclude: ['[data-slot="example"] > div:not([data-slot])'],
      },
    },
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

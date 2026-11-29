import type { Meta, StoryObj } from "@storybook/react-vite"
import { expect, userEvent, waitFor } from "storybook/test"

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@athene-x/ui/components/accordion"

const meta = {
  title: "Components/Accordion",
  component: Accordion<string>,
} satisfies Meta<typeof Accordion<string>>

export default meta
type Story = StoryObj<typeof meta>

function Questions() {
  return (
    <>
      <AccordionItem value="theme">
        <AccordionTrigger headingLevel={2}>
          Where can I change the theme?
        </AccordionTrigger>
        <AccordionContent>
          Use the Theme dropdown in the header.
        </AccordionContent>
      </AccordionItem>
      <AccordionItem value="mode">
        <AccordionTrigger headingLevel={2}>
          Where can I change dark mode?
        </AccordionTrigger>
        <AccordionContent>
          Use the Dark mode switch in the header.
        </AccordionContent>
      </AccordionItem>
      <AccordionItem value="admin" disabled>
        <AccordionTrigger headingLevel={2}>
          Can I change the workspace default?
        </AccordionTrigger>
        <AccordionContent>Ask the workspace administrator.</AccordionContent>
      </AccordionItem>
    </>
  )
}

export const Single: Story = {
  render: (args) => (
    <Accordion {...args} className="max-w-sm">
      <Questions />
    </Accordion>
  ),
  play: async ({ canvas }) => {
    const theme = canvas.getByRole("button", {
      name: "Where can I change the theme?",
    })
    const mode = canvas.getByRole("button", {
      name: "Where can I change dark mode?",
    })
    const disabled = canvas.getByRole("button", {
      name: "Can I change the workspace default?",
    })
    await expect(theme.closest("h2")).not.toBeNull()
    await expect(theme.getBoundingClientRect().height).toBe(36)
    await userEvent.tab()
    await expect(theme).toHaveFocus()
    await userEvent.keyboard(" ")
    await expect(theme).toHaveAttribute("aria-expanded", "true")
    await userEvent.tab()
    await expect(mode).toHaveFocus()
    await userEvent.keyboard("{Enter}")
    await expect(theme).toHaveAttribute("aria-expanded", "false")
    const panel = await canvas.findByRole("region", {
      name: "Where can I change dark mode?",
    })
    await expect(mode).toHaveAttribute("aria-controls", panel.id)
    await waitFor(() =>
      expect(panel.getBoundingClientRect().height).toBeGreaterThan(20)
    )
    await expect(disabled).toBeDisabled()
  },
}

export const Multiple: Story = {
  args: { multiple: true, defaultValue: ["theme"], variant: "plain" },
  render: (args) => (
    <Accordion {...args}>
      <Questions />
    </Accordion>
  ),
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole("region", { name: "Where can I change the theme?" })
    ).toBeVisible()
    await userEvent.click(
      canvas.getByRole("button", { name: "Where can I change dark mode?" })
    )
    await expect(canvas.getAllByRole("region")).toHaveLength(2)
  },
}

export const Themed: Story = {
  globals: { theme: "dark" },
  render: () => (
    <div className="flex flex-wrap gap-2">
      {(["bold", "soft", "editorial"] as const).map((theme) => (
        <div
          key={theme}
          data-theme={theme}
          className="w-36 bg-background p-2 text-foreground"
        >
          <Accordion defaultValue={["details"]}>
            <AccordionItem value="details">
              <AccordionTrigger>รายละเอียดธีม {theme}</AccordionTrigger>
              <AccordionContent>ข้อมูลการตั้งค่าพื้นที่ทำงาน</AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvas }) => {
    await expect(document.documentElement).toHaveClass("dark")
    const regions = canvas.getAllByRole("region")
    await expect(
      regions.map(
        (region) =>
          getComputedStyle(region.closest("[data-slot=accordion]")!)
            .borderTopWidth
      )
    ).toEqual(["2px", "1px", "1px"])
    for (const region of regions) {
      await expect(region.scrollWidth).toBe(region.clientWidth)
    }
  },
}

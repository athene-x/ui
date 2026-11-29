import type { Meta, StoryObj } from "@storybook/react-vite"
import { IconFileText, IconX } from "@tabler/icons-react"
import { useState } from "react"
import { expect, userEvent, within } from "storybook/test"

import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentGroup,
  AttachmentMedia,
  AttachmentTitle,
  AttachmentTrigger,
} from "@athene-x/ui/components/attachment"

const meta = {
  title: "Components/Attachment",
  component: Attachment,
} satisfies Meta<typeof Attachment>
export default meta
type Story = StoryObj<typeof meta>

export const Actions: Story = {
  render: function Example() {
    const [opened, setOpened] = useState(false)
    const [removed, setRemoved] = useState(false)
    return (
      <div className="grid w-60 gap-2">
        {!removed && (
          <Attachment size="sm" className="w-full">
            <AttachmentMedia>
              <IconFileText aria-hidden="true" />
            </AttachmentMedia>
            <AttachmentContent>
              <AttachmentTitle>
                CustomerNotificationPreferencesWithoutSpaces.csv
              </AttachmentTitle>
              <AttachmentDescription>1.4 KB</AttachmentDescription>
            </AttachmentContent>
            <AttachmentTrigger
              openLabel="Open export"
              onClick={() => setOpened(true)}
            />
            <AttachmentActions>
              <AttachmentAction
                actionLabel="Remove export"
                onClick={() => setRemoved(true)}
              >
                <IconX aria-hidden="true" />
              </AttachmentAction>
            </AttachmentActions>
          </Attachment>
        )}
        {opened && <p>Preview opened</p>}
        {removed && <p>Attachment removed</p>}
      </div>
    )
  },
  play: async ({ canvas }) => {
    const title = canvas.getByText(/WithoutSpaces/)
    const card = title.closest('[data-slot="attachment"]')!
    const open = canvas.getByRole("button", { name: "Open export" })
    const remove = canvas.getByRole("button", { name: "Remove export" })
    await expect(getComputedStyle(card).paddingLeft).toBe("16px")
    await expect(getComputedStyle(title).fontSize).toBe("16px")
    await expect(title.scrollWidth).toBeLessThanOrEqual(title.clientWidth)
    await userEvent.tab()
    await expect(open).toHaveFocus()
    await expect(getComputedStyle(open).boxShadow).not.toBe("none")
    await userEvent.keyboard("{Enter}")
    await expect(canvas.getByText("Preview opened")).toBeVisible()
    await userEvent.click(remove)
    await expect(canvas.getByText("Attachment removed")).toBeVisible()
    await expect(
      canvas.queryByRole("button", { name: "Open export" })
    ).toBeNull()
  },
}

export const UploadStates: Story = {
  render: () => (
    <AttachmentGroup className="w-72">
      <Attachment state="idle" size="xs">
        <AttachmentTitle>Waiting.csv</AttachmentTitle>
      </Attachment>
      <Attachment state="uploading" uploadingLabel="กำลังอัปโหลด">
        <AttachmentTitle>Uploading.csv</AttachmentTitle>
      </Attachment>
      <Attachment state="processing">
        <AttachmentTitle>Processing.csv</AttachmentTitle>
      </Attachment>
      <Attachment state="error" size="sm">
        <AttachmentTitle>Retry.csv</AttachmentTitle>
      </Attachment>
      <Attachment state="done" doneLabel="Uploaded">
        <AttachmentTitle>Finished.csv</AttachmentTitle>
      </Attachment>
    </AttachmentGroup>
  ),
  play: async ({ canvas }) => {
    const waiting = canvas.getByText("Ready to upload")
    const loading = canvas.getByText("กำลังอัปโหลด")
    const processing = canvas.getByText("Processing")
    const error = canvas.getByText("Upload failed")
    const done = canvas.getByText("Uploaded")
    await expect(getComputedStyle(waiting.parentElement!).borderTopStyle).toBe(
      "dashed"
    )
    await expect(getComputedStyle(waiting.parentElement!).paddingLeft).toBe(
      "12px"
    )
    await expect(loading.parentElement).toHaveAttribute("aria-busy", "true")
    await expect(processing.parentElement).toHaveAttribute("aria-busy", "true")
    await expect(error).toBeVisible()
    await expect(done.parentElement).not.toHaveAttribute("aria-busy")
  },
}

function documentTheme(theme: "bold" | "soft" | "editorial") {
  return () => {
    const html = document.documentElement
    const previous = html.dataset.theme
    html.dataset.theme = theme
    return () => {
      if (previous === undefined) delete html.dataset.theme
      else html.dataset.theme = previous
    }
  }
}

export const Themed: Story = {
  globals: { theme: "dark" },
  beforeEach: documentTheme("bold"),
  render: () => (
    <Attachment orientation="vertical">
      <AttachmentMedia variant="image">
        <img
          src="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"
          alt="Sample preview"
        />
      </AttachmentMedia>
      <AttachmentContent>
        <AttachmentTitle>Sample.gif</AttachmentTitle>
      </AttachmentContent>
      <AttachmentTrigger
        render={<a href="#sample" aria-label="Open attachment" />}
      />
    </Attachment>
  ),
  play: async ({ canvas }) => {
    const link = canvas.getByRole("link", { name: "Open attachment" })
    const node = link.closest<HTMLElement>('[data-slot="attachment"]')!
    const image = within(node).getByRole("img", { name: "Sample preview" })
    const html = document.documentElement
    await expect(html).toHaveClass("dark")
    await expect(getComputedStyle(node).flexDirection).toBe("column")
    await expect(getComputedStyle(node).paddingLeft).toBe("24px")
    await expect(getComputedStyle(node).borderTopWidth).toBe(
      getComputedStyle(html).getPropertyValue("--surface-border-width").trim()
    )
    await expect(getComputedStyle(image).objectFit).toBe("cover")
    await userEvent.tab()
    await expect(link).toHaveFocus()
  },
}
export const SoftTheme: Story = { ...Themed, beforeEach: documentTheme("soft") }
export const EditorialTheme: Story = {
  ...Themed,
  beforeEach: documentTheme("editorial"),
}

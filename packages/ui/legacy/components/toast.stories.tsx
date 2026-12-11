import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import type * as React from "react"
import { expect, screen, userEvent, waitFor, within } from "storybook/test"

import { Button } from "@athene-x/ui/components/button"
import {
  Toaster,
  createToastManager,
  toast,
  useToastManager,
} from "@athene-x/ui/components/toast"

const meta = {
  title: "Components/Toast",
  component: Toaster,
  parameters: {
    a11y: {
      // Base UI uses hidden focus guards to enter and exit the notification region.
      context: { exclude: ["[data-base-ui-focus-guard]"] },
    },
  },
} satisfies Meta<typeof Toaster>

export default meta
type Story = StoryObj<typeof meta>

function StoryToaster(props: React.ComponentProps<typeof Toaster>) {
  const [manager] = useState(() => createToastManager())
  return <Toaster toastManager={manager} timeout={0} {...props} />
}

function Publish({
  children,
  options,
}: {
  children: React.ReactNode
  options: Parameters<ReturnType<typeof useToastManager>["add"]>[0]
}) {
  const manager = useToastManager()
  return <Button onClick={() => manager.add(options)}>{children}</Button>
}

export const Keyboard: Story = {
  render: () => (
    <StoryToaster closeLabel="ปิด" notificationsLabel="การแจ้งเตือน">
      <Publish
        options={{
          title: "บันทึกสำเร็จ",
          description: "แก้ไขแล้ว",
          type: "success",
        }}
      >
        Save changes
      </Publish>
    </StoryToaster>
  ),
  play: async ({ canvas }) => {
    const trigger = canvas.getByRole("button", { name: "Save changes" })
    await userEvent.tab()
    await userEvent.keyboard("{Enter}")
    const region = await screen.findByRole("region", { name: "การแจ้งเตือน" })
    const message = within(region).getByRole("dialog", { name: "บันทึกสำเร็จ" })
    await expect(message).toHaveAccessibleDescription("แก้ไขแล้ว")
    await expect(
      getComputedStyle(within(message).getByRole("heading")).fontSize
    ).toBe("16px")
    await expect(trigger).toHaveFocus()
    await userEvent.keyboard("{F6}")
    await expect(region).toHaveFocus()
    const close = within(message).getByRole("button", { name: "ปิด" })
    await userEvent.tab()
    await userEvent.tab()
    await expect(close).toHaveFocus()
    await userEvent.keyboard("{Enter}")
    await waitFor(() => expect(message).not.toBeInTheDocument())
    await expect(trigger).toHaveFocus()
  },
}

function PendingAction() {
  const manager = useToastManager()
  return (
    <Button
      onClick={() => {
        const id = manager.add({
          title: "Preparing export",
          type: "loading",
          actionProps: {
            children: "Cancel export",
            onClick: () =>
              manager.update(id, {
                title: "Export canceled",
                type: "info",
                actionProps: undefined,
              }),
          },
        })
      }}
    >
      Export
    </Button>
  )
}

export const UpdateWithAction: Story = {
  render: () => (
    <StoryToaster>
      <PendingAction />
    </StoryToaster>
  ),
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Export" }))
    const pending = await screen.findByRole("dialog", {
      name: "Preparing export",
    })
    await expect(pending).toHaveAttribute("data-type", "loading")
    const cancel = within(pending).getByRole("button", {
      name: "Cancel export",
    })
    await expect(getComputedStyle(cancel).height).toBe("32px")
    await userEvent.click(cancel)
    const completed = await screen.findByRole("dialog", {
      name: "Export canceled",
    })
    await expect(completed).toBe(pending)
    await expect(completed).toHaveAttribute("data-type", "info")
    const icon = completed.querySelector("[data-slot=toast-icon] svg")!
    await expect(getComputedStyle(icon).color).not.toBe(
      getComputedStyle(completed).color
    )
    await expect(
      within(completed).queryByRole("button", { name: "Cancel export" })
    ).toBeNull()
  },
}

export const AutoDismiss: Story = {
  render: () => (
    <StoryToaster timeout={350} toastLabel="Update">
      <Publish options={{ description: "Search index refreshed" }}>
        Refresh
      </Publish>
    </StoryToaster>
  ),
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Refresh" }))
    const message = await screen.findByRole("dialog", { name: "Update" })
    await expect(message).toHaveAccessibleDescription("Search index refreshed")
    await expect(getComputedStyle(message).position).toBe("relative")
    await waitFor(() => expect(message).not.toBeInTheDocument())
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
    <StoryToaster limit={1}>
      <div className="flex gap-2">
        <Publish options={{ title: "Review the report", type: "warning" }}>
          Review
        </Publish>
        <Publish
          options={{
            title: "Could not export",
            description: "CustomerNotificationPreferencesWithoutSpaces".repeat(
              4
            ),
            priority: "high",
            type: "error",
          }}
        >
          Fail
        </Publish>
      </div>
    </StoryToaster>
  ),
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Review" }))
    const first = await screen.findByRole("dialog", {
      name: "Review the report",
    })
    await userEvent.click(canvas.getByRole("button", { name: "Fail" }))
    await expect(await screen.findByRole("alert")).toHaveTextContent(
      "Could not export"
    )
    await userEvent.keyboard("{F6}")
    const error = await screen.findByRole("alertdialog", {
      name: "Could not export",
    })
    await expect(first).not.toBeVisible()
    const html = document.documentElement
    const theme = getComputedStyle(html)
    await expect(html).toHaveClass("dark")
    await expect(getComputedStyle(error).borderTopWidth).toBe(
      theme.getPropertyValue("--surface-border-width").trim()
    )
    await expect(getComputedStyle(error).boxShadow).not.toBe("none")
    await expect(error.scrollWidth).toBe(error.clientWidth)
    await userEvent.click(
      within(error).getByRole("button", { name: "Dismiss notification" })
    )
    await waitFor(() => expect(error).not.toBeInTheDocument())
    await expect(first).toBeVisible()
  },
}

export const SoftTheme: Story = { ...Themed, beforeEach: documentTheme("soft") }
export const EditorialTheme: Story = {
  ...Themed,
  beforeEach: documentTheme("editorial"),
}

const types = ["success", "info", "warning", "error", "loading", "billing"]

export const Types: Story = {
  render: () => (
    <StoryToaster>
      <div className="flex flex-wrap gap-2">
        {types.map((type) => (
          <Publish key={type} options={{ title: `${type} message`, type }}>
            {type}
          </Publish>
        ))}
      </div>
    </StoryToaster>
  ),
  play: async ({ canvas }) => {
    for (const type of types) {
      await userEvent.click(canvas.getByRole("button", { name: type }))
      const message = await screen.findByRole("dialog", {
        name: `${type} message`,
      })
      await expect(message).toHaveAttribute("data-slot", "toast")
      await expect(message).toHaveAttribute("data-type", type)
      const icon = message.querySelector("[data-slot=toast-icon]")
      if (type === "billing") {
        // A type of your own has no icon.
        await expect(icon).toBeNull()
      } else {
        await expect(icon).toHaveAttribute("aria-hidden", "true")
        await expect(icon!.querySelector("svg")).not.toBeNull()
      }
      // No description, so the toast isn't described by an empty element.
      await expect(
        message.querySelector("[data-slot=toast-description]")
      ).toBeNull()
    }
    // Older toasts wait behind the provider's limit of three.
    await expect(screen.getAllByRole("dialog")).toHaveLength(3)
  },
}

export const DefaultManager: Story = {
  render: () => (
    <Toaster timeout={0}>
      <Button onClick={() => toast.add({ title: "Copied the link" })}>
        Copy link
      </Button>
    </Toaster>
  ),
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Copy link" }))
    const region = await screen.findByRole("region", { name: "Notifications" })
    const message = await within(region).findByRole("dialog", {
      name: "Copied the link",
    })
    // `toast` works outside React, so close it the same way.
    toast.close()
    await waitFor(() => expect(message).not.toBeInTheDocument())
  },
}

import type { Meta, StoryObj } from "@storybook/react-vite"
import { useState } from "react"
import { expect, fn, spyOn, userEvent, waitFor } from "storybook/test"

import {
  FileUpload,
  FileUploadItem,
  FileUploadList,
} from "@athene-x/ui/components/file-upload"

const meta = {
  title: "Components/FileUpload",
  component: FileUpload,
} satisfies Meta<typeof FileUpload>

export default meta
type Story = StoryObj<typeof meta>

const MB = 1024 * 1024
const box = (element: Element) => element.getBoundingClientRect()

function file(name: string, bytes: number, type: string) {
  return new File([new Uint8Array(bytes)], name, { type })
}

const zoneOf = (root: HTMLElement) =>
  root.querySelector<HTMLElement>("[data-slot=file-upload]")!
const inputOf = (root: HTMLElement) =>
  root.querySelector<HTMLInputElement>("input[type=file]")!

function drag(target: Element, type: string, files: File[]) {
  const data = new DataTransfer()
  for (const item of files) data.items.add(item)
  target.dispatchEvent(
    new DragEvent(type, { dataTransfer: data, bubbles: true, cancelable: true })
  )
}

function spyConsole() {
  const warn = spyOn(console, "warn")
  const error = spyOn(console, "error")
  return () => {
    warn.mockRestore()
    error.mockRestore()
  }
}

export const Choose: Story = {
  beforeEach: spyConsole,
  args: { onFilesAdd: fn(), hint: "PDF or JPG, up to 10 MB" },
  render: (args) => (
    <div className="w-[28rem]">
      <FileUpload {...args} />
    </div>
  ),
  play: async ({ args, canvas, canvasElement }) => {
    const button = canvas.getByRole("button", { name: "Choose files" })
    await expect(box(button).height).toBe(36)
    await expect(button).toHaveAccessibleDescription("PDF or JPG, up to 10 MB")
    await expect(canvas.getByText("or drag them here")).toBeVisible()
    const input = inputOf(canvasElement)
    await expect(input).not.toBeVisible()
    await expect(input).toHaveAttribute("multiple")
    const click = spyOn(input, "click").mockImplementation(() => {})
    await userEvent.click(button)
    await expect(click).toHaveBeenCalled()
    click.mockRestore()

    const report = file("report.pdf", 2 * MB, "application/pdf")
    await userEvent.upload(input, [report])
    await expect(args.onFilesAdd).toHaveBeenCalledWith([report])
    await expect(input.value).toBe("")
    await expect(console.warn).not.toHaveBeenCalled()
    await expect(console.error).not.toHaveBeenCalled()
  },
}

export const Validation: Story = {
  args: {
    onFilesAdd: fn(),
    onFilesReject: fn(),
    accept: ".pdf,image/*",
    maxSize: MB,
  },
  render: (args) => (
    <div className="w-[28rem]">
      <FileUpload {...args} />
    </div>
  ),
  play: async ({ args, canvas, canvasElement }) => {
    const input = inputOf(canvasElement)
    await expect(input).toHaveAttribute("accept", ".pdf,image/*")
    const big = file("contract.PDF", 2 * MB, "application/pdf")
    const notes = file("notes.txt", 10, "text/plain")
    const photo = file("photo.png", 1000, "image/png")
    await userEvent.upload(input, [big, notes, photo], { applyAccept: false })
    await expect(args.onFilesAdd).toHaveBeenCalledWith([photo])
    await expect(args.onFilesReject).toHaveBeenCalledWith([
      { file: big, reason: "size" },
      { file: notes, reason: "type" },
    ])
    const errors = canvasElement.querySelector(
      "[data-slot=file-upload-errors]"
    )!
    await expect(errors).toHaveTextContent("contract.PDF is larger than 1 MB.")
    await expect(errors).toHaveTextContent(
      "notes.txt isn't an accepted file type."
    )
    const button = canvas.getByRole("button", { name: "Choose files" })
    await expect(button).toHaveAttribute("aria-invalid", "true")
    await expect(button).toHaveAccessibleDescription(/contract\.PDF is larger/)
    await expect(zoneOf(canvasElement)).toHaveAttribute("data-invalid")

    await userEvent.upload(input, [photo])
    await expect(errors).toBeEmptyDOMElement()
    await expect(button).not.toHaveAttribute("aria-invalid")
  },
}

export const Limit: Story = {
  args: { onFilesAdd: fn(), maxFiles: 3, fileCount: 2 },
  render: (args) => (
    <div className="flex w-[28rem] flex-col gap-4">
      <FileUpload {...args} />
      <FileUpload {...args} fileCount={3} aria-label="Full" />
    </div>
  ),
  play: async ({ args, canvas, canvasElement }) => {
    const [first, full] = canvasElement.querySelectorAll<HTMLElement>(
      "[data-slot=file-upload]"
    )
    const a = file("a.pdf", 10, "application/pdf")
    const b = file("b.pdf", 10, "application/pdf")
    await userEvent.upload(inputOf(first!), [a, b])
    await expect(args.onFilesAdd).toHaveBeenCalledWith([a])
    await expect(first).toHaveTextContent("You can add up to 3 files.")
    await expect(full).toHaveAttribute("data-disabled")
    const [, fullButton] = canvas.getAllByRole("button", {
      name: "Choose files",
    })
    await expect(fullButton).toBeDisabled()
  },
}

export const DragAndDrop: Story = {
  args: { onFilesAdd: fn() },
  render: (args) => (
    <div className="w-[28rem]">
      <FileUpload {...args} />
    </div>
  ),
  play: async ({ args, canvas, canvasElement }) => {
    const zone = zoneOf(canvasElement)
    const photo = file("photo.jpg", 2000, "image/jpeg")
    drag(zone, "dragenter", [photo])
    await waitFor(() => expect(zone).toHaveAttribute("data-dragging"))
    await expect(canvas.getByText("Drop to add")).toBeVisible()
    await expect(getComputedStyle(zone).borderStyle).toBe("solid")
    const button = canvas.getByRole("button", { name: "Choose files" })
    drag(button, "dragenter", [photo])
    drag(zone, "dragleave", [photo])
    await expect(zone).toHaveAttribute("data-dragging")
    drag(button, "dragover", [photo])
    drag(button, "drop", [photo])
    await waitFor(() => expect(zone).not.toHaveAttribute("data-dragging"))
    await expect(args.onFilesAdd).toHaveBeenCalledWith([photo])
    await expect(canvas.getByText("or drag them here")).toBeVisible()
  },
}

export const NonFileDrag: Story = {
  args: { onFilesAdd: fn() },
  render: (args) => (
    <div className="w-[28rem]">
      <FileUpload {...args} />
    </div>
  ),
  play: async ({ args, canvasElement }) => {
    const zone = zoneOf(canvasElement)
    const text = new DataTransfer()
    text.setData("text/plain", "Dragged text")
    const enter = new DragEvent("dragenter", {
      dataTransfer: text,
      bubbles: true,
      cancelable: true,
    })
    zone.dispatchEvent(enter)
    const over = new DragEvent("dragover", {
      dataTransfer: text,
      bubbles: true,
      cancelable: true,
    })
    zone.dispatchEvent(over)
    // Left alone, so the browser treats dragged text as it would anywhere else.
    await expect(enter.defaultPrevented).toBe(false)
    await expect(over.defaultPrevented).toBe(false)
    await expect(zone).not.toHaveAttribute("data-dragging")
    await expect(args.onFilesAdd).not.toHaveBeenCalled()
  },
}

export const SingleFile: Story = {
  args: { onFilesAdd: fn(), multiple: false },
  render: (args) => (
    <div className="w-[28rem]">
      <FileUpload {...args} />
    </div>
  ),
  play: async ({ args, canvas, canvasElement }) => {
    await expect(
      canvas.getByRole("button", { name: "Choose a file" })
    ).toBeVisible()
    await expect(inputOf(canvasElement)).not.toHaveAttribute("multiple")
    const a = file("a.pdf", 10, "application/pdf")
    drag(zoneOf(canvasElement), "drop", [
      a,
      file("b.pdf", 10, "application/pdf"),
    ])
    await expect(args.onFilesAdd).toHaveBeenCalledWith([a])
    await expect(zoneOf(canvasElement)).toHaveTextContent("You can add 1 file.")
  },
}

export const SharedErrorMessage: Story = {
  beforeEach: spyConsole,
  args: { onFilesReject: fn(), accept: "image/*" },
  render: (args) => (
    <div className="w-[28rem]">
      <FileUpload
        {...args}
        typeErrorLabel={() => "Only images can be added."}
      />
    </div>
  ),
  play: async ({ args, canvasElement }) => {
    const notes = file("notes.txt", 10, "text/plain")
    const report = file("report.pdf", 10, "application/pdf")
    await userEvent.upload(inputOf(canvasElement), [notes, report], {
      applyAccept: false,
    })
    await expect(args.onFilesReject).toHaveBeenCalledWith([
      { file: notes, reason: "type" },
      { file: report, reason: "type" },
    ])
    const errors = canvasElement.querySelector(
      "[data-slot=file-upload-errors]"
    )!
    // One line for a message that several files share, and no duplicate keys.
    await expect(console.error).not.toHaveBeenCalled()
    await expect(errors.children).toHaveLength(1)
    await expect(errors).toHaveTextContent(/^Only images can be added\.$/)
  },
}

const itemActions = { onRemove: fn(), onRetry: fn() }

export const Items: Story = {
  render: () => (
    <FileUploadList className="w-[28rem]" aria-label="Uploads">
      <FileUploadItem
        name="report.pdf"
        size={2.4 * MB}
        type="application/pdf"
        state="uploading"
        progress={40}
        onRemove={itemActions.onRemove}
      />
      <FileUploadItem
        name="scan.png"
        size={812_000}
        type="image/png"
        state="processing"
      />
      <FileUploadItem
        name="contract.pdf"
        size={500}
        state="error"
        errorMessage="The connection dropped. Try again."
        onRetry={itemActions.onRetry}
        onRemove={itemActions.onRemove}
      />
      <FileUploadItem
        name="ใบเสนอราคาผู้ขายรายใหม่-ฉบับแก้ไขครั้งที่สาม-REF-0000000000000000001.pdf"
        size={30 * MB}
        onRemove={itemActions.onRemove}
      />
    </FileUploadList>
  ),
  play: async ({ canvas }) => {
    const args = itemActions
    const list = canvas.getByRole("list", { name: "Uploads" })
    const [uploading, processing, failed, long] =
      canvas.getAllByRole("listitem")
    const progress = canvas.getByRole("progressbar", {
      name: "Uploading report.pdf",
    })
    await expect(progress).toHaveAttribute("aria-valuenow", "40")
    await expect(uploading).toHaveTextContent("2.4 MB")
    await expect(uploading).toHaveTextContent("Uploading")
    await userEvent.click(
      canvas.getByRole("button", { name: "Cancel upload of report.pdf" })
    )
    await expect(args.onRemove).toHaveBeenCalledTimes(1)
    await expect(processing).toHaveTextContent("Processing")
    await expect(processing!.querySelector("[aria-busy]")).not.toBeNull()
    await expect(processing!.querySelector("button")).toBeNull()
    await expect(failed).toHaveTextContent("The connection dropped. Try again.")
    await userEvent.click(
      canvas.getByRole("button", { name: "Retry contract.pdf" })
    )
    await expect(args.onRetry).toHaveBeenCalledTimes(1)
    await expect(failed).toHaveTextContent("500 bytes")
    await expect(list.scrollWidth).toBe(list.clientWidth)
    await expect(long).toHaveTextContent("30 MB")
    const title = long!.querySelector("[data-slot=attachment-title]")!
    await expect(box(title).height).toBeGreaterThan(30)
  },
}

type Upload = { id: number; file: File; progress: number }

export const Workflow: Story = {
  render: function Uploader() {
    const [uploads, setUploads] = useState<Upload[]>([])
    return (
      <div className="flex w-[28rem] flex-col gap-3">
        <FileUpload
          maxFiles={2}
          fileCount={uploads.length}
          hint="Up to 2 files"
          onFilesAdd={(files) =>
            setUploads((current) => [
              ...current,
              ...files.map((added, index) => ({
                id: current.length + index,
                file: added,
                progress: 100,
              })),
            ])
          }
        />
        {uploads.length > 0 && (
          <FileUploadList aria-label="Uploads">
            {uploads.map((upload) => (
              <FileUploadItem
                key={upload.id}
                name={upload.file.name}
                size={upload.file.size}
                type={upload.file.type}
                onRemove={() =>
                  setUploads((current) =>
                    current.filter((item) => item.id !== upload.id)
                  )
                }
              />
            ))}
          </FileUploadList>
        )}
      </div>
    )
  },
  play: async ({ canvas, canvasElement }) => {
    const input = inputOf(canvasElement)
    await userEvent.upload(input, [
      file("a.pdf", 10, "application/pdf"),
      file("b.png", 10, "image/png"),
    ])
    await expect(canvas.getAllByRole("listitem")).toHaveLength(2)
    await expect(
      canvas.getByRole("button", { name: "Choose files" })
    ).toBeDisabled()
    await userEvent.click(canvas.getByRole("button", { name: "Remove a.pdf" }))
    await expect(canvas.getAllByRole("listitem")).toHaveLength(1)
    await expect(
      canvas.getByRole("button", { name: "Choose files" })
    ).toBeEnabled()
  },
}

export const Small: Story = {
  render: () => (
    <div className="w-[32rem]">
      <FileUpload size="sm" hint="PDF, up to 5 MB" />
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    const zone = zoneOf(canvasElement)
    await expect(box(zone).height).toBeLessThan(100)
    const content = zone.querySelector("[data-slot=file-upload-content]")!
    await expect(getComputedStyle(content).flexDirection).toBe("row")
    const button = canvas.getByRole("button", { name: "Choose files" })
    await expect(button.querySelector("svg")).not.toBeNull()
  },
}

export const Narrow: Story = {
  render: () => (
    <div className="w-60 border border-dashed p-2">
      <FileUpload
        size="sm"
        hint="ไฟล์ PDF หรือรูปภาพ ขนาดไม่เกิน 10 MB ต่อไฟล์"
        chooseLabel="เลือกไฟล์"
        dropLabel="หรือลากไฟล์มาวางที่นี่"
        dropActiveLabel="วางเพื่อเพิ่มไฟล์"
      />
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    const container = canvasElement.querySelector(".border-dashed")!
    await expect(container.scrollWidth).toBe(container.clientWidth)
    await expect(canvas.getByRole("button", { name: "เลือกไฟล์" })).toBeVisible()
    await expect(
      getComputedStyle(
        zoneOf(canvasElement).querySelector("[data-slot=file-upload-content]")!
      ).flexDirection
    ).toBe("column")
  },
}

export const Disabled: Story = {
  args: { onFilesAdd: fn() },
  render: (args) => (
    <div className="w-[28rem]">
      <FileUpload {...args} disabled />
    </div>
  ),
  play: async ({ args, canvas, canvasElement }) => {
    await expect(
      canvas.getByRole("button", { name: "Choose files" })
    ).toBeDisabled()
    drag(zoneOf(canvasElement), "dragenter", [
      file("a.pdf", 1, "application/pdf"),
    ])
    await expect(zoneOf(canvasElement)).not.toHaveAttribute("data-dragging")
    drag(zoneOf(canvasElement), "drop", [file("a.pdf", 1, "application/pdf")])
    await expect(args.onFilesAdd).not.toHaveBeenCalled()
  },
}

export const Invalid: Story = {
  render: () => (
    <div className="w-[28rem]">
      <FileUpload invalid hint="A signed contract is required." />
    </div>
  ),
  play: async ({ canvas, canvasElement }) => {
    await expect(
      canvas.getByRole("button", { name: "Choose files" })
    ).toHaveAttribute("aria-invalid", "true")
    const zone = zoneOf(canvasElement)
    await expect(getComputedStyle(zone).borderColor).not.toBe(
      getComputedStyle(canvas.getByText("A signed contract is required.")).color
    )
  },
}

export const Themed: Story = {
  globals: { theme: "dark" },
  render: () => (
    <div className="flex flex-col gap-2">
      {(["bold", "soft", "editorial"] as const).map((theme) => (
        <div
          key={theme}
          data-theme={theme}
          className="flex w-[28rem] flex-col gap-2 bg-background p-3 text-foreground"
        >
          <FileUpload size="sm" />
          <FileUploadList aria-label={theme}>
            <FileUploadItem
              name="report.pdf"
              size={MB}
              state="uploading"
              progress={60}
            />
          </FileUploadList>
        </div>
      ))}
    </div>
  ),
  play: async ({ canvasElement }) => {
    await expect(document.documentElement).toHaveClass("dark")
    const zones = [
      ...canvasElement.querySelectorAll<HTMLElement>("[data-slot=file-upload]"),
    ]
    await expect(
      zones.map((zone) => getComputedStyle(zone).borderTopWidth)
    ).toEqual(["2px", "1px", "1px"])
    await expect(getComputedStyle(zones[0]!).borderTopStyle).toBe("dashed")
  },
}

export const Misuse: Story = {
  beforeEach: spyConsole,
  render: () => <FileUpload multiple={false} maxFiles={3} />,
  play: async () => {
    await waitFor(() =>
      expect(console.warn).toHaveBeenCalledWith(
        expect.stringContaining("FileUpload: `maxFiles` is more than 1")
      )
    )
  },
}

const dragEvents = fn()

export const OwnDragHandlers: Story = {
  args: { onFilesAdd: fn() },
  beforeEach: () => dragEvents.mockClear(),
  render: (args) => (
    <div className="w-[28rem]">
      <FileUpload
        {...args}
        onDragEnter={(event) => dragEvents(event.type)}
        onDragOver={(event) => dragEvents(event.type)}
        onDragLeave={(event) => dragEvents(event.type)}
      />
    </div>
  ),
  play: async ({ args, canvasElement }) => {
    const zone = zoneOf(canvasElement)
    const a = file("a.pdf", 10, "application/pdf")
    drag(zone, "dragenter", [a])
    drag(zone, "dragover", [a])
    await waitFor(() => expect(zone).toHaveAttribute("data-dragging"))
    drag(zone, "dragleave", [a])
    await waitFor(() => expect(zone).not.toHaveAttribute("data-dragging"))
    await expect(dragEvents.mock.calls).toEqual([
      ["dragenter"],
      ["dragover"],
      ["dragleave"],
    ])
    drag(zone, "drop", [a])
    await expect(args.onFilesAdd).toHaveBeenCalledOnce()
  },
}

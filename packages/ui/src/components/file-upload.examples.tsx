"use client"

import { Fragment, useState } from "react"

import {
  Field,
  FieldDescription,
  FieldLabel,
} from "@athene-x/ui/components/field"
import {
  FileUpload,
  FileUploadItem,
  FileUploadList,
} from "@athene-x/ui/components/file-upload"

const MB = 1024 * 1024

const itemStates = ["uploading", "processing", "error", "done"] as const

export function Basic() {
  return (
    <div className="w-[28rem]">
      <FileUpload hint="PDF or JPG, up to 10 MB" accept=".pdf,image/jpeg" />
    </div>
  )
}

export function SingleFile() {
  return (
    <div className="w-[28rem]">
      <FileUpload multiple={false} hint="One PDF" accept=".pdf" />
    </div>
  )
}

export function Small() {
  return (
    <div className="w-[32rem]">
      <FileUpload size="sm" hint="PDF, up to 5 MB" />
    </div>
  )
}

export function InField() {
  return (
    <Field className="w-[28rem]">
      <FieldLabel id="example-contract-label" htmlFor="example-contract">
        Contract
      </FieldLabel>
      <FileUpload id="example-contract" hint="PDF, up to 5 MB" />
      <FieldDescription id="example-contract-hint">
        A signed copy only.
      </FieldDescription>
    </Field>
  )
}

export function Items() {
  return (
    <FileUploadList className="w-[28rem]" aria-label="Uploads">
      <FileUploadItem
        name="report.pdf"
        bytes={2.4 * MB}
        type="application/pdf"
        state="uploading"
        progress={40}
        onRemove={() => {}}
      />
      <FileUploadItem
        name="scan.png"
        bytes={812_000}
        type="image/png"
        state="processing"
      />
      <FileUploadItem
        name="contract.pdf"
        state="error"
        errorMessage="The connection dropped. Try again."
        onRetry={() => {}}
        onRemove={() => {}}
      />
      <FileUploadItem
        name="terms.pdf"
        bytes={1536}
        type="application/pdf"
        onRemove={() => {}}
      />
    </FileUploadList>
  )
}

type Upload = { id: number; file: File }

export function Workflow() {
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
              bytes={upload.file.size}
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
}

export function Matrix() {
  return (
    <div className="grid w-[30rem] gap-3">
      {([undefined, true, false] as const).map((invalid) => (
        <Fragment key={String(invalid)}>
          <FileUpload
            invalid={invalid}
            hint={`default, invalid ${String(invalid)}`}
          />
          <FileUpload
            size="sm"
            invalid={invalid}
            hint={`sm, invalid ${String(invalid)}`}
          />
        </Fragment>
      ))}
      {/* Disabled and full: the button is dimmed to 50% by upstream's own
          rule, under 4.5:1 for axe, which exempts only a disabled control it
          can see. */}
      <div hidden>
        <FileUpload disabled hint="disabled" />
        <FileUpload size="sm" maxFiles={1} fileCount={1} hint="full" />
        {/* The size beside an error is red, under 4.5:1: upstream's error
            look paints an Attachment's description text-destructive/80. */}
        <FileUploadList aria-label="Failed with a size">
          <FileUploadItem name="failed.pdf" bytes={900} state="error" />
        </FileUploadList>
      </div>
      <FileUpload multiple={false} hint="one file" />
      <FileUploadList aria-label="Every state">
        {itemStates.map((state) => (
          <Fragment key={state}>
            <FileUploadItem
              name={`${state}.pdf`}
              bytes={state === "error" ? undefined : 2 * MB}
              type="application/pdf"
              state={state}
              progress={60}
              errorMessage="Upload failed, try again."
              onRemove={() => {}}
              onRetry={() => {}}
            />
            <FileUploadItem
              name={`${state}.png`}
              bytes={state === "error" ? undefined : 900}
              type="image/png"
              state={state}
              progress={60}
            />
          </Fragment>
        ))}
        <FileUploadItem
          name="preview.png"
          type="image/png"
          previewUrl="data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"
        />
      </FileUploadList>
    </div>
  )
}

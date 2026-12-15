"use client"

import { useState } from "react"

import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@athene-x/ui/components/field"
import {
  FileUpload,
  FileUploadItem,
  FileUploadList,
} from "@athene-x/ui/components/file-upload"

const MB = 1024 * 1024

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
      <FieldLabel id="upload-contract-label" htmlFor="upload-contract">
        Contract
      </FieldLabel>
      <FileUpload id="upload-contract" hint="PDF, up to 5 MB" />
      <FieldDescription id="upload-contract-hint">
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

export function Invalid() {
  return (
    <Field className="w-[28rem]" data-invalid="true">
      <FieldLabel id="upload-invalid-label" htmlFor="upload-invalid">
        Contract
      </FieldLabel>
      <FileUpload id="upload-invalid" invalid hint="PDF, up to 5 MB" />
      <FieldError id="upload-invalid-error">
        A signed contract is required.
      </FieldError>
    </Field>
  )
}

export function Disabled() {
  return (
    <div className="w-[28rem]">
      <FileUpload disabled hint="Uploads are closed for this request." />
    </div>
  )
}

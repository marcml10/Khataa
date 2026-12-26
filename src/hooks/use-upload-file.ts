import * as React from 'react'
import { z } from 'zod'

export type UploadedFile<T = unknown> = {
  key: string
  appUrl: string
  name: string
  size: number
  type: string
  url: string
  serverData?: T
}

interface UseUploadFileProps {
  onUploadComplete?: (file: UploadedFile) => void
  onUploadError?: (error: unknown) => void
  onUploadBegin?: (fileName: string) => void
  onUploadProgress?: (opts: { progress: number }) => void
}

export function useUploadFile({
  onUploadComplete,
  onUploadProgress,
}: UseUploadFileProps = {}) {
  const [uploadedFile, setUploadedFile] = React.useState<UploadedFile>()
  const [uploadingFile, setUploadingFile] = React.useState<File>()
  const [progress, setProgress] = React.useState<number>(0)
  const [isUploading, setIsUploading] = React.useState(false)

  async function uploadFile(file: File) {
    setIsUploading(true)
    setUploadingFile(file)
    try {
      const localFile: UploadedFile = {
        key: `local-${Date.now()}`,
        appUrl: URL.createObjectURL(file),
        name: file.name,
        size: file.size,
        type: file.type,
        url: URL.createObjectURL(file),
      }
      setProgress(100)
      onUploadProgress?.({ progress: 100 })
      setUploadedFile(localFile)
      onUploadComplete?.(localFile)
      return localFile
    } finally {
      setProgress(0)
      setIsUploading(false)
      setUploadingFile(undefined)
    }
  }

  return {
    isUploading,
    progress,
    uploadedFile,
    uploadFile,
    uploadingFile,
  }
}

export function getErrorMessage(err: unknown) {
  const unknownError = 'Something went wrong, please try again later.'
  if (err instanceof z.ZodError) {
    return err.issues.map((issue) => issue.message).join('\n')
  }
  if (err instanceof Error) {
    return err.message
  }
  return unknownError
}

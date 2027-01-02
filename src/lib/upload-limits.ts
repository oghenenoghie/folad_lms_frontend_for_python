// Files reach Django through Server Actions, so the smallest limit on that
// path wins: Django takes 10 MB, but by default a Vercel Function takes a
// 4.5 MB request body. 4 MB leaves room for the multipart overhead.
// next.config.ts raises the Server Action limit (1 MB by default) to match.
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

// Mirrors ALLOWED_UPLOAD_CONTENT_TYPES in the backend's apps/core/storage.py.
export const DOCUMENT_EXTENSIONS = [".pdf", ".png", ".jpg", ".jpeg", ".txt"];

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function getFileError(file: { name: string; size: number }, extensions: string[]): string | null {
  const name = file.name.toLowerCase();
  if (!extensions.some((extension) => name.endsWith(extension))) {
    return `"${file.name}" can't be uploaded. Use ${extensions.join(", ")}.`;
  }
  if (file.size === 0) return `"${file.name}" is empty.`;
  if (file.size > MAX_UPLOAD_BYTES) {
    return `"${file.name}" is ${formatFileSize(file.size)}. The limit is ${formatFileSize(MAX_UPLOAD_BYTES)}.`;
  }
  return null;
}

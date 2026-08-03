export const MAX_MOCK_FILES = 5;

export function allowsSubmissionContent(submissionType: string, textResponse: string, fileCount: number) {
  const hasText = textResponse.trim().length > 0;
  const hasFiles = fileCount > 0;
  if (submissionType === 'file') return hasFiles && !hasText;
  if (submissionType === 'text') return hasText && !hasFiles;
  return hasText || hasFiles;
}

export function allowsFileType(allowedFileTypes: string | null, file: { name: string; type: string }) {
  const allowed = (allowedFileTypes ?? "*").trim().toLowerCase();
  if (!allowed || allowed === "*") return true;

  const fileType = file.type.toLowerCase();
  const fileExt = file.name.toLowerCase().split(".").pop() ?? "";
  return allowed
    .split(",")
    .map((item) => item.trim().replace(/^\./, ""))
    .some((item) => item === fileType || item === fileExt || fileType.endsWith(`/${item}`));
}

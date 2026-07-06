export const MAX_MOCK_FILES = 5;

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

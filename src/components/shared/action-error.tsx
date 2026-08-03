type ActionErrorProps = {
  code?: string;
  locale?: string;
  reference?: string;
};

const referenceFor = (code: string) => `ERR-${code.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "").toUpperCase() || "REQUEST"}`;

export function ActionError({ code, locale = "vi-VN", reference: suppliedReference }: ActionErrorProps) {
  if (!code) return null;
  const isEnglish = locale.startsWith("en");
  const reference = suppliedReference ? `ERR-${suppliedReference}` : referenceFor(code);
  const message = isEnglish ? "We could not complete that request. Check the details and try again." : "Kh\u00f4ng th\u1ec3 ho\u00e0n t\u1ea5t y\u00eau c\u1ea7u. H\u00e3y ki\u1ec3m tra th\u00f4ng tin v\u00e0 th\u1eed l\u1ea1i.";
  const referenceLabel = isEnglish ? "Reference" : "M\u00e3 tham chi\u1ebfu";
  return <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-bold text-red-700">{message} <span className="font-mono text-xs">{referenceLabel}: {reference}</span></p>;
}
"use client";

import { LoaderCircle, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { deleteEmptySectionAction } from "../actions";

type SectionDeleteButtonProps = {
  courseId: string;
  sectionId: string;
  locale: string;
};

export function SectionDeleteButton({ courseId, sectionId, locale }: SectionDeleteButtonProps) {
  const router = useRouter();
  const [isDeleting, setIsDeleting] = useState(false);
  const [isPending, startTransition] = useTransition();
  const isEnglish = locale.startsWith("en");
  const copy = isEnglish ? {
    label: "Delete empty section",
    pending: "Deleting...",
    confirmation: "Delete this empty section permanently?",
    error: "This section can only be deleted when it is empty.",
  } : {
    label: "Xóa phần trống",
    pending: "Đang xóa...",
    confirmation: "Xóa vĩnh viễn phần học trống này?",
    error: "Chỉ có thể xóa phần học khi không còn nội dung.",
  };

  const handleDelete = () => {
    if (!window.confirm(copy.confirmation)) return;
    setIsDeleting(true);
    startTransition(async () => {
      const result = await deleteEmptySectionAction({ courseId, sectionId });
      if (!result.success) {
        setIsDeleting(false);
        window.alert(copy.error);
        return;
      }
      router.refresh();
    });
  };

  return <button type="button" onClick={handleDelete} disabled={isPending || isDeleting} className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2 py-1.5 text-xs font-black text-red-600 transition hover:bg-red-50 disabled:cursor-wait disabled:opacity-60">{isDeleting ? <><LoaderCircle aria-hidden="true" className="h-3.5 w-3.5 animate-spin" />{copy.pending}</> : <><Trash2 className="h-3.5 w-3.5" />{copy.label}</>}</button>;
}

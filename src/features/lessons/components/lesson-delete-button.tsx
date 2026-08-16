"use client";

import { LoaderCircle, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { deleteLessonAction } from "../actions";

type LessonDeleteButtonProps = {
  lessonId: string;
  locale: string;
};

export function LessonDeleteButton({ lessonId, locale }: LessonDeleteButtonProps) {
  const router = useRouter();
  const [isDeleting, setIsDeleting] = useState(false);
  const [isPending, startTransition] = useTransition();
  const copy = locale.startsWith("en") ? {
    label: "Delete lesson",
    pending: "Deleting...",
    confirmation: "Delete this lesson permanently? Students will no longer be able to access it.",
    error: "Could not delete this lesson.",
  } : {
    label: "Xóa bài học",
    pending: "Đang xóa...",
    confirmation: "Xóa vĩnh viễn bài học này? Học sinh sẽ không thể truy cập lại.",
    error: "Không thể xóa bài học.",
  };

  const handleDelete = () => {
    if (!window.confirm(copy.confirmation)) return;
    setIsDeleting(true);
    startTransition(async () => {
      const result = await deleteLessonAction({ lessonId });
      if (!result.success) {
        setIsDeleting(false);
        window.alert(copy.error);
        return;
      }
      router.refresh();
    });
  };

  return <button type="button" onClick={handleDelete} disabled={isPending || isDeleting} className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-red-200 bg-white px-2.5 text-xs font-black text-red-600 transition hover:bg-red-50 disabled:cursor-wait disabled:opacity-60">{isDeleting ? <><LoaderCircle aria-hidden="true" className="h-3.5 w-3.5 animate-spin" />{copy.pending}</> : <><Trash2 className="h-3.5 w-3.5" />{copy.label}</>}</button>;
}

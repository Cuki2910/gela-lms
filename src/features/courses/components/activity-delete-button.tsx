"use client";

import { LoaderCircle, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { deleteActivityAction } from "../actions";

type ActivityDeleteButtonProps = {
  activityId: string;
  activityType: string;
  locale: string;
};

const copyByType = {
  lesson: { vi: "bài học", en: "lesson" },
  assignment: { vi: "bài tập", en: "assignment" },
  quiz: { vi: "bài kiểm tra", en: "quiz" },
} as const;

export function ActivityDeleteButton({ activityId, activityType, locale }: ActivityDeleteButtonProps) {
  const router = useRouter();
  const [isDeleting, setIsDeleting] = useState(false);
  const [isPending, startTransition] = useTransition();
  const isEnglish = locale.startsWith("en");
  const typeCopy = copyByType[activityType as keyof typeof copyByType] ?? { vi: "hoạt động", en: "activity" };
  const typeLabel = isEnglish ? typeCopy.en : typeCopy.vi;
  const copy = isEnglish ? {
    label: `Delete ${typeLabel}`,
    pending: "Deleting...",
    confirmation: `Delete this ${typeLabel} permanently? Any associated learner data will be removed.`,
    error: `Could not delete this ${typeLabel}.`,
  } : {
    label: `Xóa ${typeLabel}`,
    pending: "Đang xóa...",
    confirmation: `Xóa vĩnh viễn ${typeLabel} này? Dữ liệu học tập liên quan cũng sẽ bị xóa.`,
    error: `Không thể xóa ${typeLabel}.`,
  };

  const handleDelete = () => {
    if (!window.confirm(copy.confirmation)) return;
    setIsDeleting(true);
    startTransition(async () => {
      const result = await deleteActivityAction({ activityId });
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

import React from "react";
import { getLessonDetails } from "@/features/lessons/queries";
import LessonViewer from "@/features/lessons/components/lesson-viewer";
import { redirect } from "next/navigation";
import { requireUser } from "@/server/auth/session";

export default async function LessonPage({
  params,
}: {
  params: Promise<{ lessonId: string }>;
}) {
  const { lessonId } = await params;
  const user = await requireUser();

  const lessonDetails = await getLessonDetails(lessonId, user.id);
  if (!lessonDetails) {
    redirect("/courses");
  }

  return (
    <LessonViewer
      lesson={{
        id: lessonDetails.id,
        activityId: lessonDetails.activityId,
        contentHtml: lessonDetails.contentHtml,
        videoUrl: lessonDetails.videoUrl,
        videoDuration: lessonDetails.videoDuration,
        estimatedTime: lessonDetails.estimatedTime,
      }}
      activity={{
        id: lessonDetails.activity.id,
        title: lessonDetails.activity.title,
        description: lessonDetails.activity.description || "",
      }}
      initialCompleted={lessonDetails.completed}
    />
  );
}

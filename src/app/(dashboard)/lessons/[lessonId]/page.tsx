import React from "react";
import { getLessonDetails } from "@/features/lessons/queries";
import LessonViewer from "@/features/lessons/components/lesson-viewer";
import { redirect } from "next/navigation";

export default async function LessonPage({
  params,
}: {
  params: { lessonId: string };
}) {
  const lessonId = params.lessonId;

  // Fetch lesson from db (auto-seeds if missing)
  const lessonDetails = await getLessonDetails(lessonId);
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

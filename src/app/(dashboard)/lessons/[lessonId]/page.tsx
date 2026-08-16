import React from "react";
import { getLessonDetails } from "@/features/lessons/queries";
import LessonViewer from "@/features/lessons/components/lesson-viewer";
import { redirect } from "next/navigation";
import { requireUser } from "@/server/auth/session";
import { requireActivityAccess } from '@/features/courses/access';
import { hasCapability } from '@/server/auth/authorization';
import { getEnrollment } from '@/features/courses/queries';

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
  const courseId = await requireActivityAccess(user.id, lessonDetails.activity.id);
  const enrollment = await getEnrollment(user.id, courseId);
  const canManage = enrollment?.role === 'teacher' || await hasCapability('course.write', courseId);

  return (
    <LessonViewer
      lesson={{
        id: lessonDetails.id,
        activityId: lessonDetails.activityId,
        contentHtml: lessonDetails.contentHtml,
        videoUrl: lessonDetails.videoUrl,
        videoDuration: lessonDetails.videoDuration,
        estimatedTime: lessonDetails.estimatedTime,
        kind: lessonDetails.kind,
        flashcards: lessonDetails.flashcards,
      }}
      activity={{
        id: lessonDetails.activity.id,
        title: lessonDetails.activity.title,
        description: lessonDetails.activity.description || "",
      }}
      initialCompleted={lessonDetails.completed}
      locale={user.locale}
      canManage={canManage}
    />
  );
}

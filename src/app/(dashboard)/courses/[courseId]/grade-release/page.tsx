import { GradeReleasePage } from '@/features/gradebook/components/grade-release-page';

export default async function GradeReleaseRoute({ params }: { params: Promise<{ courseId: string }> }) {
  const { courseId } = await params;
  return <GradeReleasePage courseId={courseId} />;
}

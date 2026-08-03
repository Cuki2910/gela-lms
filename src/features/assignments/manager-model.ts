export type AssignmentManagerFilter =
  | 'all'
  | 'assignment'
  | 'lesson'
  | 'needs-grading'
  | 'draft';

export type AssignmentManagerGroup = {
  id: string;
  name: string;
};

export type AssignmentManagerSection = {
  id: string;
  title: string;
};

export type AssignmentManagerCourse = {
  id: string;
  title: string;
  sections: AssignmentManagerSection[];
  groups: AssignmentManagerGroup[];
};

export type AssignmentManagerItem = {
  activityId: string;
  subtypeId: string;
  type: 'assignment' | 'lesson';
  title: string;
  description: string | null;
  visible: boolean;
  courseId: string;
  courseTitle: string;
  sectionId: string;
  sectionTitle: string;
  dueDate: Date | null;
  maxGrade: number | null;
  lessonKind: 'standard' | 'flashcard' | null;
  submittedCount: number;
};

export function getAssignmentManagerStats(items: AssignmentManagerItem[]) {
  return {
    active: items.filter((item) => item.visible).length,
    drafts: items.filter((item) => !item.visible).length,
    needsGrading: items.reduce(
      (total, item) => total + item.submittedCount,
      0,
    ),
  };
}

export function filterAssignmentManagerItems(
  items: AssignmentManagerItem[],
  filter: AssignmentManagerFilter,
  courseId?: string,
) {
  return items.filter((item) => {
    if (courseId && item.courseId !== courseId) return false;
    if (filter === 'all') return true;
    if (filter === 'draft') return !item.visible;
    if (filter === 'needs-grading') return item.submittedCount > 0;
    return item.type === filter;
  });
}

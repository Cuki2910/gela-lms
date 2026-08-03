import assert from 'node:assert/strict';

import {
  filterAssignmentManagerItems,
  getAssignmentManagerStats,
} from '../src/features/assignments/manager-model.ts';
import { detectFlashcardImage } from '../src/features/lessons/image-validation.ts';
import { lessonCreatorSchema } from '../src/features/lessons/creator-schema.ts';

const items = [
  {
    activityId: 'assignment-active',
    subtypeId: 'assignment-1',
    type: 'assignment',
    title: 'B\u00e0i n\u00f3i cu\u1ed1i tu\u1ea7n',
    description: null,
    visible: true,
    courseId: 'course-a',
    courseTitle: 'English A',
    sectionId: 'section-a',
    sectionTitle: 'Tu\u1ea7n 1',
    dueDate: null,
    maxGrade: 100,
    lessonKind: null,
    submittedCount: 2,
  },
  {
    activityId: 'lesson-draft',
    subtypeId: 'lesson-1',
    type: 'lesson',
    title: 'Th\u1ebb t\u1eeb v\u1ef1ng',
    description: null,
    visible: false,
    courseId: 'course-a',
    courseTitle: 'English A',
    sectionId: 'section-a',
    sectionTitle: 'Tu\u1ea7n 1',
    dueDate: null,
    maxGrade: null,
    lessonKind: 'flashcard',
    submittedCount: 0,
  },
  {
    activityId: 'lesson-other-course',
    subtypeId: 'lesson-2',
    type: 'lesson',
    title: 'Reading',
    description: null,
    visible: true,
    courseId: 'course-b',
    courseTitle: 'English B',
    sectionId: 'section-b',
    sectionTitle: 'Week 2',
    dueDate: null,
    maxGrade: null,
    lessonKind: 'standard',
    submittedCount: 0,
  },
];

assert.deepEqual(getAssignmentManagerStats(items.slice(0, 2)), {
  active: 1,
  drafts: 1,
  needsGrading: 2,
});
assert.deepEqual(
  filterAssignmentManagerItems(items, 'draft', 'course-a').map((item) => item.activityId),
  ['lesson-draft'],
);
assert.deepEqual(
  filterAssignmentManagerItems(items, 'needs-grading', 'course-a').map((item) => item.activityId),
  ['assignment-active'],
);
assert.equal(filterAssignmentManagerItems(items, 'all', 'course-b').length, 1);

const baseLesson = {
  courseId: 'course-a',
  sectionId: 'section-a',
  groupId: '',
  title: 'Daily routines',
  description: '',
  publishNow: true,
};

assert.equal(lessonCreatorSchema.safeParse({
  ...baseLesson,
  kind: 'standard',
  contentHtml: '',
  videoUrl: '',
}).success, true);
assert.equal(lessonCreatorSchema.safeParse({
  ...baseLesson,
  kind: 'flashcard',
  cards: [
    { english: 'Hello', vietnamese: 'Xin ch\u00e0o', meaning: 'L\u1eddi ch\u00e0o', sortOrder: 0 },
    { english: 'Goodbye', vietnamese: 'T\u1ea1m bi\u1ec7t', meaning: 'L\u1eddi t\u1ea1m bi\u1ec7t', sortOrder: 1 },
  ],
}).success, true);
assert.equal(lessonCreatorSchema.safeParse({
  ...baseLesson,
  kind: 'flashcard',
  cards: [{ english: '', vietnamese: 'Xin ch\u00e0o', meaning: 'L\u1eddi ch\u00e0o', sortOrder: 0 }],
}).success, false);
assert.equal(lessonCreatorSchema.safeParse({
  ...baseLesson,
  kind: 'flashcard',
  cards: [
    { english: 'One', vietnamese: 'M\u1ed9t', meaning: 'S\u1ed1 m\u1ed9t', sortOrder: 0 },
    { english: 'Two', vietnamese: 'Hai', meaning: 'S\u1ed1 hai', sortOrder: 0 },
  ],
}).success, false);
assert.equal(lessonCreatorSchema.safeParse({
  ...baseLesson,
  kind: 'flashcard',
  cards: [],
}).success, false);

assert.equal(detectFlashcardImage(Uint8Array.from([0xff, 0xd8, 0xff])), 'image/jpeg');
assert.equal(
  detectFlashcardImage(Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10])),
  'image/png',
);
assert.equal(
  detectFlashcardImage(Uint8Array.from([82, 73, 70, 70, 0, 0, 0, 0, 87, 69, 66, 80])),
  'image/webp',
);
assert.equal(detectFlashcardImage(Uint8Array.from([1, 2, 3])), null);
assert.equal(detectFlashcardImage(Uint8Array.from([82, 73, 70, 70])), null);

console.log('ASSIGNMENT MANAGER CHECK PASS');

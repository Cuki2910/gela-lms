import { z } from 'zod';

const lessonBaseSchema = z.object({
  courseId: z.string().min(1),
  sectionId: z.string().min(1),
  groupId: z.string().trim().optional().default(''),
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().max(500).optional().default(''),
  publishNow: z.boolean().default(true),
});

export const lessonFlashcardSchema = z.object({
  english: z.string().trim().min(1).max(200),
  vietnamese: z.string().trim().min(1).max(200),
  meaning: z.string().trim().min(1).max(1000),
  sortOrder: z.number().int().nonnegative(),
});

export const lessonCreatorSchema = z.discriminatedUnion('kind', [
  lessonBaseSchema.extend({
    kind: z.literal('standard'),
    contentHtml: z.string().trim().max(20_000).optional().default(''),
    videoUrl: z.string().trim().max(500).optional().default('').refine(
      (value) => !value || URL.canParse(value),
      'Đường dẫn video không hợp lệ.',
    ),
    estimatedTime: z.coerce.number().int().positive().max(1000).optional(),
  }),
  lessonBaseSchema.extend({
    kind: z.literal('flashcard'),
    cards: z.array(lessonFlashcardSchema).min(1).max(50).superRefine(
      (cards, context) => {
        const orders = cards.map((card) => card.sortOrder);
        if (new Set(orders).size !== orders.length) {
          context.addIssue({
            code: 'custom',
            message: 'Thứ tự thẻ phải duy nhất.',
          });
        }
      },
    ),
  }),
]);

export type LessonCreatorInput = z.infer<typeof lessonCreatorSchema>;

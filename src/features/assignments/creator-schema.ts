import { z } from 'zod';

export const assignmentCreatorSchema = z.object({
  courseId: z.string().min(1),
  sectionId: z.string().min(1),
  groupId: z.string().trim().optional().default(''),
  intent: z.enum(['recording', 'written', 'upload', 'combined']),
  title: z.string().trim().min(3, 'Nhập tên bài tập để tiếp tục.').max(160),
  description: z.string().trim().min(10, 'Cho học sinh biết các em cần làm gì.').max(5000),
  dueDate: z.string().trim().optional().default(''),
  publishNow: z.boolean().default(true),
  isGraded: z.boolean().default(true),
  maxGrade: z.coerce.number().positive().max(1000).default(100),
  allowResubmit: z.boolean().default(false),
  materialVideoUrl: z.string().trim().max(2048).optional().default('').superRefine((value, context) => {
    if (!value) return;
    try {
      if (new URL(value).protocol !== 'https:') throw new Error('not_https');
    } catch {
      context.addIssue({ code: 'custom', message: 'Dùng đường dẫn video HTTPS hợp lệ.' });
    }
  }),
}).superRefine((value, context) => {
  if (value.publishNow && !value.dueDate) context.addIssue({ code: 'custom', path: ['dueDate'], message: 'Chọn ngày nộp bài.' });
});

export type AssignmentCreatorInput = z.infer<typeof assignmentCreatorSchema>;

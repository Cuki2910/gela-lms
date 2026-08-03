export const dynamic = 'force-static';

export async function GET() {
  return Response.json({ openapi: '3.1.0', info: { title: 'GELA LMS API', version: 'v1' }, paths: {
    '/api/health': { get: { summary: 'Liveness', responses: { 200: { description: 'OK' } } } },
    '/api/ready': { get: { summary: 'Readiness', responses: { 200: { description: 'Ready' }, 503: { description: 'Unavailable' } } } },
    '/api/reports/admin-summary': { get: { summary: 'Admin summary export', parameters: [{ name: 'format', in: 'query', schema: { enum: ['csv', 'xlsx', 'pdf'] } }], responses: { 200: { description: 'Export' }, 401: { description: 'Unauthorized' }, 403: { description: 'Forbidden' } } } },
    '/api/reports/course-users': { get: { summary: 'Course users export', parameters: [{ name: 'courseId', in: 'query' }, { name: 'format', in: 'query' }], responses: { 200: { description: 'Export' }, 401: { description: 'Unauthorized' }, 403: { description: 'Forbidden' } } } },
    '/api/reports/submissions': { get: { summary: 'Submissions export', parameters: [{ name: 'courseId', in: 'query' }, { name: 'format', in: 'query' }], responses: { 200: { description: 'Export' } } } },
    '/api/reports/quiz-attempts': { get: { summary: 'Quiz attempts export', parameters: [{ name: 'courseId', in: 'query' }, { name: 'format', in: 'query' }], responses: { 200: { description: 'Export' } } } },
    '/api/reports/completion': { get: { summary: 'Completion progress export', parameters: [{ name: 'courseId', in: 'query' }, { name: 'format', in: 'query' }], responses: { 200: { description: 'Export' } } } },
    '/api/reports/grades': { get: { summary: 'Grade distribution export', parameters: [{ name: 'courseId', in: 'query' }, { name: 'format', in: 'query' }], responses: { 200: { description: 'Export' } } } },
    '/api/reports/attendance': { get: { summary: 'Attendance export', parameters: [{ name: 'courseId', in: 'query' }, { name: 'from', in: 'query' }, { name: 'to', in: 'query' }, { name: 'format', in: 'query' }], responses: { 200: { description: 'Export' } } } },
    '/api/reports/virtual-classes': { get: { summary: 'Virtual classes export', parameters: [{ name: 'courseId', in: 'query' }, { name: 'format', in: 'query' }], responses: { 200: { description: 'Export' } } } },
    '/api/users/export': { get: { summary: 'User CSV export', responses: { 200: { description: 'CSV export' }, 302: { description: 'Unauthorized' } } } },
    '/api/v1/users': { get: { summary: 'Paginated users JSON', parameters: [{ name: 'limit', in: 'query' }, { name: 'offset', in: 'query' }], responses: { 200: { description: 'Users' }, 400: { description: 'Validation error' }, 401: { description: 'Unauthorized' }, 403: { description: 'Forbidden' } } } },
    '/api/v1/courses': { get: { summary: 'Paginated courses JSON', parameters: [{ name: 'limit', in: 'query' }, { name: 'offset', in: 'query' }, { name: 'campusId', in: 'query' }], responses: { 200: { description: 'Courses' }, 400: { description: 'Validation error' }, 401: { description: 'Unauthorized' }, 403: { description: 'Forbidden' } } } },
    '/api/v1/enrollments': { get: { summary: 'Paginated course enrollments JSON', parameters: [{ name: 'courseId', in: 'query', required: true }, { name: 'limit', in: 'query' }, { name: 'offset', in: 'query' }], responses: { 200: { description: 'Enrollments' }, 400: { description: 'Validation error' }, 401: { description: 'Unauthorized' }, 403: { description: 'Forbidden' }, 429: { description: 'Rate limited' } } } },
    '/api/v1/calendar': { get: { summary: 'Current user calendar JSON', parameters: [{ name: 'limit', in: 'query' }, { name: 'offset', in: 'query' }], responses: { 200: { description: 'Calendar events' }, 400: { description: 'Validation error' }, 401: { description: 'Unauthorized' }, 429: { description: 'Rate limited' } } } },
    '/api/files/{fileId}': { get: { summary: 'Private file download', parameters: [{ name: 'fileId', in: 'path', required: true }], responses: { 200: { description: 'File' }, 302: { description: 'Unauthorized' } } } },
  } }, { headers: { 'Cache-Control': 'public, max-age=3600' } });
}

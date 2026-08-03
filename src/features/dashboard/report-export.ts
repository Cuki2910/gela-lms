export type AdminDashboardSummary = {
  totalUsers: number;
  activeUsers: number;
  totalCourses: number;
  visibleCourses: number;
  hiddenCourses: number;
  totalEvents: number;
  totalLiveClasses: number;
  activeLiveClasses: number;
  totalParentLinks: number;
  totalSubmissions: number;
  pendingSubmissions: number;
  totalCompletions: number;
  roles: Array<{ role: string; count: number }>;
  statuses: Array<{ status: string; count: number }>;
};

function escapeCsvCell(value: string | number) {
  const text = String(value);
  const safeText = /^[=+\-@]/.test(text) ? `'${text}` : text;
  return `"${safeText.replaceAll('"', '""')}"`;
}

export function buildAdminSummaryCsv(summary: AdminDashboardSummary, generatedAt = new Date()) {
  const rows: Array<Array<string | number>> = [
    ['Thời điểm xuất', generatedAt.toISOString()],
    ['Chỉ số', 'Giá trị'],
    ['Tổng người dùng', summary.totalUsers],
    ['Người dùng hoạt động', summary.activeUsers],
    ['Tổng khóa học', summary.totalCourses],
    ['Khóa học hiển thị', summary.visibleCourses],
    ['Khóa học ẩn', summary.hiddenCourses],
    ['Tổng lịch học', summary.totalEvents],
    ['Tổng liên kết phụ huynh-học sinh', summary.totalParentLinks],
    ['Tổng bài nộp', summary.totalSubmissions],
    ['Bài chờ chấm', summary.pendingSubmissions],
    ['Tổng hoạt động hoàn thành', summary.totalCompletions],
    ...summary.roles.map(({ role, count }) => [`Vai trò: ${role}`, count]),
    ...summary.statuses.map(({ status, count }) => [`Trạng thái: ${status}`, count]),
    ['Live classes', summary.totalLiveClasses],
    ['Live now', summary.activeLiveClasses],
  ];

  return `\uFEFF${rows.map((row) => row.map(escapeCsvCell).join(',')).join('\r\n')}\r\n`;
}

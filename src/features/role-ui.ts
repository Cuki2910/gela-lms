import 'server-only';

export type RoleNavIcon = 'home' | 'courses' | 'assignments' | 'grades' | 'calendar' | 'notifications' | 'profile' | 'users' | 'links' | 'audit';

export type RoleNavItem = {
  href: string;
  label: string;
  icon: RoleNavIcon;
  exact?: boolean;
};

const studentNav: RoleNavItem[] = [
  { href: '/', label: 'Tổng quan', icon: 'home', exact: true },
  { href: '/courses', label: 'Khóa học', icon: 'courses' },
  { href: '/gradebook', label: 'Điểm', icon: 'grades' },
  { href: '/notifications', label: 'Thông báo', icon: 'notifications' },
];

const parentNav: RoleNavItem[] = [
  { href: '/', label: 'Tổng quan', icon: 'home', exact: true },
  { href: '/parent', label: 'Theo dõi học tập', icon: 'grades' },
  { href: '/notifications', label: 'Thông báo', icon: 'notifications' },
];

const teacherNav: RoleNavItem[] = [
  { href: '/assignments', label: 'Bài tập', icon: 'assignments' },
  { href: '/', label: 'Tổng quan', icon: 'home', exact: true },
  { href: '/courses', label: 'Lớp của tôi', icon: 'courses' },
  { href: '/gradebook', label: 'Chấm bài', icon: 'grades' },
  { href: '/notifications', label: 'Thông báo', icon: 'notifications' },
];

const adminNav: RoleNavItem[] = [
  { href: '/admin/units', label: 'Đơn vị học vụ', icon: 'links' },
  { href: '/admin/homerooms', label: 'Lớp chủ nhiệm', icon: 'users' },
  { href: '/', label: 'Tổng quan', icon: 'home', exact: true },
  { href: '/admin/users', label: 'Người dùng', icon: 'users' },
  { href: '/courses', label: 'Khóa học', icon: 'courses' },
  { href: '/admin/reports', label: 'Báo cáo', icon: 'grades' },
  { href: '/admin/audit', label: 'Nhật ký', icon: 'audit' },
  { href: '/admin/imports', label: 'Import chính', icon: 'links' },
  { href: '/admin/timetable', label: 'Thời khóa biểu', icon: 'calendar' },
  { href: '/admin/migrations', label: 'Di trú dữ liệu', icon: 'links' },
  { href: '/admin/cohorts', label: 'Nhóm học', icon: 'users' },
];

const englishLabels: Record<string, string> = {
  '/admin/units': 'Academic units',
  '/admin/homerooms': 'Homerooms',
  '/assignments': 'Assignments',
  '/': 'Overview',
  '/courses': 'Courses',
  '/gradebook': 'Grades',
  '/notifications': 'Notifications',
  '/parent': 'Learning progress',
  '/admin/users': 'Users',
  '/admin/reports': 'Reports',
  '/admin/audit': 'Audit log',
  '/admin/imports': 'Core imports',
  '/admin/timetable': 'Timetable',
  '/admin/migrations': 'Migration',
  '/admin/cohorts': 'Cohorts',
};

export function getRoleNavigation(roleId: string | null | undefined, locale = 'vi-VN'): RoleNavItem[] {
  const items = roleId === 'parent' ? parentNav : roleId === 'teacher' ? teacherNav : roleId === 'admin' || roleId === 'manager' ? adminNav : studentNav;
  return locale === 'en-US' ? items.map((item) => ({ ...item, label: englishLabels[item.href] ?? item.label })) : items;
}

export function getRoleHomeLabel(roleId: string | null | undefined, locale = 'vi-VN') {
  if (locale === 'en-US') {
    if (roleId === 'parent') return 'Parent';
    if (roleId === 'teacher') return 'Teacher';
    if (roleId === 'admin') return 'Administrator';
    if (roleId === 'manager') return 'Manager';
    return 'Student';
  }
  if (roleId === 'parent') return 'Phụ huynh';
  if (roleId === 'teacher') return 'Giáo viên';
  if (roleId === 'admin') return 'Quản trị';
  if (roleId === 'manager') return 'Quản lý';
  return 'Học sinh';
}

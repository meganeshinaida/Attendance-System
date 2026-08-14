import type { NavItem } from './AppLayout';

export const adminNav: NavItem[] = [
  { to: '/admin', label: 'Dashboard', icon: 'dashboard' },
  { to: '/admin/users', label: 'Manage Users', icon: 'group' },
  { to: '/admin/courses', label: 'Manage Courses', icon: 'book' },
  { to: '/admin/audit-logs', label: 'Audit Logs', icon: 'history_edu' },
  { to: '/admin/settings', label: 'Settings', icon: 'settings' },
  { to: '/profile', label: 'My Profile', icon: 'person' },
];

export const lecturerNav: NavItem[] = [
  { to: '/lecturer', label: 'Dashboard', icon: 'dashboard' },
  { to: '/lecturer/reports', label: 'Reports', icon: 'assessment' },
  { to: '/lecturer/sessions', label: 'Past Sessions', icon: 'history' },
  { to: '/profile', label: 'My Profile', icon: 'person' },
];

export const studentNav: NavItem[] = [
  { to: '/student', label: 'Home', icon: 'home' },
  { to: '/student/history', label: 'My Attendance', icon: 'bar_chart' },
  { to: '/profile', label: 'My Profile', icon: 'person' },
];

export type Role = 'admin' | 'lecturer' | 'student';
export type SelfRole = 'lecturer' | 'student';

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  role: SelfRole;
  studentIdOrStaffId?: string;
  department?: string;
}

export interface ProfileUpdatePayload {
  name?: string;
  studentIdOrStaffId?: string;
  department?: string;
}

export interface PasswordChangePayload {
  currentPassword: string;
  newPassword: string;
}

export interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (identifier: string, password: string, role?: Role) => Promise<void>;
  register: (data: RegisterPayload) => Promise<void>;
  refreshUser: () => Promise<void>;
  logout: () => void;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  studentIdOrStaffId?: string;
  department?: string;
  isActive: boolean;
  courses: string[];
  createdAt?: string;
}

export interface Course {
  id: string;
  code: string;
  name: string;
  semester?: string;
  lecturerId?: string | null;
  lecturer?: string | null;
  enrolledCount: number;
  enrolledStudents?: string[];
}

export interface Session {
  id: string;
  courseId: string;
  lecturerId: string;
  startTime: string;
  endTime: string;
  presentWindowMinutes: number;
  status: 'active' | 'closed';
  allowedIpRange?: string;
  endedAt?: string;
  course?: { id: string; code: string; name: string; semester?: string };
  presentWindowEnd?: string;
  secondsRemaining?: number;
}

export interface RosterEntry {
  studentId: string;
  name: string;
  email: string;
  matricule?: string;
  status: 'present' | 'late' | 'absent' | 'pending';
  timestamp?: string | null;
  ipAddress?: string;
  source?: 'self' | 'manual' | 'auto' | null;
}

export interface SessionRoster {
  session: Session;
  course: { id: string; code: string; name: string; semester?: string };
  stats: { totalEnrolled: number; present: number; late: number; absent: number; pending: number };
  roster: RosterEntry[];
}

export interface AttendanceRecord {
  id: string;
  sessionId: string;
  studentId: string;
  timestamp: string;
  status: 'present' | 'late' | 'absent';
  deviceInfo?: string;
  ipAddress?: string;
  source?: 'self' | 'manual' | 'auto';
  student?: { id: string; name: string; email: string; matricule?: string };
  course?: { id: string; code: string; name: string };
  sessionDate?: string;
}

export interface PerCourseSummary {
  courseId: string;
  code: string;
  name: string;
  semester?: string;
  sessionsHeld: number;
  present: number;
  late: number;
  absent: number;
  percentage: number;
}

export interface StudentHistory {
  history: Array<{
    id: string;
    courseId: string;
    sessionId: string;
    date: string;
    status: 'present' | 'late' | 'absent';
    timestamp: string;
  }>;
  perCourse: PerCourseSummary[];
}

export interface AuditLogEntry {
  id: string;
  userId?: string | null;
  userName?: string;
  userRole?: string;
  action: string;
  target?: string;
  ipAddress?: string;
  createdAt: string;
}

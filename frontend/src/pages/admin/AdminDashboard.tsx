import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppLayout } from '../../layouts/AppLayout';
import { adminNav } from '../../layouts/nav';
import { StatCard } from '../../components/StatCard';
import { Badge } from '../../components/Badge';
import { Spinner } from '../../components/Spinner';
import { Button } from '../../components/Button';
import { EmptyState } from '../../components/EmptyState';
import { api } from '../../lib/api';
import { timeAgo, formatDateTime } from '../../lib/utils';
import type { AuditLogEntry } from '../../lib/types';

interface Overview {
  students: number;
  lecturers: number;
  activeSessions: number;
  attendanceRate: number;
  recentLogs: AuditLogEntry[];
}

const actionLabels: Record<string, { label: string; status: string }> = {
  LOGIN: { label: 'Signed in', status: 'success' },
  LOGIN_FAILED: { label: 'Failed sign-in', status: 'failed' },
  USER_CREATE: { label: 'Created user', status: 'active' },
  USER_UPDATE: { label: 'Updated user', status: 'active' },
  USER_DELETE: { label: 'Deleted user', status: 'failed' },
  COURSE_CREATE: { label: 'Created course', status: 'active' },
  COURSE_UPDATE: { label: 'Updated course', status: 'active' },
  COURSE_DELETE: { label: 'Deleted course', status: 'failed' },
  SESSION_START: { label: 'Started session', status: 'success' },
  SESSION_END: { label: 'Closed session', status: 'failed' },
  SETTINGS_UPDATE: { label: 'Changed settings', status: 'active' },
  REPORT_EXPORT: { label: 'Exported report', status: 'active' },
  ATTENDANCE_EDIT: { label: 'Edited attendance', status: 'active' },
};

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [overview, setOverview] = useState<Overview | null>(null);

  useEffect(() => {
    (async () => {
      const [students, lecturers, sessions, records, logs] = await Promise.all([
        api.get<{ total: number }>('/api/users?role=student'),
        api.get<{ total: number }>('/api/users?role=lecturer'),
        api.get<{ data: unknown[] }>('/api/sessions?status=active'),
        api.get<{ data: unknown[]; total: number }>('/api/attendance?limit=1'),
        api.get<{ data: AuditLogEntry[] }>('/api/audit-logs?limit=8'),
      ]);

      const present = await api
        .get<{ data: unknown[]; total: number }>('/api/attendance?status=present&limit=1')
        .catch(() => ({ data: [], total: 0 }));
      const attendedTotal =
        present.total +
        (
          await api
            .get<{ data: unknown[]; total: number }>('/api/attendance?status=late&limit=1')
            .catch(() => ({ data: [], total: 0 }))
        ).total;

      setOverview({
        students: students.total,
        lecturers: lecturers.total,
        activeSessions: sessions.data.length,
        attendanceRate:
          records.total === 0 ? 0 : Math.round((attendedTotal / records.total) * 100),
        recentLogs: logs.data,
      });
    })().catch(() => {});
  }, []);

  return (
    <AppLayout
      navItems={adminNav}
      title="Admin Overview"
      subtitle="Institutional attendance at a glance"
      headerActions={
        <Button
          variant="gold"
          size="md"
          icon="add"
          onClick={() => navigate('/admin/users?new=1')}
          className="hidden sm:inline-flex"
        >
          Add User
        </Button>
      }
    >
      {!overview ? (
        <Spinner />
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter mb-gutter">
            <StatCard
              label="Total Students"
              value={overview.students.toLocaleString()}
              icon="group"
              tint="bg-sky-blue/5"
              iconColor="text-sky-blue"
              footer={<span className="text-label-sm text-on-surface-variant">Enrolled this semester</span>}
              className="hover-lift"
            />
            <StatCard
              label="Total Lecturers"
              value={overview.lecturers.toLocaleString()}
              icon="school"
              tint="bg-tertiary-container/5"
              iconColor="text-tertiary"
              footer={<span className="text-label-sm text-on-surface-variant">Across all faculties</span>}
              className="hover-lift"
            />
            <StatCard
              label="Active Sessions Today"
              value={overview.activeSessions}
              icon="sensors"
              tint="bg-academic-gold/5"
              iconColor="text-tertiary"
              footer={<span className="text-label-sm text-on-surface-variant">Currently live</span>}
              className="hover-lift"
            />
            <StatCard
              label="Overall Attendance Rate"
              value={`${overview.attendanceRate}%`}
              icon="check_circle"
              tint="bg-emerald-50"
              iconColor="text-emerald-600"
              footer={<span className="text-label-sm text-on-surface-variant">Present + late</span>}
              className="hover-lift"
            />
          </div>

          <div className="bg-surface-white rounded-xl shadow-card p-card-padding">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-headline-md text-headline-md text-deep-navy">Recent Activity</h3>
              <Button variant="ghost" size="sm" onClick={() => navigate('/admin/audit-logs')}>
                View all
              </Button>
            </div>
            {overview.recentLogs.length === 0 ? (
              <div className="animate-fadeIn">
                <EmptyState icon="history_edu" title="No activity yet" />
              </div>
            ) : (
              <div className="divide-y divide-outline-variant/20">
                {overview.recentLogs.map((log) => {
                  const meta = actionLabels[log.action] || {
                    label: log.action.replace(/_/g, ' '),
                    status: 'pending',
                  };
                  return (
                    <div key={log.id} className="flex items-center gap-3 py-3">
                      <Badge status={meta.status} dot>
                        {meta.label}
                      </Badge>
                      <div className="min-w-0 flex-1">
                        <p className="text-label-md text-on-surface truncate">
                          {log.userName || 'System'} · <span className="text-on-surface-variant">{log.target}</span>
                        </p>
                        <p className="text-label-sm text-on-surface-variant">
                          {formatDateTime(log.createdAt)} · {log.ipAddress || 'no IP'}
                        </p>
                      </div>
                      <span className="text-label-sm text-on-surface-variant hidden sm:block">
                        {timeAgo(log.createdAt)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </AppLayout>
  );
}

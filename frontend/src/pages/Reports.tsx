import { useEffect, useMemo, useState } from 'react';
import { AppLayout } from '../layouts/AppLayout';
import { adminNav, lecturerNav } from '../layouts/nav';
import { Button } from '../components/Button';
import { Badge } from '../components/Badge';
import { Spinner } from '../components/Spinner';
import { EmptyState } from '../components/EmptyState';
import { StatCard } from '../components/StatCard';
import { api, getToken } from '../lib/api';
import { formatDate, formatTime } from '../lib/utils';
import type { Course } from '../lib/types';

interface ReportRow {
  date: string;
  course: string;
  code: string;
  student: string;
  matricule: string;
  status: 'present' | 'late' | 'absent';
  time: string;
  ip: string;
}

interface ReportData {
  stats: { total: number; present: number; late: number; absent: number; rate: number; sessionCount: number };
  records: ReportRow[];
}

const defaultStats = { total: 0, present: 0, late: 0, absent: 0, rate: 0, sessionCount: 0 };

export default function Reports({ role }: { role: 'admin' | 'lecturer' }) {
  const [courses, setCourses] = useState<Course[]>([]);
  const [courseId, setCourseId] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [data, setData] = useState<ReportData | null>(null);
  const [exporting, setExporting] = useState<string | null>(null);

  useEffect(() => {
    api.get<{ data: Course[] }>('/api/courses').then((res) => setCourses(res.data)).catch(() => {});
  }, []);

  useEffect(() => {
    const qs = new URLSearchParams();
    if (courseId) qs.set('courseId', courseId);
    if (from) qs.set('from', from);
    if (to) qs.set('to', to);
    api
      .get<ReportData>(`/api/reports?${qs}`)
      .then((res) => setData(res))
      .catch(() => setData({ stats: defaultStats, records: [] }));
  }, [courseId, from, to]);

  const rows = useMemo(() => data?.records || [], [data]);
  const stats = data?.stats || defaultStats;

  const download = async (format: 'pdf' | 'xlsx') => {
    setExporting(format);
    const qs = new URLSearchParams({ format });
    if (courseId) qs.set('courseId', courseId);
    if (from) qs.set('from', from);
    if (to) qs.set('to', to);
    try {
      const res = await fetch(`/api/reports/export?${qs}`, {
        headers: { Authorization: `Bearer ${getToken()}` },
      });
      if (!res.ok) throw new Error('Export failed');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `yibs-attendance.${format}`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'Export failed');
    } finally {
      setExporting(null);
    }
  };

  return (
    <AppLayout
      navItems={role === 'admin' ? adminNav : lecturerNav}
      title="Attendance Reports"
      subtitle="Filter by course and date range, then export"
    >
      <div className="bg-surface-white rounded-xl shadow-card p-card-padding mb-gutter">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-label-sm font-semibold text-on-surface mb-1">Course</label>
            <select
              value={courseId}
              onChange={(e) => setCourseId(e.target.value)}
              className="w-full px-4 py-2.5 border border-outline/30 rounded-lg bg-surface-container-lowest focus:border-sky-blue focus:ring-1 focus:ring-sky-blue outline-none text-label-md"
            >
              <option value="">All courses</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} — {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-label-sm font-semibold text-on-surface mb-1">From</label>
            <input
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="w-full px-4 py-2.5 border border-outline/30 rounded-lg bg-surface-container-lowest focus:border-sky-blue focus:ring-1 focus:ring-sky-blue outline-none text-label-md"
            />
          </div>
          <div>
            <label className="block text-label-sm font-semibold text-on-surface mb-1">To</label>
            <input
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="w-full px-4 py-2.5 border border-outline/30 rounded-lg bg-surface-container-lowest focus:border-sky-blue focus:ring-1 focus:ring-sky-blue outline-none text-label-md"
            />
          </div>
          <div className="flex items-end gap-2">
            <Button variant="primary" size="md" icon="picture_as_pdf" loading={exporting === 'pdf'} onClick={() => download('pdf')}>
              Export PDF
            </Button>
            <Button variant="outline" size="md" icon="table_view" loading={exporting === 'xlsx'} onClick={() => download('xlsx')}>
              Excel
            </Button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter mb-gutter">
        <StatCard label="Average Attendance" value={`${stats.rate}%`} icon="trending_up" tint="bg-sky-blue/5" iconColor="text-sky-blue" />
        <StatCard label="Total Sessions" value={stats.sessionCount} icon="calendar_month" tint="bg-academic-gold/5" iconColor="text-tertiary" />
        <StatCard label="Absence Rate" value={`${stats.total === 0 ? 0 : Math.round((stats.absent / stats.total) * 100)}%`} icon="event_busy" tint="bg-error-container/40" iconColor="text-error-red" />
        <StatCard
          label="Records"
          value={stats.total}
          icon="fact_check"
          tint="bg-emerald-50"
          iconColor="text-emerald-600"
          footer={
            <span className="text-label-sm text-on-surface-variant">
              {stats.present} present · {stats.late} late · {stats.absent} absent
            </span>
          }
        />
      </div>

      <div className="bg-surface-white rounded-xl shadow-card overflow-hidden">
        {!data ? (
          <Spinner />
        ) : rows.length === 0 ? (
          <EmptyState icon="assessment" title="No records match your filters" message="Adjust the course or date range above." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px]">
              <thead>
                <tr className="bg-surface-container-low text-on-surface-variant font-label-sm text-label-sm uppercase tracking-wider">
                  <th className="text-left px-4 py-3">Date</th>
                  <th className="text-left px-4 py-3">Course</th>
                  <th className="text-left px-4 py-3">Student</th>
                  <th className="text-left px-4 py-3">Matricule</th>
                  <th className="text-left px-4 py-3">Status</th>
                  <th className="text-left px-4 py-3">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/20">
                {rows.map((r, i) => (
                  <tr key={i} className="hover:bg-surface-container-lowest">
                    <td className="px-4 py-3 text-label-md text-on-surface">{formatDate(r.date)}</td>
                    <td className="px-4 py-3">
                      <span className="text-label-md text-on-surface font-semibold">{r.code}</span>
                      <span className="text-label-sm text-on-surface-variant block truncate max-w-[180px]">{r.course}</span>
                    </td>
                    <td className="px-4 py-3 text-label-md text-on-surface">{r.student}</td>
                    <td className="px-4 py-3 text-label-md text-on-surface-variant">{r.matricule}</td>
                    <td className="px-4 py-3">
                      <Badge status={r.status}>{r.status}</Badge>
                    </td>
                    <td className="px-4 py-3 text-label-md text-on-surface-variant">{formatTime(r.time)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AppLayout>
  );
}

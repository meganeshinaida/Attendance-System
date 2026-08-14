import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AppLayout } from '../../layouts/AppLayout';
import { studentNav } from '../../layouts/nav';
import { Badge } from '../../components/Badge';
import { Icon } from '../../components/Icon';
import { ProgressRing } from '../../components/ProgressRing';
import { Spinner } from '../../components/Spinner';
import { EmptyState } from '../../components/EmptyState';
import { api } from '../../lib/api';
import { formatDate, formatTime } from '../../lib/utils';
import type { PerCourseSummary } from '../../lib/types';

interface HistoryEntry {
  id: string;
  courseId: string;
  sessionId: string;
  date: string;
  status: 'present' | 'late' | 'absent';
  timestamp: string;
}

const statusBadge: Record<string, string> = { present: 'present', late: 'late', absent: 'absent' };

export default function StudentCourseHistory() {
  const { courseId } = useParams<{ courseId: string }>();
  const navigate = useNavigate();
  const [summary, setSummary] = useState<PerCourseSummary | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await api.get<{ perCourse: PerCourseSummary[]; history: HistoryEntry[] }>(
          '/api/attendance/me'
        );
        const found = res.perCourse.find((c) => c.courseId === courseId);
        setSummary(found || null);
        setHistory(res.history.filter((h) => h.courseId === courseId));
      } catch {
        /* handled */
      } finally {
        setLoading(false);
      }
    })();
  }, [courseId]);

  return (
    <AppLayout
      navItems={studentNav}
      title={summary ? summary.name : 'Attendance History'}
      subtitle={summary ? `${summary.code} · ${summary.semester || '—'}` : ''}
      headerActions={
        <button
          onClick={() => navigate('/student/history')}
          className="p-2 rounded-full text-on-surface-variant hover:bg-surface-container-low transition-colors"
          title="Back"
        >
          <Icon name="arrow_back" />
        </button>
      }
    >
      {loading ? (
        <Spinner />
      ) : !summary ? (
        <div className="bg-surface-white rounded-xl shadow-card">
          <EmptyState icon="search_off" title="Course not found" message="This course has no attendance record for you." />
        </div>
      ) : (
        <>
          <div className="bg-surface-white rounded-xl shadow-card p-card-padding mb-gutter flex items-center gap-5">
            <ProgressRing percentage={summary.percentage} size={88} strokeWidth={7} />
            <div>
              <h2 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-deep-navy">
                {summary.name}
              </h2>
              <p className="text-label-md text-on-surface-variant mt-1">
                {summary.sessionsHeld} sessions held · {summary.present} present · {summary.late} late ·{' '}
                {summary.absent} absent
              </p>
            </div>
          </div>

          <div className="bg-surface-white rounded-xl shadow-card overflow-hidden">
            <div className="px-4 py-3 border-b border-outline-variant/20">
              <h3 className="font-headline-md text-headline-md text-deep-navy">Recent Sessions</h3>
            </div>
            {history.length === 0 ? (
              <EmptyState icon="event_available" title="No sessions recorded" message="Attendance sessions for this course will show up here." />
            ) : (
              <div className="divide-y divide-outline-variant/20">
                {history.map((h) => (
                  <div
                    key={h.id}
                    className={
                      'px-4 py-4 border-l-4 ' +
                      (h.status === 'present'
                        ? 'border-emerald-500'
                        : h.status === 'late'
                          ? 'border-academic-gold'
                          : 'border-error-red')
                    }
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-label-md text-on-surface font-semibold">
                          {formatDate(h.date)}
                        </p>
                        <p className="text-label-sm text-on-surface-variant">
                          Session at {formatTime(h.date)} · checked in {formatTime(h.timestamp)}
                        </p>
                      </div>
                      <Badge status={statusBadge[h.status]}>{h.status}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </AppLayout>
  );
}

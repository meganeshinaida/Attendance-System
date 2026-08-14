import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppLayout } from '../../layouts/AppLayout';
import { studentNav } from '../../layouts/nav';
import { ProgressRing } from '../../components/ProgressRing';
import { Spinner } from '../../components/Spinner';
import { EmptyState } from '../../components/EmptyState';
import { api } from '../../lib/api';
import type { PerCourseSummary } from '../../lib/types';

export default function StudentHistory() {
  const navigate = useNavigate();
  const [summaries, setSummaries] = useState<PerCourseSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get<{ perCourse: PerCourseSummary[] }>('/api/attendance/me')
      .then((res) => setSummaries(res.perCourse))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <AppLayout
      navItems={studentNav}
      title="My Attendance"
      subtitle="Attendance percentage per course"
    >
      {loading ? (
        <Spinner />
      ) : summaries.length === 0 ? (
        <div className="bg-surface-white rounded-xl shadow-card">
          <EmptyState icon="bar_chart" title="No attendance data yet" message="Check in to sessions to build your record." />
        </div>
      ) : (
        <div className="space-y-gutter">
          {summaries.map((s) => (
            <button
              key={s.courseId}
              onClick={() => navigate(`/student/course/${s.courseId}`)}
              className="w-full text-left bg-surface-white rounded-xl shadow-card p-card-padding hover:shadow-lg transition-shadow"
            >
              <div className="flex items-center gap-4">
                <ProgressRing percentage={s.percentage} size={72} strokeWidth={6} />
                <div className="min-w-0 flex-1">
                  <h3 className="font-headline-md text-headline-md text-deep-navy truncate">{s.name}</h3>
                  <p className="text-label-sm text-on-surface-variant">
                    {s.code} · {s.semester || '—'} · {s.sessionsHeld} session{s.sessionsHeld === 1 ? '' : 's'} held
                  </p>
                  <div className="flex gap-2 mt-2">
                    <span className="px-2 py-0.5 rounded-full bg-sky-blue/10 text-primary text-label-sm font-semibold">{s.present} present</span>
                    <span className="px-2 py-0.5 rounded-full bg-academic-gold/20 text-tertiary text-label-sm font-semibold">{s.late} late</span>
                    <span className="px-2 py-0.5 rounded-full bg-error-red/10 text-error-red text-label-sm font-semibold">{s.absent} absent</span>
                  </div>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}
    </AppLayout>
  );
}

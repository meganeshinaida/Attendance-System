import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppLayout } from '../../layouts/AppLayout';
import { lecturerNav } from '../../layouts/nav';
import { Badge } from '../../components/Badge';
import { Icon } from '../../components/Icon';
import { Spinner } from '../../components/Spinner';
import { EmptyState } from '../../components/EmptyState';
import { api } from '../../lib/api';
import { formatDate, formatTime } from '../../lib/utils';
import type { Session } from '../../lib/types';

interface PastSession extends Session {
  course?: { id: string; code: string; name: string };
}

export default function LecturerSessions() {
  const navigate = useNavigate();
  const [sessions, setSessions] = useState<PastSession[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get<{ data: PastSession[] }>('/api/sessions')
      .then((res) => setSessions(res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  return (
    <AppLayout
      navItems={lecturerNav}
      title="Past Sessions"
      subtitle="History of sessions you have run"
    >
      {loading ? (
        <Spinner />
      ) : sessions.length === 0 ? (
        <div className="bg-surface-white rounded-xl shadow-card">
          <EmptyState icon="history" title="No sessions yet" message="Start a session from the dashboard to see it here." />
        </div>
      ) : (
        <div className="bg-surface-white rounded-xl shadow-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px]">
              <thead>
                <tr className="bg-surface-container-low text-on-surface-variant font-label-sm text-label-sm uppercase tracking-wider">
                  <th className="text-left px-4 py-3">Date</th>
                  <th className="text-left px-4 py-3">Course</th>
                  <th className="text-left px-4 py-3">Start</th>
                  <th className="text-left px-4 py-3">Present window</th>
                  <th className="text-left px-4 py-3">Status</th>
                  <th className="text-right px-4 py-3">Report</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/20">
                {sessions.map((s) => (
                  <tr key={s.id} className="hover:bg-surface-container-lowest">
                    <td className="px-4 py-3 text-label-md text-on-surface">{formatDate(s.startTime)}</td>
                    <td className="px-4 py-3">
                      <p className="text-label-md text-on-surface font-semibold">
                        {s.course?.code || '—'} {s.course?.name ? `· ${s.course.name}` : ''}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-label-md text-on-surface-variant">{formatTime(s.startTime)}</td>
                    <td className="px-4 py-3 text-label-md text-on-surface-variant">{s.presentWindowMinutes} min</td>
                    <td className="px-4 py-3">
                      <Badge status={s.status === 'closed' ? 'inactive' : 'active'} dot>
                        {s.status}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex gap-1">
                        <button
                          onClick={() => navigate(`/lecturer/session/${s.id}`)}
                          className="inline-flex items-center gap-1 text-label-sm font-semibold text-sky-blue hover:text-primary"
                        >
                          <Icon name="visibility" className="text-[18px]" />
                          View
                        </button>
                        <button
                          onClick={() => navigate(`/lecturer/reports?courseId=${s.courseId}`)}
                          className="inline-flex items-center gap-1 text-label-sm font-semibold text-sky-blue hover:text-primary"
                        >
                          <Icon name="download" className="text-[18px]" />
                          Export
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </AppLayout>
  );
}

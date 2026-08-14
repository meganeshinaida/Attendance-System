import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AppLayout } from '../../layouts/AppLayout';
import { lecturerNav } from '../../layouts/nav';
import { Button } from '../../components/Button';
import { Badge } from '../../components/Badge';
import { Icon } from '../../components/Icon';
import { Spinner } from '../../components/Spinner';
import { StatCard } from '../../components/StatCard';
import { api } from '../../lib/api';
import { formatCountdown, formatTime } from '../../lib/utils';
import type { SessionRoster, RosterEntry } from '../../lib/types';

const statusBadge: Record<RosterEntry['status'], string> = {
  present: 'present',
  late: 'late',
  absent: 'absent',
  pending: 'pending',
};

export default function LecturerLiveSession() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [data, setData] = useState<SessionRoster | null>(null);
  const [error, setError] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [closing, setClosing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await api.get<SessionRoster>(`/api/sessions/${id}`);
      setData(res);
      setSecondsLeft(Math.max(0, Math.floor((new Date(res.session.endTime).getTime() - Date.now()) / 1000)));
      if (res.session.status === 'closed') {
        setError('This session has closed.');
        if (timerRef.current) clearInterval(timerRef.current);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load session');
      if (timerRef.current) clearInterval(timerRef.current);
    }
  }, [id]);

  useEffect(() => {
    Promise.resolve().then(load);
    const poll = setInterval(load, 4000);
    return () => clearInterval(poll);
  }, [load]);

  useEffect(() => {
    timerRef.current = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const closeSession = async () => {
    if (!window.confirm('End this session now? Students who have not checked in will be marked absent.')) return;
    setClosing(true);
    try {
      await api.post(`/api/sessions/${id}/close`);
      await load();
      navigate('/lecturer');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to close session');
    } finally {
      setClosing(false);
    }
  };

  const editStatus = async (entry: RosterEntry, status: 'present' | 'late' | 'absent') => {
    try {
      await api.post('/api/attendance/manual', {
        sessionId: id,
        studentId: entry.studentId,
        status,
      });
      setEditingId(null);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update status');
    }
  };

  if (!data) {
    return (
      <AppLayout navItems={lecturerNav} title="Live Session" subtitle="Loading...">
        <Spinner />
      </AppLayout>
    );
  }

  const { session, course, stats, roster } = data;

  return (
    <AppLayout
      navItems={lecturerNav}
      title={course?.name || 'Live Session'}
      subtitle={`${course?.code || ''} · Started ${formatTime(session.startTime)}`}
      headerActions={
        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2 bg-error-container/40 border border-error-container/40 rounded-lg px-3 py-2">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-error-red opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-error-red" />
            </span>
            <span className="font-mono font-bold text-headline-md text-error-red">
              {formatCountdown(secondsLeft)}
            </span>
          </div>
          <Button variant="danger" size="md" icon="stop_circle" loading={closing} onClick={closeSession}>
            End Session
          </Button>
        </div>
      }
    >
      {error && (
        <div className="mb-gutter bg-error-container/40 border border-error-container/60 rounded-xl px-4 py-3 text-label-md text-on-error-container">
          {error}
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter mb-gutter">
        <StatCard label="Total Enrolled" value={stats.totalEnrolled} icon="group" tint="bg-sky-blue/5" iconColor="text-sky-blue" />
        <StatCard label="Present" value={stats.present} icon="how_to_reg" tint="bg-emerald-50" iconColor="text-emerald-600" />
        <StatCard label="Late" value={stats.late} icon="schedule" tint="bg-academic-gold/10" iconColor="text-tertiary" />
        <StatCard
          label="Not yet checked in"
          value={stats.pending}
          icon="hourglass_top"
          tint="bg-surface-container-low"
          iconColor="text-on-surface-variant"
          footer={
            <span className="text-label-sm text-on-surface-variant">
              {stats.absent} absent after close
            </span>
          }
        />
      </div>

      <div className="bg-surface-white rounded-xl shadow-card overflow-hidden">
        <div className="px-4 py-3 border-b border-outline-variant/20 flex items-center justify-between">
          <h3 className="font-headline-md text-headline-md text-deep-navy">Live Roster</h3>
          <span className="text-label-sm text-on-surface-variant">
            Present window ends{' '}
            {formatTime(
              new Date(new Date(session.startTime).getTime() + session.presentWindowMinutes * 60000).toISOString()
            )}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px]">
            <thead>
              <tr className="bg-surface-container-low text-on-surface-variant font-label-sm text-label-sm uppercase tracking-wider">
                <th className="text-left px-4 py-3">Student</th>
                <th className="text-left px-4 py-3">Matricule</th>
                <th className="text-left px-4 py-3">Status</th>
                <th className="text-left px-4 py-3">Time</th>
                <th className="text-right px-4 py-3">Manual</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/20">
              {roster.map((entry) => (
                <tr key={entry.studentId} className="hover:bg-surface-container-lowest">
                  <td className="px-4 py-3">
                    <p className="text-label-md text-on-surface font-semibold">{entry.name}</p>
                    <p className="text-label-sm text-on-surface-variant">{entry.email}</p>
                  </td>
                  <td className="px-4 py-3 text-label-md text-on-surface-variant">{entry.matricule || '—'}</td>
                  <td className="px-4 py-3">
                    <Badge status={statusBadge[entry.status]}>
                      {entry.status === 'pending' ? 'Not yet checked in' : entry.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-label-md text-on-surface-variant">
                    {entry.timestamp ? formatTime(entry.timestamp) : '—'}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {editingId === entry.studentId ? (
                      <div className="inline-flex gap-1">
                        <button onClick={() => editStatus(entry, 'present')} className="px-2 py-1 rounded bg-emerald-50 text-emerald-700 text-label-sm font-semibold">P</button>
                        <button onClick={() => editStatus(entry, 'late')} className="px-2 py-1 rounded bg-academic-gold/20 text-tertiary text-label-sm font-semibold">L</button>
                        <button onClick={() => editStatus(entry, 'absent')} className="px-2 py-1 rounded bg-error-container text-error-red text-label-sm font-semibold">A</button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setEditingId(entry.studentId)}
                        className="inline-flex items-center gap-1 text-label-sm font-semibold text-sky-blue hover:text-primary"
                      >
                        <Icon name="edit" className="text-[16px]" />
                        Mark Manually
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AppLayout>
  );
}

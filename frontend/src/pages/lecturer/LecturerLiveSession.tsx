import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { AppLayout } from '../../layouts/AppLayout';
import { lecturerNav } from '../../layouts/nav';
import { Button } from '../../components/Button';
import { Badge } from '../../components/Badge';
import { Icon } from '../../components/Icon';
import { Avatar } from '../../components/Avatar';
import { Spinner } from '../../components/Spinner';
import { api } from '../../lib/api';
import { formatCountdown, formatTime } from '../../lib/utils';
import type { SessionRoster, RosterEntry } from '../../lib/types';

const ARC_LENGTH = 125;

function ProgressArc({ percentage }: { percentage: number }) {
  const offset = ARC_LENGTH - (ARC_LENGTH * Math.min(percentage, 100)) / 100;
  return (
    <svg className="w-full h-full" viewBox="0 0 100 50">
      <path
        className="stroke-surface-container-high"
        d="M 10,50 A 40,40 0 0,1 90,50"
        fill="none"
        strokeWidth="12"
        strokeLinecap="round"
      />
      <path
        className="stroke-sky-blue drop-shadow-md transition-all duration-1000 ease-out"
        d="M 10,50 A 40,40 0 0,1 90,50"
        fill="none"
        strokeWidth="12"
        strokeLinecap="round"
        strokeDasharray={ARC_LENGTH}
        strokeDashoffset={offset}
      />
    </svg>
  );
}

export default function LecturerLiveSession() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [data, setData] = useState<SessionRoster | null>(null);
  const [error, setError] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [closing, setClosing] = useState(false);
  const [qrToken, setQrToken] = useState('');
  const [qrCountdown, setQrCountdown] = useState(0);
  const [editingId, setEditingId] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const qrTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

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

  const rotateQr = useCallback(async () => {
    try {
      const res = await api.post<{ token: string; expiresAt: string }>(`/api/sessions/${id}/qr`, { ttl: 15 });
      setQrToken(res.token);
      setQrCountdown(15);
    } catch {
      // silently fail if not owner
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
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, []);

  useEffect(() => {
    if (data?.session.status !== 'active') return;
    rotateQr();
    const refresh = setInterval(() => rotateQr(), 15000);
    return () => clearInterval(refresh);
  }, [data?.session.status, rotateQr]);

  useEffect(() => {
    qrTimerRef.current = setInterval(() => {
      setQrCountdown((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => { if (qrTimerRef.current) clearInterval(qrTimerRef.current); };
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

  const triggerVerification = async () => {
    await rotateQr();
  };

  const editStatus = async (entry: RosterEntry, status: 'present' | 'late' | 'absent') => {
    try {
      await api.post('/api/attendance/manual', { sessionId: id, studentId: entry.studentId, status });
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
  const percentage = stats.totalEnrolled > 0 ? ((stats.present + stats.late) / stats.totalEnrolled) * 100 : 0;
  const absentStudents = roster.filter((e) => e.status === 'pending');
  const nextAbsent = absentStudents[0] || null;
  const recentCheckins = roster.filter((e) => e.status === 'present' || e.status === 'late').slice(0, 5);

  return (
    <AppLayout navItems={lecturerNav} title="Live Session" subtitle="">
      {/* Header Section */}
      <div className="flex items-center justify-between mb-6 relative">
        <div className="flex items-center gap-3 relative z-10">
          <div className="relative flex items-center justify-center w-12 h-12 rounded-full bg-error-container text-on-error-container">
            <span className="absolute animate-ping opacity-20 text-[32px]">
              <Icon name="wifi" />
            </span>
            <Icon name="wifi" className="relative z-10" />
          </div>
          <div>
            <h1 className="font-extrabold text-headline-lg text-on-background tracking-tight mb-0.5">
              {course?.name || 'Session'}
            </h1>
            <div className="flex items-center gap-2 text-label-md text-on-surface-variant flex-wrap">
              <span>{course?.code}</span>
              <span className="w-1 h-1 rounded-full bg-outline-variant" />
              <span>Started {formatTime(session.startTime)}</span>
              <span className="w-1 h-1 rounded-full bg-outline-variant" />
              <Badge status="active" className="uppercase tracking-widest text-[10px] font-bold">
                Live Session
              </Badge>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 relative z-10">
          <Button
            variant="outline"
            size="md"
            icon="refresh"
            onClick={triggerVerification}
          >
            Trigger Verification
          </Button>
          <Button variant="danger" size="md" icon="stop_circle" loading={closing} onClick={closeSession}>
            End Session
          </Button>
        </div>
      </div>

      {error && (
        <div className="mb-4 bg-error-container/40 border border-error-container/60 rounded-xl px-4 py-3 text-label-md text-on-error-container">
          {error}
        </div>
      )}

      {/* Split Layout: QR Left, Stats Right */}
      <div className="flex gap-6 flex-1">
        {/* Left Panel: QR Code */}
        <div className="flex-1 flex flex-col items-center justify-center bg-surface-white rounded-2xl shadow-card p-8 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-sky-blue/5 to-transparent animate-pulse" />

          <div className="text-center mb-6 relative z-10">
            <h2 className="font-bold text-headline-md text-on-surface mb-1">Scan to Log Attendance</h2>
            <p className="text-body-md text-on-surface-variant">Display this QR code for students to scan.</p>
          </div>

          {qrToken ? (
            <div className="relative bg-surface-white p-4 rounded-xl shadow-md border border-outline-variant/20 w-[320px] h-[320px] flex items-center justify-center z-10">
              {/* Scanning line animation */}
              <div className="absolute top-0 left-0 w-full h-0.5 bg-sky-blue shadow-[0_0_12px_2px_rgba(30,167,224,0.4)] animate-[scan_3s_ease-in-out_infinite] opacity-50 z-20 pointer-events-none" />

              <QRCodeSVG
                value={qrToken}
                size={272}
                bgColor="#ffffff"
                fgColor="#192f59"
                level="M"
                includeMargin={false}
                className="relative z-10"
              />

              {/* Corner markers */}
              <div className="absolute top-3 left-3 w-6 h-6 border-t-[3px] border-l-[3px] border-deep-navy rounded-tl-md z-10" />
              <div className="absolute top-3 right-3 w-6 h-6 border-t-[3px] border-r-[3px] border-deep-navy rounded-tr-md z-10" />
              <div className="absolute bottom-3 left-3 w-6 h-6 border-b-[3px] border-l-[3px] border-deep-navy rounded-bl-md z-10" />
              <div className="absolute bottom-3 right-3 w-6 h-6 border-b-[3px] border-r-[3px] border-deep-navy rounded-br-md z-10" />
            </div>
          ) : (
            <div className="w-[320px] h-[320px] rounded-xl border-2 border-dashed border-outline-variant flex items-center justify-center">
              <Spinner />
            </div>
          )}

          <div className="mt-4 flex items-center justify-center gap-2 text-label-md text-on-surface-variant bg-surface-container-low py-2 px-4 rounded-full z-10">
            <Icon name="refresh" className="text-[18px] text-deep-navy animate-spin" />
            Code refreshes automatically in {qrCountdown}s
          </div>

          {/* Countdown badge */}
          <div className="absolute top-4 right-4 bg-error-container/40 border border-error-container/40 rounded-lg px-3 py-2 z-10">
            <div className="flex items-center gap-2">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-error-red opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-error-red" />
              </span>
              <span className="font-mono font-bold text-headline-md text-error-red">
                {formatCountdown(secondsLeft)}
              </span>
            </div>
          </div>
        </div>

        {/* Right Panel: Stats & Recent Check-ins */}
        <div className="w-[360px] flex flex-col gap-4">
          {/* Manual Attendance Carousel */}
          <div className="bg-surface-white rounded-2xl shadow-card p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-bold text-title-md text-on-surface">Manual Attendance</h3>
              <span className="text-label-sm text-on-surface-variant font-mono">
                {absentStudents.length} remaining
              </span>
            </div>
            {nextAbsent ? (
              <div className="flex flex-col items-center text-center">
                <Avatar name={nextAbsent.name} className="w-14 h-14 text-title-lg mb-2" />
                <p className="font-bold text-headline-sm text-on-surface mb-0.5">{nextAbsent.name}</p>
                <p className="text-label-sm text-on-surface-variant mb-4">
                  {nextAbsent.matricule || nextAbsent.email.split('@')[0]}
                </p>
                <div className="flex gap-2 w-full">
                  <button
                    onClick={() => editStatus(nextAbsent, 'present')}
                    className="flex-1 py-2.5 rounded-xl bg-emerald-500/10 text-emerald-700 font-bold text-label-md hover:bg-emerald-500/20 transition-colors"
                  >
                    Present
                  </button>
                  <button
                    onClick={() => editStatus(nextAbsent, 'late')}
                    className="flex-1 py-2.5 rounded-xl bg-academic-gold/15 text-tertiary font-bold text-label-md hover:bg-academic-gold/25 transition-colors"
                  >
                    Late
                  </button>
                  <button
                    onClick={() => editStatus(nextAbsent, 'absent')}
                    className="flex-1 py-2.5 rounded-xl bg-error-container/40 text-error-red font-bold text-label-md hover:bg-error-container/60 transition-colors"
                  >
                    Absent
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center py-4 text-center">
                <div className="w-12 h-12 rounded-full bg-emerald-500/10 flex items-center justify-center mb-2">
                  <Icon name="check_circle" className="text-[28px] text-emerald-600" />
                </div>
                <p className="font-bold text-title-md text-on-surface">All accounted for</p>
                <p className="text-label-sm text-on-surface-variant mt-1">Every student has been marked.</p>
              </div>
            )}
          </div>

          {/* Check-in Progress */}
          <div className="bg-surface-white rounded-2xl shadow-card p-6 relative overflow-hidden">
            <h3 className="font-bold text-title-md text-on-surface mb-4">Check-in Progress</h3>
            <div className="flex items-end gap-2 mb-1">
              <span className="font-extrabold text-headline-lg text-deep-navy tabular-nums tracking-tighter">
                {stats.present + stats.late}
              </span>
              <span className="font-bold text-headline-md text-on-surface-variant/50 tabular-nums mb-0.5">
                / {stats.totalEnrolled}
              </span>
            </div>
            <p className="text-label-md text-on-surface-variant uppercase tracking-widest mb-4">
              Students Present
            </p>
            <div className="w-full h-[100px] relative">
              <ProgressArc percentage={percentage} />
              <div className="absolute bottom-0 w-full text-center font-bold text-headline-md text-on-surface">
                {Math.round(percentage)}%
              </div>
            </div>
          </div>

          {/* Recent Check-ins */}
          <div className="bg-surface-white rounded-2xl shadow-card p-4 flex-1 flex flex-col min-h-0">
            <div className="flex items-center justify-between mb-3 px-1">
              <h3 className="font-bold text-title-md text-on-surface">Recent Check-ins</h3>
              <span className="relative flex h-3 w-3">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-blue opacity-75" />
                <span className="relative inline-flex rounded-full h-3 w-3 bg-sky-blue" />
              </span>
            </div>
            <div className="flex-1 overflow-y-auto space-y-2">
              {recentCheckins.length === 0 ? (
                <p className="text-label-sm text-on-surface-variant text-center py-4">
                  No check-ins yet. Waiting for students...
                </p>
              ) : (
                recentCheckins.map((entry, i) => (
                  <div
                    key={entry.studentId}
                    className="flex items-center gap-3 p-2.5 rounded-xl bg-surface-container-low/50 hover:bg-surface-container-low transition-colors"
                    style={{ animationDelay: `${i * 100}ms` }}
                  >
                    <Avatar name={entry.name} className="w-10 h-10 text-label-sm" />
                    <div className="flex flex-col flex-1 min-w-0">
                      <span className="text-label-md text-on-surface truncate font-semibold">
                        {entry.name}
                      </span>
                      <span className="text-caption text-on-surface-variant font-mono">
                        ID: {entry.matricule || entry.email.split('@')[0]}
                      </span>
                    </div>
                    <Badge status={entry.status} className="text-[10px]">
                      {entry.status}
                    </Badge>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Full Roster Table (below the split) */}
      <div className="bg-surface-white rounded-2xl shadow-card overflow-hidden mt-6">
        <div className="px-4 py-3 border-b border-outline-variant/20 flex items-center justify-between">
          <h3 className="font-bold text-headline-md text-deep-navy">Full Roster</h3>
          <span className="text-label-sm text-on-surface-variant">
            Present window ends{' '}
            {formatTime(new Date(new Date(session.startTime).getTime() + session.presentWindowMinutes * 60000).toISOString())}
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
                    <Badge status={entry.status}>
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

      <style>{`
        @keyframes scan {
          0% { top: 0; }
          50% { top: 100%; }
          100% { top: 0; }
        }
      `}</style>
    </AppLayout>
  );
}

import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppLayout } from '../../layouts/AppLayout';
import { studentNav } from '../../layouts/nav';
import { Button } from '../../components/Button';
import { Badge } from '../../components/Badge';
import { Icon } from '../../components/Icon';
import { ProgressRing } from '../../components/ProgressRing';
import { Spinner } from '../../components/Spinner';
import { EmptyState } from '../../components/EmptyState';
import { QrScanner } from '../../components/QrScanner';
import { api } from '../../lib/api';
import { useSocket } from '../../lib/socket';
import { formatCountdown } from '../../lib/utils';
import type { Course, Session, StudentHistory } from '../../lib/types';

interface CourseCard extends Course {
  percentage: number;
}

interface ActiveSession extends Session {
  presentWindowEnd: string;
  secondsRemaining: number;
  course?: { id: string; code: string; name: string; semester?: string };
}

export default function StudentDashboard() {
  const navigate = useNavigate();
  const [courses, setCourses] = useState<CourseCard[]>([]);
  const [activeSessions, setActiveSessions] = useState<ActiveSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [marking, setMarking] = useState<string | null>(null);
  const [marked, setMarked] = useState<Record<string, string>>({});
  const [qrInputs, setQrInputs] = useState<Record<string, string>>({});
  const [scanning, setScanning] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [qrNotification, setQrNotification] = useState<string | null>(null);
  const { socket, connected } = useSocket();

  useEffect(() => {
    if (!socket || !connected) return;

    const onQrUpdate = (data: { sessionId: string; courseId: string; token: string; expiresAt: string }) => {
      setQrInputs((prev) => ({ ...prev, [data.sessionId]: data.token }));
      setQrNotification(data.courseId);
      setTimeout(() => setQrNotification(null), 3000);
    };

    socket.on('qr-update', onQrUpdate);
    return () => { socket.off('qr-update', onQrUpdate); };
  }, [socket, connected]);

  useEffect(() => {
    if (!socket || !connected) return;
    activeSessions.forEach((s) => {
      if (s.course?.id) socket.emit('join-course', s.course.id);
    });
    return () => {
      activeSessions.forEach((s) => {
        if (s.course?.id) socket.emit('leave-course', s.course.id);
      });
    };
  }, [socket, connected, activeSessions]);

  const load = useCallback(async () => {
    try {
      const [coursesRes, activeRes, historyRes] = await Promise.all([
        api.get<{ data: Course[] }>('/api/courses'),
        api.get<{ data: ActiveSession[] }>('/api/sessions/active'),
        api.get<StudentHistory>('/api/attendance/me'),
      ]);
      const pctMap = new Map(historyRes.perCourse.map((c) => [c.courseId, c.percentage]));
      setCourses(coursesRes.data.map((c) => ({ ...c, percentage: pctMap.get(c.id) || 0 })));
      setActiveSessions(activeRes.data);
      setError('');
    } catch {
      /* handled */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(load);
    const poll = setInterval(load, 4000);
    return () => clearInterval(poll);
  }, [load]);

  const markPresent = async (session: ActiveSession, overrideToken?: string) => {
    if (marking) return;
    const qrToken = overrideToken || qrInputs[session.id] || '';
    if (!qrToken.trim()) {
      setError('Please enter the QR code displayed by your lecturer.');
      return;
    }
    setMarking(session.id);
    setError('');
    try {
      const res = await api.post<{ record: { status: 'present' | 'late' }; alreadyMarked: boolean }>(
        '/api/attendance/mark',
        { sessionId: session.id, qrToken }
      );
      setMarked((m) => ({ ...m, [session.id]: res.record.status }));
      load();
    } catch (err) {
      if (err instanceof Error && 'code' in err && (err as { code?: string }).code === 'NOT_ON_CAMPUS') {
        navigate('/access-denied');
      } else {
        setError(err instanceof Error ? err.message : 'Could not mark attendance');
      }
    } finally {
      setMarking(null);
    }
  };

  const hasCheckedIn = (sessionId: string) => !!marked[sessionId];

  return (
    <AppLayout
      navItems={studentNav}
      title="My Courses"
      subtitle="Check in when a session is live"
    >
      {loading ? (
        <Spinner />
      ) : (
        <>
          {error && (
            <div className="mb-gutter bg-error-container/40 border border-error-container/60 rounded-xl px-4 py-3 text-label-md text-on-error-container">
              {error}
            </div>
          )}

          {qrNotification && (
            <div className="mb-gutter bg-sky-blue/10 border border-sky-blue/30 rounded-xl px-4 py-3 text-label-md text-primary flex items-center gap-2 animate-slideDown">
              <Icon name="notifications_active" className="text-[20px]" />
              New QR code received — auto-filled below. Scan or enter it to mark attendance.
            </div>
          )}

          {activeSessions.length > 0 && (
            <div className="mb-gutter space-y-4">
              {activeSessions.map((s) => {
                const checked = hasCheckedIn(s.id);
                return (
                  <div
                    key={s.id}
                    className="rounded-xl border border-academic-gold/50 bg-academic-gold/10 p-card-padding relative overflow-hidden animate-slideUp"
                  >
                    <div className="absolute right-0 top-0 w-24 h-24 bg-academic-gold/20 rounded-bl-full" />
                    <div className="relative">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="relative flex h-2.5 w-2.5">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-error-red opacity-75" />
                          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-error-red" />
                        </span>
                        <Badge status="late">Active Session Now</Badge>
                      </div>
                      <h3 className="font-headline-md text-headline-md text-deep-navy">
                        {s.course?.name || 'Attendance session'}
                      </h3>
                      <p className="text-label-md text-on-surface-variant mb-4">
                        {s.course?.code} · {s.course?.semester} ·{' '}
                        <span className="font-mono font-semibold text-error-red">
                          {formatCountdown(s.secondsRemaining || 0)}
                        </span>{' '}
                        remaining
                      </p>
                      {checked ? (
                        <div className="flex items-center gap-2 bg-green-50 border border-green-200 rounded-lg px-4 py-3 text-label-md font-semibold text-green-700">
                          <Icon name="check_circle" filled />
                          {marked[s.id] === 'present' ? 'Marked Present' : 'Marked Late'}
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {scanning === s.id ? (
                            <div className="space-y-3">
                              <QrScanner
                                className="bg-surface-white rounded-xl p-2 border border-outline-variant/30"
                                onScan={(code) => {
                                  setScanning(null);
                                  setQrInputs((prev) => ({ ...prev, [s.id]: code }));
                                  markPresent(s, code);
                                }}
                                onError={(msg) => {
                                  setScanning(null);
                                  setError(msg);
                                }}
                              />
                              <Button
                                variant="outline"
                                size="md"
                                icon="close"
                                onClick={() => setScanning(null)}
                                className="w-full"
                              >
                                Cancel Scan
                              </Button>
                            </div>
                          ) : (
                            <>
                              <Button
                                variant="primary"
                                size="lg"
                                icon="photo_camera"
                                onClick={() => setScanning(s.id)}
                                className="w-full"
                              >
                                Scan QR Code
                              </Button>
                              <div className="flex items-center gap-3">
                                <div className="flex-1 h-px bg-outline-variant/40" />
                                <span className="text-label-sm text-on-surface-variant">or</span>
                                <div className="flex-1 h-px bg-outline-variant/40" />
                              </div>
                              <div>
                                <label className="text-label-sm text-on-surface-variant mb-1 block font-medium">
                                  Enter QR code manually
                                </label>
                                <input
                                  value={qrInputs[s.id] || ''}
                                  onChange={(e) => setQrInputs((prev) => ({ ...prev, [s.id]: e.target.value }))}
                                  placeholder="Paste or type the QR code here"
                                  className="w-full px-4 py-2.5 bg-surface-white border border-deep-navy/20 rounded-lg focus:border-sky-blue focus:ring-1 focus:ring-sky-blue outline-none text-label-md font-mono"
                                />
                              </div>
                              <Button
                                variant="gold"
                                size="lg"
                                icon="wifi_tethering"
                                loading={marking === s.id}
                                onClick={() => markPresent(s)}
                                className="w-full"
                              >
                                Mark Present
                              </Button>
                            </>
                          )}
                        </div>
                      )}
                      {!checked && (
                        <p className="text-label-sm text-on-surface-variant mt-3">
                          Present window ends at{' '}
                          {new Date(s.presentWindowEnd).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                          . Must be on campus Wi-Fi.
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <h3 className="font-headline-md text-headline-md text-deep-navy mb-4">Enrolled Courses</h3>
          {courses.length === 0 ? (
            <div className="bg-surface-white rounded-xl shadow-card animate-fadeIn">
              <EmptyState icon="menu_book" title="No courses enrolled" message="Your enrolled courses will appear here." />
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-gutter">
              {courses.map((c) => (
                <button
                  key={c.id}
                  onClick={() => navigate(`/student/course/${c.id}`)}
                  className="group text-left bg-surface-white rounded-xl shadow-card border-l-4 border-sky-blue p-card-padding hover:shadow-lg transition-shadow hover-lift"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <Badge status="lecturer">{c.code}</Badge>
                      <h4 className="font-headline-md text-headline-md text-deep-navy mt-2">{c.name}</h4>
                      <p className="text-label-sm text-on-surface-variant mt-1">{c.semester || '—'}</p>
                    </div>
                    <ProgressRing percentage={c.percentage} size={64} strokeWidth={6} />
                  </div>
                  <p className="flex items-center gap-1.5 text-label-sm text-on-surface-variant mt-3">
                    <Icon name="trending_up" className="text-[16px]" />
                    {c.percentage}% attendance
                  </p>
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </AppLayout>
  );
}

import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppLayout } from '../../layouts/AppLayout';
import { lecturerNav } from '../../layouts/nav';
import { Button } from '../../components/Button';
import { Modal } from '../../components/Modal';
import { Badge } from '../../components/Badge';
import { Icon } from '../../components/Icon';
import { Spinner } from '../../components/Spinner';
import { EmptyState } from '../../components/EmptyState';
import { api } from '../../lib/api';
import { formatDate, formatCountdown } from '../../lib/utils';
import { useAuth } from '../../context/AuthContext';
import type { Course, Session } from '../../lib/types';

interface CourseCard extends Course {
  activeSession?: Session;
}

interface PastSession extends Session {
  course?: { id: string; code: string; name: string };
}

const emptyForm = { durationMinutes: 10, presentWindowMinutes: 5 };

export default function LecturerDashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [courses, setCourses] = useState<CourseCard[]>([]);
  const [pastSessions, setPastSessions] = useState<PastSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [starting, setStarting] = useState<Course | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');
  const [creating, setCreating] = useState(false);

  const load = async () => {
    try {
      const [coursesRes, activeRes, pastRes] = await Promise.all([
        api.get<{ data: CourseCard[] }>('/api/courses'),
        api.get<{ data: Session[] }>('/api/sessions/active'),
        api.get<{ data: PastSession[] }>('/api/sessions?status=closed&limit=6'),
      ]);
      const activeByCourse = new Map(activeRes.data.map((s) => [s.courseId, s]));
      setCourses(
        coursesRes.data.map((c) => ({ ...c, activeSession: activeByCourse.get(c.id) }))
      );
      setPastSessions(pastRes.data.slice(0, 6));
    } catch {
      /* handled */
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    Promise.resolve().then(load);
  }, []);

  const openStart = (c: Course) => {
    setStarting(c);
    setForm(emptyForm);
    setError('');
    setModalOpen(true);
  };

  const startSession = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!starting) return;
    setCreating(true);
    setError('');
    try {
      const res = await api.post<{ session: Session }>('/api/sessions', {
        courseId: starting.id,
        durationMinutes: Number(form.durationMinutes),
        presentWindowMinutes: Number(form.presentWindowMinutes),
      });
      setModalOpen(false);
      navigate(`/lecturer/session/${res.session.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start session');
    } finally {
      setCreating(false);
    }
  };

  return (
    <AppLayout
      navItems={lecturerNav}
      title={`Welcome back, ${user?.name || 'Lecturer'}`}
      subtitle="Select a course to start an attendance session"
    >
      {loading ? (
        <Spinner />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-gutter">
            {courses.map((c) => (
              <div
                key={c.id}
                className="relative overflow-hidden bg-surface-white rounded-xl shadow-card border-l-4 border-sky-blue p-card-padding hover-lift"
              >
                <Icon
                  name="menu_book"
                  className="absolute -right-6 -bottom-6 text-[120px] text-surface-container-low opacity-50 pointer-events-none"
                />
                <div className="relative">
                  <div className="flex items-center justify-between mb-3">
                    <Badge status="lecturer">{c.code}</Badge>
                    <span className="text-label-sm text-on-surface-variant">{c.semester || '—'}</span>
                  </div>
                  <h3 className="font-headline-md text-headline-md text-deep-navy mb-1">{c.name}</h3>
                  <p className="flex items-center gap-2 text-label-md text-on-surface-variant mb-4">
                    <Icon name="group" className="text-[18px]" />
                    {c.enrolledCount} students enrolled
                  </p>

                  {c.activeSession ? (
                    <div className="space-y-3">
                      <div className="flex items-center gap-2 bg-error-container/30 border border-error-container/40 rounded-lg px-3 py-2">
                        <span className="relative flex h-2.5 w-2.5">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-error-red opacity-75" />
                          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-error-red" />
                        </span>
                        <span className="text-label-sm font-semibold text-on-surface">
                          Session live · {formatCountdown(c.activeSession.secondsRemaining || 0)}
                        </span>
                      </div>
                      <Button
                        variant="primary"
                        className="w-full"
                        icon="sensors"
                        onClick={() => navigate(`/lecturer/session/${c.activeSession!.id}`)}
                      >
                        Open Live Session
                      </Button>
                    </div>
                  ) : (
                    <Button variant="gold" className="w-full" icon="play_arrow" onClick={() => openStart(c)}>
                      Start Session
                    </Button>
                  )}
                </div>
              </div>
            ))}
            {courses.length === 0 && (
              <div className="md:col-span-2 xl:col-span-3 animate-fadeIn">
                <EmptyState icon="menu_book" title="No courses assigned yet" message="Contact an admin to get assigned to courses." />
              </div>
            )}
          </div>

          <div className="bg-surface-white rounded-xl shadow-card p-card-padding mt-gutter">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-headline-md text-headline-md text-deep-navy">Past Sessions</h3>
              <Button variant="ghost" size="sm" onClick={() => navigate('/lecturer/sessions')}>
                View all
              </Button>
            </div>
            {pastSessions.length === 0 ? (
              <div className="animate-fadeIn">
                <EmptyState icon="history" title="No past sessions" message="Sessions you run will appear here." />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px]">
                  <thead>
                    <tr className="bg-surface-container-low text-on-surface-variant font-label-sm text-label-sm uppercase tracking-wider">
                      <th className="text-left px-4 py-3">Date</th>
                      <th className="text-left px-4 py-3">Course</th>
                      <th className="text-left px-4 py-3">Start</th>
                      <th className="text-left px-4 py-3">Window</th>
                      <th className="text-right px-4 py-3">Report</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant/20">
                    {pastSessions.map((s) => (
                      <tr key={s.id} className="hover:bg-surface-container-lowest hover-lift">
                        <td className="px-4 py-3 text-label-md text-on-surface">{formatDate(s.startTime)}</td>
                        <td className="px-4 py-3 text-label-md text-on-surface font-semibold">
                          {s.course?.code || '—'} {s.course?.name ? `· ${s.course.name}` : ''}
                        </td>
                        <td className="px-4 py-3 text-label-md text-on-surface-variant">{formatDate(s.startTime)}</td>
                        <td className="px-4 py-3 text-label-md text-on-surface-variant">{s.presentWindowMinutes}m</td>
                        <td className="px-4 py-3 text-right">
                          <button
                            onClick={() => navigate(`/lecturer/reports?courseId=${s.courseId}`)}
                            className="inline-flex items-center gap-1 text-label-sm font-semibold text-sky-blue hover:text-primary"
                          >
                            <Icon name="download" className="text-[18px]" />
                            Export
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Start Live Session"
        subtitle={starting ? `${starting.code} — ${starting.name}` : ''}
        maxWidth="max-w-md"
      >
        <form onSubmit={startSession} className="flex flex-col gap-4">
          {error && (
            <p className="text-label-sm text-error-red bg-error-container/40 border border-error-container rounded-lg px-3 py-2">
              {error}
            </p>
          )}
          <div>
            <label className="block text-label-sm font-semibold text-on-surface mb-1">
              Total duration (minutes)
            </label>
            <input
              type="number"
              min={1}
              max={180}
              required
              value={form.durationMinutes}
              onChange={(e) => setForm({ ...form, durationMinutes: Number(e.target.value) })}
              className="w-full px-4 py-2.5 border border-outline/30 rounded-lg bg-surface-container-lowest focus:border-sky-blue focus:ring-1 focus:ring-sky-blue outline-none text-label-md"
            />
            <p className="text-label-sm text-on-surface-variant mt-1">
              The session auto-closes after this time.
            </p>
          </div>
          <div>
            <label className="block text-label-sm font-semibold text-on-surface mb-1">
              Present window (minutes)
            </label>
            <input
              type="number"
              min={0}
              required
              value={form.presentWindowMinutes}
              onChange={(e) => setForm({ ...form, presentWindowMinutes: Number(e.target.value) })}
              className="w-full px-4 py-2.5 border border-outline/30 rounded-lg bg-surface-container-lowest focus:border-sky-blue focus:ring-1 focus:ring-sky-blue outline-none text-label-md"
            />
            <p className="text-label-sm text-on-surface-variant mt-1">
              Check-ins within this window count as <span className="font-semibold text-primary">Present</span>;
              after it, <span className="font-semibold text-tertiary">Late</span>.
            </p>
          </div>
          <div className="flex justify-end gap-3 mt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={creating} variant="gold" icon="rocket_launch">
              Start Now
            </Button>
          </div>
        </form>
      </Modal>
    </AppLayout>
  );
}

import { useEffect, useState } from 'react';
import { AppLayout } from '../../layouts/AppLayout';
import { adminNav } from '../../layouts/nav';
import { Button } from '../../components/Button';
import { Modal } from '../../components/Modal';
import { Badge } from '../../components/Badge';
import { Icon } from '../../components/Icon';
import { Spinner } from '../../components/Spinner';
import { EmptyState } from '../../components/EmptyState';
import { api } from '../../lib/api';
import type { Course, User } from '../../lib/types';

interface CourseDetail extends Course {
  lecturer: string | null;
  enrolledStudents: string[];
}

const emptyForm = {
  code: '',
  name: '',
  lecturerId: '',
  semester: '',
  enrolledStudents: [] as string[],
};

export default function ManageCourses() {
  const [courses, setCourses] = useState<CourseDetail[]>([]);
  const [lecturers, setLecturers] = useState<User[]>([]);
  const [students, setStudents] = useState<User[]>([]);
  const [semester, setSemester] = useState('');
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CourseDetail | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    try {
      const [c, l, s] = await Promise.all([
        api.get<{ data: CourseDetail[] }>(`/api/courses${semester ? `?semester=${encodeURIComponent(semester)}` : ''}`),
        api.get<{ data: User[] }>('/api/users?role=lecturer&limit=200'),
        api.get<{ data: User[] }>('/api/users?role=student&limit=500'),
      ]);
      setCourses(c.data);
      setLecturers(l.data);
      setStudents(s.data);
    } catch {
      /* handled */
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    Promise.all([
      api.get<{ data: CourseDetail[] }>(`/api/courses${semester ? `?semester=${encodeURIComponent(semester)}` : ''}`),
      api.get<{ data: User[] }>('/api/users?role=lecturer&limit=200'),
      api.get<{ data: User[] }>('/api/users?role=student&limit=500'),
    ])
      .then(([c, l, s]) => {
        setCourses(c.data);
        setLecturers(l.data);
        setStudents(s.data);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [semester]);

  const semesters = [...new Set(courses.map((c) => c.semester).filter((s): s is string => !!s))];

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setError('');
    setModalOpen(true);
  };

  const openEdit = (c: CourseDetail) => {
    setEditing(c);
    setForm({
      code: c.code,
      name: c.name,
      lecturerId: c.lecturerId || '',
      semester: c.semester || '',
      enrolledStudents: c.enrolledStudents || [],
    });
    setError('');
    setModalOpen(true);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const body = {
        code: form.code,
        name: form.name,
        lecturerId: form.lecturerId || null,
        semester: form.semester,
        enrolledStudents: form.enrolledStudents,
      };
      if (editing) {
        await api.put(`/api/courses/${editing.id}`, body);
      } else {
        await api.post('/api/courses', body);
      }
      setModalOpen(false);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save course');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (c: CourseDetail) => {
    if (!window.confirm(`Delete ${c.code} ${c.name}? This also removes attendance data linked to it.`)) return;
    try {
      await api.delete(`/api/courses/${c.id}`);
      load();
    } catch {
      /* handled */
    }
  };

  const toggleStudent = (id: string) => {
    setForm((f) => ({
      ...f,
      enrolledStudents: f.enrolledStudents.includes(id)
        ? f.enrolledStudents.filter((s) => s !== id)
        : [...f.enrolledStudents, id],
    }));
  };

  return (
    <AppLayout
      navItems={adminNav}
      title="Manage Courses"
      subtitle="Assign lecturers and enroll students"
      headerActions={
        <Button variant="gold" size="md" icon="add" onClick={openCreate}>
          Add Course
        </Button>
      }
    >
      <div className="flex flex-wrap gap-2 mb-gutter">
        <button
          onClick={() => setSemester('')}
          className={
            'px-4 py-2 rounded-full text-label-sm font-semibold border transition-colors ' +
            (semester === ''
              ? 'bg-primary-container text-on-primary-container border-primary-container'
              : 'bg-surface-white text-on-surface-variant border-outline-variant/40 hover:bg-surface-container-low')
          }
        >
          All
        </button>
        {semesters.map((s) => (
          <button
            key={s}
            onClick={() => setSemester(s)}
            className={
              'px-4 py-2 rounded-full text-label-sm font-semibold border transition-colors ' +
              (semester === s
                ? 'bg-primary-container text-on-primary-container border-primary-container'
                : 'bg-surface-white text-on-surface-variant border-outline-variant/40 hover:bg-surface-container-low')
            }
          >
            {s}
          </button>
        ))}
      </div>

      {loading ? (
        <Spinner />
      ) : courses.length === 0 ? (
        <div className="bg-surface-white rounded-xl shadow-card animate-fadeIn">
          <EmptyState icon="menu_book" title="No courses yet" message="Click Add Course to create the first one." />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-gutter">
          {courses.map((c) => (
            <div
              key={c.id}
              className="group relative overflow-hidden bg-surface-white rounded-xl shadow-card border-l-4 border-sky-blue p-card-padding hover-lift"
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
                <div className="space-y-1.5 mt-3">
                  <p className="flex items-center gap-2 text-label-md text-on-surface-variant">
                    <Icon name="person" className="text-[18px]" />
                    {c.lecturer || 'No lecturer assigned'}
                  </p>
                  <p className="flex items-center gap-2 text-label-md text-on-surface-variant">
                    <Icon name="group" className="text-[18px]" />
                    {c.enrolledCount} enrolled
                  </p>
                </div>
                <div className="absolute inset-0 bg-surface-white/90 backdrop-blur-[2px] opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                  <Button size="sm" variant="primary" icon="edit" onClick={() => openEdit(c)}>
                    Edit
                  </Button>
                  <Button size="sm" variant="outline" icon="delete" onClick={() => remove(c)}>
                    Delete
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Course' : 'Add New Course'}
        subtitle={editing ? `Updating ${editing.code}` : 'Create a course and assign its lecturer'}
        maxWidth="max-w-xl"
      >
        <form onSubmit={submit} className="flex flex-col gap-4">
          {error && (
            <p className="text-label-sm text-error-red bg-error-container/40 border border-error-container rounded-lg px-3 py-2">
              {error}
            </p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-label-sm font-semibold text-on-surface mb-1">Course code</label>
              <input
                required
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value })}
                placeholder="e.g. BUS201"
                className="w-full px-4 py-2.5 border border-outline/30 rounded-lg bg-surface-container-lowest focus:border-sky-blue focus:ring-1 focus:ring-sky-blue outline-none text-label-md"
              />
            </div>
            <div>
              <label className="block text-label-sm font-semibold text-on-surface mb-1">Semester</label>
              <input
                value={form.semester}
                onChange={(e) => setForm({ ...form, semester: e.target.value })}
                placeholder="e.g. Fall 2026"
                className="w-full px-4 py-2.5 border border-outline/30 rounded-lg bg-surface-container-lowest focus:border-sky-blue focus:ring-1 focus:ring-sky-blue outline-none text-label-md"
              />
            </div>
          </div>
          <div>
            <label className="block text-label-sm font-semibold text-on-surface mb-1">Course name</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Principles of Management"
              className="w-full px-4 py-2.5 border border-outline/30 rounded-lg bg-surface-container-lowest focus:border-sky-blue focus:ring-1 focus:ring-sky-blue outline-none text-label-md"
            />
          </div>
          <div>
            <label className="block text-label-sm font-semibold text-on-surface mb-1">Assigned lecturer</label>
            <select
              value={form.lecturerId}
              onChange={(e) => setForm({ ...form, lecturerId: e.target.value })}
              className="w-full px-4 py-2.5 border border-outline/30 rounded-lg bg-surface-container-lowest focus:border-sky-blue focus:ring-1 focus:ring-sky-blue outline-none text-label-md"
            >
              <option value="">No lecturer</option>
              {lecturers.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name} ({l.email})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-label-sm font-semibold text-on-surface mb-2">
              Enrolled students ({form.enrolledStudents.length})
            </label>
            <div className="max-h-48 overflow-y-auto border border-outline/30 rounded-lg p-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
              {students.map((s) => (
                <label
                  key={s.id}
                  className="flex items-center gap-2 text-label-md cursor-pointer hover:bg-surface-container-low rounded px-2 py-1"
                >
                  <input
                    type="checkbox"
                    checked={form.enrolledStudents.includes(s.id)}
                    onChange={() => toggleStudent(s.id)}
                    className="accent-sky-blue"
                  />
                  <span>
                    <span className="font-semibold">{s.studentIdOrStaffId || '—'}</span> · {s.name}
                  </span>
                </label>
              ))}
              {students.length === 0 && (
                <p className="text-label-sm text-on-surface-variant">No students yet — create student accounts first.</p>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-3 mt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving} variant="gold">
              {editing ? 'Save Changes' : 'Create Course'}
            </Button>
          </div>
        </form>
      </Modal>
    </AppLayout>
  );
}

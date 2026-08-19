import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AppLayout } from '../../layouts/AppLayout';
import { adminNav } from '../../layouts/nav';
import { Button } from '../../components/Button';
import { Modal } from '../../components/Modal';
import { Badge } from '../../components/Badge';
import { Avatar } from '../../components/Avatar';
import { Icon } from '../../components/Icon';
import { Spinner } from '../../components/Spinner';
import { EmptyState } from '../../components/EmptyState';
import { api } from '../../lib/api';
import type { User, Course } from '../../lib/types';

interface UserRow extends User {
  courseCount: number;
}

const roleBadge: Record<string, string> = { admin: 'admin', lecturer: 'lecturer', student: 'student' };

const emptyForm = {
  name: '',
  email: '',
  password: '',
  role: 'student',
  studentIdOrStaffId: '',
  department: '',
  courses: [] as string[],
};

export default function ManageUsers() {
  const [params] = useSearchParams();
  const [users, setUsers] = useState<UserRow[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(params.get('new') === '1');
  const [editing, setEditing] = useState<UserRow | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const [u, c] = await Promise.all([
        api.get<{ data: UserRow[] }>(
          `/api/users?limit=200${roleFilter ? `&role=${roleFilter}` : ''}${search ? `&search=${encodeURIComponent(search)}` : ''}`
        ),
        api.get<{ data: Course[] }>('/api/courses'),
      ]);
      setUsers(u.data);
      setCourses(c.data);
    } catch {
      /* handled by api client */
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(load, search === '' ? 0 : 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search, roleFilter]);

  const filtered = useMemo(() => {
    if (!search) return users;
    const q = search.toLowerCase();
    return users.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.studentIdOrStaffId || '').toLowerCase().includes(q)
    );
  }, [users, search]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setError('');
    setModalOpen(true);
  };

  const openEdit = (u: UserRow) => {
    setEditing(u);
    setForm({
      name: u.name,
      email: u.email,
      password: '',
      role: u.role,
      studentIdOrStaffId: u.studentIdOrStaffId || '',
      department: u.department || '',
      courses: u.courses || [],
    });
    setError('');
    setModalOpen(true);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (editing) {
        const body: Record<string, unknown> = {
          name: form.name,
          email: form.email,
          role: form.role,
          studentIdOrStaffId: form.studentIdOrStaffId,
          department: form.department,
          courses: form.courses,
        };
        if (form.password) body.password = form.password;
        await api.put(`/api/users/${editing.id}`, body);
      } else {
        await api.post('/api/users', { ...form, password: form.password || 'password123' });
      }
      setModalOpen(false);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save user');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (u: UserRow) => {
    if (!window.confirm(`Delete ${u.name}? This cannot be undone.`)) return;
    try {
      await api.delete(`/api/users/${u.id}`);
      load();
    } catch {
      /* handled */
    }
  };

  const toggleCourse = (id: string) => {
    setForm((f) => ({
      ...f,
      courses: f.courses.includes(id) ? f.courses.filter((c) => c !== id) : [...f.courses, id],
    }));
  };

  return (
    <AppLayout
      navItems={adminNav}
      title="Manage Users"
      subtitle="Create, edit and deactivate accounts"
      headerActions={
        <Button variant="gold" size="md" icon="add" onClick={openCreate}>
          Add User
        </Button>
      }
    >
      <div className="flex flex-col sm:flex-row gap-3 mb-gutter">
        <div className="relative flex-1 max-w-md">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-on-surface-variant">
            <Icon name="search" />
          </span>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email or ID..."
            className="w-full pl-10 pr-4 py-2.5 border border-outline-variant/40 rounded-lg bg-surface-white focus:border-sky-blue focus:ring-1 focus:ring-sky-blue outline-none text-label-md"
          />
        </div>
        <div className="flex gap-2">
          {['', 'student', 'lecturer', 'admin'].map((r) => (
            <button
              key={r || 'all'}
              onClick={() => setRoleFilter(r)}
              className={
                'px-4 py-2 rounded-lg text-label-sm font-semibold border transition-colors ' +
                (roleFilter === r
                  ? 'bg-primary-container text-on-primary-container border-primary-container'
                  : 'bg-surface-white text-on-surface-variant border-outline-variant/40 hover:bg-surface-container-low')
              }
            >
              {r === '' ? 'All' : r[0].toUpperCase() + r.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-surface-white rounded-xl shadow-card overflow-hidden">
        {loading ? (
          <Spinner />
        ) : filtered.length === 0 ? (
          <EmptyState icon="group_off" title="No users found" message="Try adjusting the search or filters." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px]">
              <thead>
                <tr className="bg-surface-container-low text-on-surface-variant font-label-sm text-label-sm uppercase tracking-wider">
                  <th className="text-left px-4 py-3">User</th>
                  <th className="text-left px-4 py-3">Role</th>
                  <th className="text-left px-4 py-3">Department</th>
                  <th className="text-left px-4 py-3">ID</th>
                  <th className="text-left px-4 py-3">Status</th>
                  <th className="text-right px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/20">
                {filtered.map((u) => (
                  <tr key={u.id} className="hover:bg-surface-container-lowest">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar name={u.name} className="w-9 h-9" />
                        <div className="min-w-0">
                          <p className="text-label-md text-on-surface font-semibold truncate">{u.name}</p>
                          <p className="text-label-sm text-on-surface-variant truncate">{u.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge status={roleBadge[u.role]}>{u.role}</Badge>
                    </td>
                    <td className="px-4 py-3 text-label-md text-on-surface-variant">{u.department || '—'}</td>
                    <td className="px-4 py-3 text-label-md text-on-surface-variant">{u.studentIdOrStaffId || '—'}</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1.5 text-label-sm font-semibold">
                        <span
                          className={
                            'w-2 h-2 rounded-full ' + (u.isActive ? 'bg-[#4CAF50]' : 'bg-outline')
                          }
                        />
                        <span className={u.isActive ? 'text-green-700' : 'text-on-surface-variant'}>
                          {u.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          onClick={() => openEdit(u)}
                          className="p-2 rounded-lg text-on-surface-variant hover:bg-surface-container-low hover:text-sky-blue transition-colors"
                          title="Edit"
                        >
                          <Icon name="edit" className="text-[18px]" />
                        </button>
                        <button
                          onClick={() => remove(u)}
                          className="p-2 rounded-lg text-on-surface-variant hover:bg-error-container hover:text-error-red transition-colors"
                          title="Delete"
                        >
                          <Icon name="delete" className="text-[18px]" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit User' : 'Add New User'}
        subtitle={editing ? `Updating ${editing.name}` : 'Create a student, lecturer or admin account'}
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
              <label className="block text-label-sm font-semibold text-on-surface mb-1">Full name</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Acha Sarah"
                className="w-full px-4 py-2.5 border border-outline/30 rounded-lg bg-surface-container-lowest focus:border-sky-blue focus:ring-1 focus:ring-sky-blue outline-none text-label-md"
              />
            </div>
            <div>
              <label className="block text-label-sm font-semibold text-on-surface mb-1">Email</label>
              <input
                required
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="name@yibs.test"
                className="w-full px-4 py-2.5 border border-outline/30 rounded-lg bg-surface-container-lowest focus:border-sky-blue focus:ring-1 focus:ring-sky-blue outline-none text-label-md"
              />
            </div>
            <div>
              <label className="block text-label-sm font-semibold text-on-surface mb-1">Role</label>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="w-full px-4 py-2.5 border border-outline/30 rounded-lg bg-surface-container-lowest focus:border-sky-blue focus:ring-1 focus:ring-sky-blue outline-none text-label-md"
              >
                <option value="student">Student</option>
                <option value="lecturer">Lecturer</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <div>
              <label className="block text-label-sm font-semibold text-on-surface mb-1">
                {form.role === 'student' ? 'Student ID' : form.role === 'lecturer' ? 'Staff ID' : 'Staff ID'}
              </label>
              <input
                value={form.studentIdOrStaffId}
                onChange={(e) => setForm({ ...form, studentIdOrStaffId: e.target.value })}
                placeholder="e.g. FE21A001"
                className="w-full px-4 py-2.5 border border-outline/30 rounded-lg bg-surface-container-lowest focus:border-sky-blue focus:ring-1 focus:ring-sky-blue outline-none text-label-md"
              />
            </div>
            <div>
              <label className="block text-label-sm font-semibold text-on-surface mb-1">Department</label>
              <input
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                placeholder="e.g. Accounting"
                className="w-full px-4 py-2.5 border border-outline/30 rounded-lg bg-surface-container-lowest focus:border-sky-blue focus:ring-1 focus:ring-sky-blue outline-none text-label-md"
              />
            </div>
            <div>
              <label className="block text-label-sm font-semibold text-on-surface mb-1">
                {editing ? 'New password (leave blank to keep)' : 'Password'}
              </label>
              <input
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Min. 6 characters"
                className="w-full px-4 py-2.5 border border-outline/30 rounded-lg bg-surface-container-lowest focus:border-sky-blue focus:ring-1 focus:ring-sky-blue outline-none text-label-md"
              />
            </div>
          </div>

          {(form.role === 'student' || form.role === 'lecturer') && (
            <div>
              <label className="block text-label-sm font-semibold text-on-surface mb-2">
                {form.role === 'student' ? 'Enrolled courses' : 'Assigned courses'}
              </label>
              <div className="max-h-40 overflow-y-auto border border-outline/30 rounded-lg p-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
                {courses.map((c) => (
                  <label key={c.id} className="flex items-center gap-2 text-label-md cursor-pointer hover:bg-surface-container-low rounded px-2 py-1">
                    <input
                      type="checkbox"
                      checked={form.courses.includes(c.id)}
                      onChange={() => toggleCourse(c.id)}
                      className="accent-sky-blue"
                    />
                    <span>
                      <span className="font-semibold">{c.code}</span> · {c.name}
                    </span>
                  </label>
                ))}
                {courses.length === 0 && (
                  <p className="text-label-sm text-on-surface-variant">No courses yet — create courses first.</p>
                )}
              </div>
            </div>
          )}

          <div className="flex justify-end gap-3 mt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving} variant="gold">
              {editing ? 'Save Changes' : 'Create User'}
            </Button>
          </div>
        </form>
      </Modal>
    </AppLayout>
  );
}

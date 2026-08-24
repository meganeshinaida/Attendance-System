import { useState } from 'react';
import { AppLayout } from '../layouts/AppLayout';
import { adminNav, lecturerNav, studentNav } from '../layouts/nav';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { Button } from '../components/Button';
import { Icon } from '../components/Icon';
import { Avatar } from '../components/Avatar';
import { Badge } from '../components/Badge';
import type { PasswordChangePayload, ProfileUpdatePayload } from '../lib/types';

function navFor(role?: string) {
  if (role === 'admin') return adminNav;
  if (role === 'lecturer') return lecturerNav;
  return studentNav;
}

function InfoRow({ label, value }: { label: string; value?: string }) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-outline-variant/20 last:border-0">
      <span className="text-label-sm text-on-surface-variant">{label}</span>
      <span className="text-label-md font-semibold text-on-surface">{value || '—'}</span>
    </div>
  );
}

export default function Profile() {
  const { user, refreshUser } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [studentIdOrStaffId, setStudentIdOrStaffId] = useState(user?.studentIdOrStaffId || '');
  const [department, setDepartment] = useState(user?.department || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordMsg, setPasswordMsg] = useState<{ ok: boolean; text: string } | null>(null);

  if (!user) return null;

  const memberSince = user.createdAt ? new Date(user.createdAt).toLocaleDateString() : '';

  const onSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg(null);
    try {
      const payload: ProfileUpdatePayload = { name, studentIdOrStaffId, department };
      await api.put('/api/auth/profile', payload);
      await refreshUser();
      setProfileMsg({ ok: true, text: 'Profile updated successfully.' });
    } catch (err) {
      setProfileMsg({
        ok: false,
        text: err instanceof Error ? err.message : 'Failed to update profile',
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const onSavePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordMsg(null);
    if (newPassword.length < 6) {
      setPasswordMsg({ ok: false, text: 'New password must be at least 6 characters' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordMsg({ ok: false, text: 'Passwords do not match' });
      return;
    }
    setSavingPassword(true);
    try {
      const payload: PasswordChangePayload = { currentPassword, newPassword };
      await api.put('/api/auth/password', payload);
      setPasswordMsg({ ok: true, text: 'Password changed successfully.' });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setPasswordMsg({
        ok: false,
        text: err instanceof Error ? err.message : 'Failed to change password',
      });
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <AppLayout
      navItems={navFor(user.role)}
      title="My Profile"
      subtitle="View and update your account details"
    >
      <div className="max-w-2xl mx-auto flex flex-col gap-6">
        <section className="bg-surface-white rounded-xl shadow-card border border-outline-variant/30 p-card-padding hover-lift">
          <div className="flex items-center gap-4">
            <Avatar name={user.name} className="w-16 h-16 text-headline-md" />
            <div className="min-w-0">
              <h3 className="font-extrabold text-headline-md text-deep-navy truncate">{user.name}</h3>
              <p className="text-label-md text-on-surface-variant truncate">{user.email}</p>
              <div className="mt-1.5">
                <Badge status={user.role} className="capitalize">
                  <Icon name={user.role === 'admin' ? 'shield_person' : user.role === 'lecturer' ? 'school' : 'face'} className="text-[14px]" />
                  {user.role}
                </Badge>
              </div>
            </div>
          </div>
          <div className="mt-4">
            <InfoRow label="Student / Staff ID" value={user.studentIdOrStaffId} />
            <InfoRow label="Department" value={user.department} />
            <InfoRow label="Member since" value={memberSince} />
          </div>
        </section>

        <section className="bg-surface-white rounded-xl shadow-card border border-outline-variant/30 p-card-padding">
          <div className="flex items-center gap-2 mb-4">
            <Icon name="edit" className="text-on-surface-variant" />
            <h3 className="font-extrabold text-headline-md text-deep-navy">Edit Profile</h3>
          </div>
          <form onSubmit={onSaveProfile} className="flex flex-col gap-4">
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-on-surface-variant">
                <Icon name="person" className="text-[20px]" />
              </span>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full name"
                className="w-full pl-10 pr-4 py-2.5 bg-surface-container-lowest border border-deep-navy/20 rounded-lg focus:border-sky-blue focus:ring-1 focus:ring-sky-blue outline-none text-label-md"
              />
            </div>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-on-surface-variant">
                <Icon name="badge" className="text-[20px]" />
              </span>
              <input
                value={studentIdOrStaffId}
                onChange={(e) => setStudentIdOrStaffId(e.target.value)}
                placeholder="Student / Staff ID"
                className="w-full pl-10 pr-4 py-2.5 bg-surface-container-lowest border border-deep-navy/20 rounded-lg focus:border-sky-blue focus:ring-1 focus:ring-sky-blue outline-none text-label-md"
              />
            </div>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-on-surface-variant">
                <Icon name="domain" className="text-[20px]" />
              </span>
              <input
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="Department"
                className="w-full pl-10 pr-4 py-2.5 bg-surface-container-lowest border border-deep-navy/20 rounded-lg focus:border-sky-blue focus:ring-1 focus:ring-sky-blue outline-none text-label-md"
              />
            </div>
            {profileMsg && (
              <p
                className={`text-label-sm border rounded-lg px-3 py-2 ${
                  profileMsg.ok
                    ? 'text-green-800 bg-green-50 border-green-200'
                    : 'text-error-red bg-error-container/40 border-error-container'
                }`}
              >
                {profileMsg.text}
              </p>
            )}
            <div className="flex justify-end">
              <Button type="submit" loading={savingProfile} icon="check_circle">
                Save Changes
              </Button>
            </div>
          </form>
        </section>

        <section className="bg-surface-white rounded-xl shadow-card border border-outline-variant/30 p-card-padding">
          <div className="flex items-center gap-2 mb-4">
            <Icon name="lock" className="text-on-surface-variant" />
            <h3 className="font-extrabold text-headline-md text-deep-navy">Change Password</h3>
          </div>
          <form onSubmit={onSavePassword} className="flex flex-col gap-4">
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Current password"
              className="w-full px-4 py-2.5 bg-surface-container-lowest border border-deep-navy/20 rounded-lg focus:border-sky-blue focus:ring-1 focus:ring-sky-blue outline-none text-label-md"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="password"
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="New password"
                className="w-full px-4 py-2.5 bg-surface-container-lowest border border-deep-navy/20 rounded-lg focus:border-sky-blue focus:ring-1 focus:ring-sky-blue outline-none text-label-md"
              />
              <input
                type="password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm new password"
                className="w-full px-4 py-2.5 bg-surface-container-lowest border border-deep-navy/20 rounded-lg focus:border-sky-blue focus:ring-1 focus:ring-sky-blue outline-none text-label-md"
              />
            </div>
            {passwordMsg && (
              <p
                className={`text-label-sm border rounded-lg px-3 py-2 ${
                  passwordMsg.ok
                    ? 'text-green-800 bg-green-50 border-green-200'
                    : 'text-error-red bg-error-container/40 border-error-container'
                }`}
              >
                {passwordMsg.text}
              </p>
            )}
            <div className="flex justify-end">
              <Button type="submit" loading={savingPassword} icon="lock">
                Update Password
              </Button>
            </div>
          </form>
        </section>
      </div>
    </AppLayout>
  );
}

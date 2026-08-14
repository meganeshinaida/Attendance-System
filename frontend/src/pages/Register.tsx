import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/Button';
import { Icon } from '../components/Icon';
import { cn } from '../lib/utils';
import type { SelfRole } from '../lib/types';
import campusImg from '../assets/campus.jpg';

const roleOptions = [
  { key: 'student', label: 'Student', hint: 'Mark your attendance in class', icon: 'face' },
  { key: 'lecturer', label: 'Lecturer', hint: 'Run sessions & take attendance', icon: 'school' },
] as const;

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [role, setRole] = useState<SelfRole>('student');
  const [studentIdOrStaffId, setStudentIdOrStaffId] = useState('');
  const [department, setDepartment] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match');
      return;
    }
    setLoading(true);
    try {
      await register({
        name,
        email,
        password,
        role,
        studentIdOrStaffId,
        department,
      });
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-surface flex items-center justify-center relative overflow-hidden px-4 py-10">
      <div className="absolute -top-24 -left-24 w-96 h-96 bg-surface-container-high rounded-full blur-3xl opacity-70" />
      <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-primary-fixed blur-3xl opacity-50" />

      <div className="relative w-full max-w-[880px] bg-surface-white rounded-xl shadow-card border border-outline-variant/30 overflow-hidden grid md:grid-cols-2">
        <div className="relative hidden md:block min-h-[560px]">
          <img
            src={campusImg}
            alt="YIBS campus"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-deep-navy/90 via-deep-navy/40 to-transparent" />
          <div className="absolute bottom-0 p-6 text-white">
            <div className="flex items-center gap-2 mb-2">
              <Icon name="domain" className="text-[28px]" />
            </div>
            <h2 className="font-extrabold text-headline-md leading-tight">
              Welcome to YIBS Attendance
            </h2>
            <p className="text-label-md text-white/80 mt-1">
              Create your account to join live lecture sessions and track your attendance.
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-5 p-card-padding md:p-8">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 bg-surface-container-high rounded-lg flex items-center justify-center text-sky-blue">
              <Icon name="domain" className="text-[24px]" />
            </div>
            <div>
              <h1 className="font-headline-md text-headline-md text-deep-navy font-extrabold">
                Create account
              </h1>
              <p className="text-label-sm text-on-surface-variant">
                Join YIBS Attendance
              </p>
            </div>
          </div>

          <form onSubmit={onSubmit} className="flex flex-col gap-4">
            <div>
              <p className="text-label-sm font-semibold text-on-surface-variant mb-2">
                I am a <span className="text-error-red">*</span>
              </p>
              <div className="grid grid-cols-2 gap-3">
                {roleOptions.map((r) => (
                  <button
                    type="button"
                    key={r.key}
                    onClick={() => setRole(r.key)}
                    className={cn(
                      'flex flex-col items-start gap-1 p-3 rounded-lg border text-left transition-colors',
                      role === r.key
                        ? 'border-sky-blue bg-primary-container/20 ring-1 ring-sky-blue'
                        : 'border-outline-variant/40 hover:border-sky-blue/60'
                    )}
                  >
                    <Icon name={r.icon} className="text-[22px] text-deep-navy" />
                    <span className="font-semibold text-label-md">{r.label}</span>
                    <span className="text-label-sm text-on-surface-variant">{r.hint}</span>
                  </button>
                ))}
              </div>
            </div>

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
                <Icon name="mail" className="text-[20px]" />
              </span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address"
                className="w-full pl-10 pr-4 py-2.5 bg-surface-container-lowest border border-deep-navy/20 rounded-lg focus:border-sky-blue focus:ring-1 focus:ring-sky-blue outline-none text-label-md"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-on-surface-variant">
                  <Icon name="lock" className="text-[20px]" />
                </span>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  className="w-full pl-10 pr-4 py-2.5 bg-surface-container-lowest border border-deep-navy/20 rounded-lg focus:border-sky-blue focus:ring-1 focus:ring-sky-blue outline-none text-label-md"
                />
              </div>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-on-surface-variant">
                  <Icon name="lock" className="text-[20px]" />
                </span>
                <input
                  type="password"
                  required
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder="Confirm password"
                  className="w-full pl-10 pr-4 py-2.5 bg-surface-container-lowest border border-deep-navy/20 rounded-lg focus:border-sky-blue focus:ring-1 focus:ring-sky-blue outline-none text-label-md"
                />
              </div>
            </div>

            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-on-surface-variant">
                <Icon name="badge" className="text-[20px]" />
              </span>
              <input
                value={studentIdOrStaffId}
                onChange={(e) => setStudentIdOrStaffId(e.target.value)}
                placeholder={`${role === 'student' ? 'Student' : 'Staff'} ID (optional)`}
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
                placeholder="Department (optional)"
                className="w-full pl-10 pr-4 py-2.5 bg-surface-container-lowest border border-deep-navy/20 rounded-lg focus:border-sky-blue focus:ring-1 focus:ring-sky-blue outline-none text-label-md"
              />
            </div>

            {error && (
              <p className="text-label-sm text-error-red bg-error-container/40 border border-error-container rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <Button type="submit" loading={loading} className="w-full rounded-lg py-3">
              Create Account
              <Icon name="arrow_forward" className="text-[18px]" />
            </Button>
          </form>

          <p className="text-center text-label-sm text-on-surface-variant">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-sky-blue hover:underline">
              Log in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

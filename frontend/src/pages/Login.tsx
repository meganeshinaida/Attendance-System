import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/Button';
import { Icon } from '../components/Icon';
import { cn } from '../lib/utils';
import campusImg from '../assets/students.jpg';

const roles = [
  { key: 'admin', label: 'Admin', icon: 'shield_person' },
  { key: 'lecturer', label: 'Lecturer', icon: 'school' },
  { key: 'student', label: 'Student', icon: 'face' },
] as const;

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [role, setRole] = useState<(typeof roles)[number]['key']>('student');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password, role);
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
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
            alt="YIBS students"
            className="absolute inset-0 w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-deep-navy/90 via-deep-navy/40 to-transparent" />
          <div className="absolute bottom-0 p-6 text-white">
            <h2 className="font-extrabold text-headline-md leading-tight">
              Mark and record attendance, live.
            </h2>
            <p className="text-label-md text-white/80 mt-1">
              Wi-Fi-restricted check-in for on-campus lectures at Yaoundé International Business
              School.
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-5 p-card-padding md:p-8">
          <div className="flex flex-col items-center text-center gap-3">
            <div className="w-16 h-16 bg-surface-container-high rounded-lg flex items-center justify-center text-sky-blue">
              <Icon name="domain" filled className="text-[36px]" />
            </div>
            <div>
              <h1 className="font-headline-md text-headline-md text-deep-navy font-extrabold">
                YIBS Attendance
              </h1>
              <p className="text-label-sm text-on-surface-variant mt-1">
                Sign in to mark or record attendance
              </p>
            </div>
            <div className="flex gap-2 mt-1">
              {roles.map((r) => (
                <button
                  type="button"
                  key={r.key}
                  onClick={() => setRole(r.key)}
                  className={cn(
                    'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-label-sm font-semibold transition-colors border',
                    role === r.key
                      ? 'bg-deep-navy text-white border-deep-navy'
                      : 'bg-surface-container-low text-on-surface-variant border-outline-variant/40 hover:border-sky-blue/60'
                  )}
                >
                  <Icon name={r.icon} className="text-[16px]" />
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={onSubmit} className="flex flex-col gap-4">
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-on-surface-variant">
                <Icon name="mail" className="text-[20px]" />
              </span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@yibs.test"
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
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                className="w-full pl-10 pr-4 py-2.5 bg-surface-container-lowest border border-deep-navy/20 rounded-lg focus:border-sky-blue focus:ring-1 focus:ring-sky-blue outline-none text-label-md"
              />
            </div>

            {error && (
              <p className="text-label-sm text-error-red bg-error-container/40 border border-error-container rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <Button type="submit" loading={loading} className="w-full rounded-lg py-3">
              Log In
              <Icon name="arrow_forward" className="text-[18px]" />
            </Button>
          </form>

          <p className="text-center text-label-sm text-on-surface-variant">
            Don&apos;t have an account?{' '}
            <Link to="/register" className="font-semibold text-sky-blue hover:underline">
              Register now
            </Link>
          </p>

          <div className="text-center border-t border-outline-variant/30 pt-4">
            <p className="text-label-sm text-on-surface-variant">
              © {new Date().getFullYear()} Yaoundé International Business School. All rights
              reserved.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

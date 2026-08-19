import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/Button';
import { Icon } from '../components/Icon';
import { cn } from '../lib/utils';

type LoginMode = 'student' | 'staff';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<LoginMode>('student');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const role = mode === 'student' ? 'student' : undefined;
      await login(identifier, password, role);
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

      <div className="relative w-full max-w-[440px]">
        {/* Header Branding */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-20 h-20 bg-deep-navy rounded-full flex items-center justify-center shadow-lg mb-4">
            <Icon name="school" className="text-[40px] text-on-primary" />
          </div>
          <h1 className="font-extrabold text-headline-lg text-deep-navy text-center">
            Yaoundé International Business School
          </h1>
          <p className="text-body-md text-on-surface-variant mt-1 text-center tracking-wide uppercase font-medium">
            Attendance Management System
          </p>
        </div>

        {/* Login Card */}
        <div className="bg-surface-white rounded-xl shadow-xl p-6 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-deep-navy to-academic-gold" />

          {/* Role Toggle */}
          <div className="flex w-full bg-surface-container-high rounded-lg p-1 mb-6 relative">
            <div
              className={cn(
                'absolute top-1 bottom-1 w-[calc(50%-4px)] bg-surface-white rounded shadow-sm transition-transform duration-300 ease-in-out',
                mode === 'staff' && 'translate-x-full'
              )}
            />
            <button
              type="button"
              onClick={() => setMode('student')}
              className={cn(
                'relative z-10 flex-1 py-2.5 text-label-md font-semibold text-center transition-colors rounded',
                mode === 'student' ? 'text-deep-navy' : 'text-on-surface-variant'
              )}
            >
              Student
            </button>
            <button
              type="button"
              onClick={() => setMode('staff')}
              className={cn(
                'relative z-10 flex-1 py-2.5 text-label-md font-semibold text-center transition-colors rounded',
                mode === 'staff' ? 'text-deep-navy' : 'text-on-surface-variant'
              )}
            >
              Lecturer / Staff
            </button>
          </div>

          {/* Login Form */}
          <form onSubmit={onSubmit} className="flex flex-col gap-4">
            {/* ID Input */}
            <div>
              <label className="text-label-md text-on-surface-variant mb-1 block font-medium">
                {mode === 'student' ? 'Matriculation Number' : 'Staff ID'}
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-on-surface-variant">
                  <Icon name="badge" className="text-[20px]" />
                </span>
                <input
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder={mode === 'student' ? 'e.g. FE21A001' : 'e.g. admin@yibs.test'}
                  className="w-full pl-10 pr-4 py-2.5 bg-surface-container-lowest border-b-2 border-outline-variant focus:border-deep-navy outline-none text-label-md transition-colors"
                />
              </div>
            </div>

            {/* Password Input */}
            <div>
              <label className="text-label-md text-on-surface-variant mb-1 block font-medium">
                Password
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-on-surface-variant">
                  <Icon name="lock" className="text-[20px]" />
                </span>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full pl-10 pr-10 py-2.5 bg-surface-container-lowest border-b-2 border-outline-variant focus:border-deep-navy outline-none text-label-md transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-on-surface-variant hover:text-on-surface transition-colors"
                >
                  <Icon name={showPassword ? 'visibility' : 'visibility'} className="text-[20px]" />
                </button>
              </div>
            </div>

            {/* Network Status */}
            <div className="flex items-center gap-2 px-3 py-2 bg-surface-container-low rounded-lg">
              <div className="relative flex items-center justify-center w-5 h-5">
                <span className="absolute w-full h-full bg-academic-gold rounded-full animate-ping opacity-50" />
                <span className="relative w-2 h-2 bg-secondary rounded-full" />
              </div>
              <span className="text-caption text-on-surface-variant">
                Connected to YIBS Local Secure Network
              </span>
            </div>

            {error && (
              <p className="text-label-sm text-error-red bg-error-container/40 border border-error-container rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            {/* Submit Button */}
            <Button type="submit" loading={loading} className="w-full rounded-lg py-3">
              Secure Login
              <Icon name="arrow_forward" className="text-[18px]" />
            </Button>
          </form>

          {/* Register link */}
          <div className="text-center mt-4">
            <p className="text-label-sm text-on-surface-variant">
              Don&apos;t have an account?{' '}
              <Link to="/register" className="font-semibold text-deep-navy hover:underline">
                Register now
              </Link>
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-8 text-center">
          <div className="flex items-center justify-center gap-1 text-on-surface-variant">
            <Icon name="shield_person" className="text-[16px]" />
            <span className="text-caption">Secure Academic Portal v2.4.1</span>
          </div>
          <p className="text-caption text-on-surface-variant/70 mt-1 max-w-sm mx-auto">
            Unauthorized access is strictly prohibited. This system logs IP addresses and connection
            attempts.
          </p>
        </div>
      </div>
    </div>
  );
}

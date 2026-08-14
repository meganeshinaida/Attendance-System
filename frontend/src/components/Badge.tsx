import type { ReactNode } from 'react';
import { cn } from '../lib/utils';

type Status = 'present' | 'late' | 'absent' | 'pending' | 'admin' | 'lecturer' | 'student' | 'success' | 'failed' | 'active' | 'inactive' | string;

const styles: Record<string, string> = {
  present: 'bg-sky-blue/10 text-primary border-sky-blue/20',
  late: 'bg-academic-gold/20 text-on-tertiary-container border-academic-gold/30',
  absent: 'bg-error-red/10 text-error-red border-error-red/20',
  pending: 'bg-surface-container-high text-on-surface-variant border-outline-variant',
  admin: 'bg-academic-gold/20 text-tertiary border-academic-gold/30',
  lecturer: 'bg-primary-container/20 text-primary-container border-primary-container/30',
  student: 'bg-surface-variant text-on-surface-variant border-outline-variant/40',
  success: 'bg-green-100 text-green-800 border-green-200',
  failed: 'bg-error-container text-error border-error-container',
  active: 'bg-green-50 text-green-700 border-green-200',
  inactive: 'bg-surface-container-high text-on-surface-variant border-outline-variant',
};

interface BadgeProps {
  status?: Status;
  children: ReactNode;
  className?: string;
  dot?: boolean;
}

export function Badge({ status = 'pending', children, className, dot }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-label-sm font-semibold border',
        styles[status] || styles.pending,
        className
      )}
    >
      {dot && <span className="w-1.5 h-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}

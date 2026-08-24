import type { ReactNode } from 'react';
import { cn } from '../lib/utils';
import { Icon } from './Icon';

interface StatCardProps {
  label: string;
  value: ReactNode;
  icon: string;
  tint?: string;
  iconColor?: string;
  footer?: ReactNode;
  className?: string;
}

export function StatCard({ label, value, icon, tint = 'bg-sky-blue/5', iconColor = 'text-sky-blue', footer, className }: StatCardProps) {
  return (
    <div className={cn('relative overflow-hidden bg-surface-white rounded-xl shadow-card p-card-padding group', className)}>
      <div
        className={cn(
          'absolute right-0 top-0 w-24 h-24 rounded-bl-full transition-transform duration-300 group-hover:scale-110',
          tint
        )}
      />
      <Icon name={icon} filled className={cn('mb-4 text-[32px]', iconColor)} />
      <p className="font-label-sm text-label-sm text-on-surface-variant">{label}</p>
      <p className="font-headline-xl text-headline-xl text-on-background mt-1">{value}</p>
      {footer && <div className="mt-2">{footer}</div>}
    </div>
  );
}

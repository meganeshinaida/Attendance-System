import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '../lib/utils';
import { Icon } from './Icon';

type Variant = 'primary' | 'gold' | 'outline' | 'danger' | 'ghost' | 'dark';
type Size = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  icon?: string;
  loading?: boolean;
  children?: ReactNode;
}

const variantClasses: Record<Variant, string> = {
  primary:
    'bg-sky-blue text-surface-white hover:bg-primary transition-colors duration-200 shadow-sm active:scale-95',
  gold: 'bg-academic-gold text-on-secondary-fixed hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 shadow-md active:scale-95',
  outline:
    'border border-outline/40 text-on-surface hover:bg-surface-container-low transition-colors duration-200 active:scale-95',
  danger:
    'bg-error-red text-on-error hover:bg-error transition-colors duration-200 shadow-sm active:scale-95',
  ghost: 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface transition-colors',
  dark: 'bg-deep-navy text-surface-white hover:opacity-90 transition-opacity duration-200 active:scale-95',
};

const sizeClasses: Record<Size, string> = {
  sm: 'px-3 py-1.5 text-label-sm gap-1.5 rounded-lg',
  md: 'px-4 py-2.5 text-label-md gap-2 rounded-lg',
  lg: 'px-6 py-3 text-label-md gap-2 rounded-lg',
};

export function Button({
  variant = 'primary',
  size = 'md',
  icon,
  loading,
  children,
  className,
  disabled,
  ...rest
}: ButtonProps) {
  return (
    <button
      className={cn(
        'inline-flex items-center justify-center font-label-md font-semibold disabled:opacity-50 disabled:pointer-events-none whitespace-nowrap',
        variantClasses[variant],
        sizeClasses[size],
        className
      )}
      disabled={disabled || loading}
      {...rest}
    >
      {loading ? (
        <span className="inline-block w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
      ) : (
        icon && <Icon name={icon} className="text-[18px]" />
      )}
      {children}
    </button>
  );
}

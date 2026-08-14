import { cn, initials } from '../lib/utils';

interface AvatarProps {
  name?: string;
  className?: string;
}

export function Avatar({ name, className }: AvatarProps) {
  return (
    <div
      className={cn(
        'w-9 h-9 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center font-label-md font-semibold shrink-0',
        className
      )}
    >
      {initials(name)}
    </div>
  );
}

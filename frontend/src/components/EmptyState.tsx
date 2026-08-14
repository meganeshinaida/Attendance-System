import { Icon } from './Icon';

interface EmptyStateProps {
  icon?: string;
  title: string;
  message?: string;
}

export function EmptyState({ icon = 'inbox', title, message }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-14 text-center">
      <div className="w-14 h-14 rounded-full bg-surface-container-low flex items-center justify-center text-on-surface-variant mb-4">
        <Icon name={icon} className="text-[28px]" />
      </div>
      <p className="font-label-md text-label-md text-on-surface font-semibold">{title}</p>
      {message && <p className="text-label-sm text-on-surface-variant mt-1 max-w-sm">{message}</p>}
    </div>
  );
}

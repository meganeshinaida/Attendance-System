import { cn } from '../lib/utils';

export function Spinner({ className }: { className?: string }) {
  return (
    <div className={cn('flex items-center justify-center py-16', className)}>
      <span className="inline-block w-8 h-8 border-[3px] border-sky-blue/20 border-t-sky-blue rounded-full animate-spin" />
    </div>
  );
}

export function PageLoader() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <span className="inline-block w-10 h-10 border-4 border-sky-blue/20 border-t-sky-blue rounded-full animate-spin" />
    </div>
  );
}

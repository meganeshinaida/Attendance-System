import { useNavigate } from 'react-router-dom';
import { Button } from '../components/Button';
import { Icon } from '../components/Icon';

export default function NotFound() {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-surface flex items-center justify-center px-4">
      <div className="bg-surface-white rounded-xl p-card-padding md:p-10 shadow-card border border-outline-variant/30 text-center max-w-md w-full">
        <Icon name="explore_off" className="text-[48px] text-on-surface-variant mx-auto mb-4" />
        <h1 className="font-headline-lg text-headline-lg text-deep-navy font-extrabold">Page not found</h1>
        <p className="text-body-md text-on-surface-variant mt-2 mb-6">
          The page you're looking for doesn't exist or you don't have access to it.
        </p>
        <Button onClick={() => navigate('/')}>Back to dashboard</Button>
      </div>
    </div>
  );
}

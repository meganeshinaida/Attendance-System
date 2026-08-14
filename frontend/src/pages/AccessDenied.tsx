import { useNavigate } from 'react-router-dom';
import { Button } from '../components/Button';
import { Icon } from '../components/Icon';

export default function AccessDenied() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-surface flex items-center justify-center relative overflow-hidden px-4">
      <div className="absolute -top-24 -right-24 w-96 h-96 bg-error-container rounded-full blur-3xl opacity-50" />
      <div className="relative bg-surface-white rounded-xl p-card-padding md:p-10 shadow-card border border-outline-variant/30 flex flex-col items-center text-center gap-5 max-w-[440px] w-full">
        <div className="w-20 h-20 rounded-full bg-error-container flex items-center justify-center text-error-red">
          <Icon name="wifi_off" className="text-[44px]" />
        </div>
        <div>
          <h1 className="font-headline-md text-headline-md text-deep-navy font-extrabold">
            Access Restricted
          </h1>
          <p className="text-body-md text-on-surface-variant mt-2">
            You're not connected to the campus Wi-Fi network. Attendance can only be marked from
            the YIBS campus network.
          </p>
        </div>
        <Button variant="primary" onClick={() => navigate('/student')} className="rounded-lg px-8">
          <Icon name="refresh" className="text-[18px]" />
          Try Again
        </Button>
        <p className="text-label-sm text-on-surface-variant">
          Connect to <span className="font-semibold">YIBS-Campus</span> Wi-Fi and try again.
        </p>
      </div>
    </div>
  );
}

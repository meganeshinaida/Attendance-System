import type { ReactNode } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { cn } from '../lib/utils';
import { Icon } from '../components/Icon';
import { Avatar } from '../components/Avatar';
import { useAuth } from '../context/AuthContext';

export interface NavItem {
  to: string;
  label: string;
  icon: string;
}

interface AppLayoutProps {
  navItems: NavItem[];
  title: string;
  subtitle?: string;
  children: ReactNode;
  headerActions?: ReactNode;
  sidebarCta?: { label: string; icon: string; onClick: () => void };
}

export function AppLayout({ navItems, title, subtitle, children, headerActions, sidebarCta }: AppLayoutProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background flex">
      <aside className="h-screen w-64 hidden md:flex flex-col bg-surface-container-low border-r border-outline-variant py-6 shrink-0 sticky top-0">
        <div className="px-6 mb-8">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary-container text-on-primary-container flex items-center justify-center font-extrabold text-xl">
              Y
            </div>
            <div>
              <h1 className="font-headline-md text-headline-md font-extrabold text-deep-navy leading-tight">
                YIBS Portal
              </h1>
              <p className="font-label-sm text-label-sm text-on-surface-variant">Attendance System</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 flex flex-col gap-1.5 overflow-y-auto">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/dashboard'}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-3 px-4 py-3 rounded-lg mx-2 font-label-md text-label-md transition-colors',
                  isActive
                    ? 'bg-primary-container text-on-primary-container font-semibold shadow-sm'
                    : 'text-on-surface-variant hover:bg-surface-container-high'
                )
              }
            >
              <Icon name={item.icon} filled />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="px-4 mt-auto space-y-3">
          {sidebarCta && (
            <button
              onClick={sidebarCta.onClick}
              className="w-full bg-sky-blue text-on-primary font-label-md text-label-md py-3 rounded-lg hover:shadow-md transition-all hover:bg-primary active:scale-95 inline-flex items-center justify-center gap-2"
            >
              <Icon name={sidebarCta.icon} className="text-[18px]" />
              {sidebarCta.label}
            </button>
          )}
          <button
            onClick={logout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-on-surface-variant hover:bg-surface-container-high transition-colors"
          >
            <Icon name="logout" />
            <span className="font-label-md text-label-md">Sign Out</span>
          </button>
        </div>
      </aside>

      <main className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-50 bg-surface-white shadow-md">
          <div className="flex justify-between items-center w-full px-container-margin-mobile md:px-container-margin-desktop py-unit h-16">
            <div className="min-w-0">
              <h2 className="font-headline-lg text-headline-lg-mobile md:text-headline-lg text-on-background truncate">
                {title}
              </h2>
              {subtitle && <p className="font-label-sm text-label-sm text-on-surface-variant truncate">{subtitle}</p>}
            </div>
            <div className="flex items-center gap-2 md:gap-3">
              {headerActions}
              <button
                onClick={logout}
                className="hidden md:flex p-2 text-on-surface-variant hover:bg-surface-container-low rounded-full transition-colors"
                title="Sign out"
              >
                <Icon name="logout" />
              </button>
              <button
                onClick={() => navigate('/profile')}
                className="w-8 h-8 rounded-full overflow-hidden flex items-center justify-center"
                title={user?.name}
              >
                <Avatar name={user?.name} className="w-8 h-8 text-label-sm" />
              </button>
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-container-margin-mobile md:p-container-margin-desktop pb-24 md:pb-8">
          {children}
        </div>
      </main>

      <nav className="md:hidden fixed bottom-0 left-0 w-full z-50 rounded-t-xl bg-surface-white border-t border-outline-variant shadow-[0px_-4px_10px_rgba(0,0,0,0.05)] flex justify-around items-center px-4 pb-4 pt-2">
        {navItems.slice(0, 4).map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/dashboard'}
            className={({ isActive }) =>
              cn(
                'flex flex-col items-center gap-1 rounded-xl px-4 py-1 transition-colors',
                isActive
                  ? 'bg-secondary-container text-on-secondary-container'
                  : 'text-on-surface-variant'
              )
            }
          >
            <Icon name={item.icon} className="text-[22px]" />
            <span className="text-[10px] font-semibold">{item.label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}

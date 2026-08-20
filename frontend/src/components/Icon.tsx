import type { ComponentType, SVGProps } from 'react';
import {
  MdCheckCircle,
  MdTrendingUp,
  MdWifiOff,
  MdRefresh,
  MdArrowBack,
  MdDomain,
  MdMail,
  MdLock,
  MdArrowForward,
  MdLogout,
  MdExploreOff,
  MdVisibility,
  MdDownload,
  MdEdit,
  MdMenuBook,
  MdGroup,
  MdWifi,
  MdSearch,
  MdDelete,
  MdPerson,
  MdClose,
  MdDashboard,
  MdBook,
  MdHistoryEdu,
  MdSettings,
  MdAssessment,
  MdHistory,
  MdHome,
  MdBarChart,
  MdSchool,
  MdFace,
  MdAdminPanelSettings,
  MdBadge,
  MdHelpOutline,
  MdPhotoCamera,
} from 'react-icons/md';
import { cn } from '../lib/utils';

type Glyph = ComponentType<SVGProps<SVGSVGElement>>;

const ICONS: Record<string, Glyph> = {
  check_circle: MdCheckCircle,
  trending_up: MdTrendingUp,
  wifi_off: MdWifiOff,
  refresh: MdRefresh,
  arrow_back: MdArrowBack,
  arrow_forward: MdArrowForward,
  domain: MdDomain,
  mail: MdMail,
  lock: MdLock,
  logout: MdLogout,
  explore_off: MdExploreOff,
  visibility: MdVisibility,
  download: MdDownload,
  edit: MdEdit,
  menu_book: MdMenuBook,
  group: MdGroup,
  wifi: MdWifi,
  search: MdSearch,
  delete: MdDelete,
  person: MdPerson,
  close: MdClose,
  dashboard: MdDashboard,
  book: MdBook,
  history_edu: MdHistoryEdu,
  settings: MdSettings,
  assessment: MdAssessment,
  history: MdHistory,
  home: MdHome,
  bar_chart: MdBarChart,
  school: MdSchool,
  face: MdFace,
  shield_person: MdAdminPanelSettings,
  badge: MdBadge,
  photo_camera: MdPhotoCamera,
};

interface IconProps {
  name: string;
  className?: string;
  filled?: boolean;
}

export function Icon({ name, className, filled }: IconProps) {
  const Glyph = ICONS[name] || MdHelpOutline;
  return <Glyph aria-hidden fill={filled ? 'currentColor' : 'none'} className={cn('inline-block select-none', className)} />;
}

import { useEffect, useState } from 'react';
import { AppLayout } from '../../layouts/AppLayout';
import { adminNav } from '../../layouts/nav';
import { Badge } from '../../components/Badge';
import { Icon } from '../../components/Icon';
import { Spinner } from '../../components/Spinner';
import { EmptyState } from '../../components/EmptyState';
import { api } from '../../lib/api';
import { formatDateTime, timeAgo } from '../../lib/utils';
import type { AuditLogEntry } from '../../lib/types';

const actionStyles: Record<string, string> = {
  LOGIN: 'success',
  LOGIN_FAILED: 'failed',
  SESSION_START: 'success',
  SESSION_END: 'failed',
  ATTENDANCE_PRESENT: 'success',
  ATTENDANCE_LATE: 'late',
  ATTENDANCE_EDIT: 'active',
  ATTENDANCE_REJECTED_OFF_CAMPUS: 'failed',
  USER_CREATE: 'active',
  USER_UPDATE: 'active',
  USER_DELETE: 'failed',
  COURSE_CREATE: 'active',
  COURSE_UPDATE: 'active',
  COURSE_DELETE: 'failed',
  SETTINGS_UPDATE: 'active',
  REPORT_EXPORT: 'active',
};

const actions = Object.keys(actionStyles);

export default function AuditLogs() {
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [action, setAction] = useState('');
  const [search, setSearch] = useState('');
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);

  const load = async (p = 1) => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ limit: '100', page: String(p) });
      if (action) qs.set('action', action);
      if (search) qs.set('search', search);
      const res = await api.get<{ data: AuditLogEntry[]; total: number }>(`/api/audit-logs?${qs}`);
      setLogs(res.data);
      setTotal(res.total);
      setPage(p);
    } catch {
      /* handled */
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const t = setTimeout(() => load(1), search === '' ? 0 : 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [action, search]);

  const pages = Math.max(1, Math.ceil(total / 100));

  return (
    <AppLayout
      navItems={adminNav}
      title="Audit Logs"
      subtitle="Every significant action, recorded"
    >
      <div className="flex flex-col sm:flex-row gap-3 mb-gutter">
        <div className="relative flex-1 max-w-md">
          <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-on-surface-variant">
            <Icon name="search" />
          </span>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search user, target or IP..."
            className="w-full pl-10 pr-4 py-2.5 border border-outline-variant/40 rounded-lg bg-surface-white focus:border-sky-blue focus:ring-1 focus:ring-sky-blue outline-none text-label-md"
          />
        </div>
        <select
          value={action}
          onChange={(e) => setAction(e.target.value)}
          className="px-4 py-2.5 border border-outline-variant/40 rounded-lg bg-surface-white outline-none text-label-md"
        >
          <option value="">All actions</option>
          {actions.map((a) => (
            <option key={a} value={a}>
              {a.replace(/_/g, ' ')}
            </option>
          ))}
        </select>
      </div>

      <div className="bg-surface-white rounded-xl shadow-card overflow-hidden">
        {loading ? (
          <Spinner />
        ) : logs.length === 0 ? (
          <EmptyState icon="verified_user" title="No audit entries" message="Actions will appear here as they happen." />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px]">
                <thead>
                  <tr className="bg-surface-container-low text-on-surface-variant font-label-sm text-label-sm uppercase tracking-wider">
                    <th className="text-left px-4 py-3">Action</th>
                    <th className="text-left px-4 py-3">User</th>
                    <th className="text-left px-4 py-3">Target</th>
                    <th className="text-left px-4 py-3">IP Address</th>
                    <th className="text-left px-4 py-3">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/20">
                  {logs.map((log) => (
                    <tr key={log.id} className="hover:bg-surface-container-lowest">
                      <td className="px-4 py-3">
                        <Badge status={actionStyles[log.action] || 'pending'} dot>
                          {log.action.replace(/_/g, ' ')}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-label-md text-on-surface font-semibold">{log.userName || 'System'}</p>
                        <p className="text-label-sm text-on-surface-variant capitalize">{log.userRole || ''}</p>
                      </td>
                      <td className="px-4 py-3 text-label-md text-on-surface-variant max-w-[280px] truncate">
                        {log.target || '—'}
                      </td>
                      <td className="px-4 py-3 text-label-md text-on-surface-variant font-mono">
                        {log.ipAddress || '—'}
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-label-md text-on-surface">{formatDateTime(log.createdAt)}</p>
                        <p className="text-label-sm text-on-surface-variant">{timeAgo(log.createdAt)}</p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {pages > 1 && (
              <div className="flex items-center justify-between px-4 py-3 border-t border-outline-variant/20">
                <p className="text-label-sm text-on-surface-variant">
                  {total} entries · page {page} of {pages}
                </p>
                <div className="flex gap-2">
                  <button
                    disabled={page <= 1}
                    onClick={() => load(page - 1)}
                    className="px-3 py-1.5 rounded-lg border border-outline-variant/40 text-label-sm font-semibold disabled:opacity-40"
                  >
                    Prev
                  </button>
                  <button
                    disabled={page >= pages}
                    onClick={() => load(page + 1)}
                    className="px-3 py-1.5 rounded-lg border border-outline-variant/40 text-label-sm font-semibold disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </AppLayout>
  );
}

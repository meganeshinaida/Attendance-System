import { useEffect, useState } from 'react';
import { AppLayout } from '../../layouts/AppLayout';
import { adminNav } from '../../layouts/nav';
import { Button } from '../../components/Button';
import { Icon } from '../../components/Icon';
import { Spinner } from '../../components/Spinner';
import { api } from '../../lib/api';

export default function Settings() {
  const [allowedIpRange, setAllowedIpRange] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  const [clientIp, setClientIp] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const [res, ipRes] = await Promise.all([
          api.get<{ settings: { allowedIpRange: string } }>('/api/settings'),
          fetch('https://api.ipify.org').then((r) => r.text()).catch(() => ''),
        ]);
        setAllowedIpRange(res.settings.allowedIpRange);
        setClientIp(ipRes);
      } catch {
        /* handled */
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    setError('');
    try {
      const res = await api.put<{ settings: { allowedIpRange: string } }>('/api/settings', {
        allowedIpRange,
      });
      setAllowedIpRange(res.settings.allowedIpRange);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const examples = [
    '196.200.0.0/16',
    '192.168.1.0/24',
    '196.200.1.50',
    '0.0.0.0/0 (allow everyone — dev only)',
  ];

  return (
    <AppLayout navItems={adminNav} title="System Settings" subtitle="Network rules and configuration">
      {loading ? (
        <Spinner />
      ) : (
        <div className="max-w-2xl">
          <div className="bg-surface-white rounded-xl shadow-card p-card-padding">
            <div className="flex items-start gap-3 mb-4">
              <div className="w-11 h-11 rounded-xl bg-sky-blue/10 flex items-center justify-center text-sky-blue shrink-0">
                <Icon name="wifi" filled />
              </div>
              <div>
                <h3 className="font-headline-md text-headline-md text-deep-navy">Campus Wi-Fi Allowed IP Range</h3>
                <p className="text-label-md text-on-surface-variant mt-1">
                  Students can only mark attendance when their request comes from an IP inside this
                  range. Enforced on the server — never bypassed by the client. New sessions snapshot
                  this value when they start.
                </p>
              </div>
            </div>

            <form onSubmit={save} className="flex flex-col gap-4">
              <div>
                <label className="block text-label-sm font-semibold text-on-surface mb-1">
                  Allowed IP range(s) — comma-separated CIDR or single IPs
                </label>
                <input
                  required
                  value={allowedIpRange}
                  onChange={(e) => setAllowedIpRange(e.target.value)}
                  placeholder="e.g. 192.168.1.0/24, 196.200.1.50"
                  className="w-full px-4 py-2.5 border border-outline/30 rounded-lg bg-surface-container-lowest focus:border-sky-blue focus:ring-1 focus:ring-sky-blue outline-none text-label-md font-mono"
                />
                {clientIp && (
                  <p className="text-label-sm text-on-surface-variant mt-2">
                    Your current public IP is{' '}
                    <span className="font-mono font-semibold text-sky-blue">{clientIp}</span> — add it
                    (e.g. <span className="font-mono">{clientIp}/32</span>) to test check-in as an allowed device.
                  </p>
                )}
              </div>

              <div>
                <p className="text-label-sm font-semibold text-on-surface mb-2">Examples</p>
                <div className="flex flex-wrap gap-2">
                  {examples.map((ex) => (
                    <button
                      key={ex}
                      type="button"
                      onClick={() => setAllowedIpRange(ex.split(' ')[0])}
                      className="px-3 py-1.5 rounded-lg bg-surface-container-low text-label-sm font-mono text-on-surface-variant hover:bg-surface-container-high transition-colors"
                    >
                      {ex}
                    </button>
                  ))}
                </div>
              </div>

              {error && (
                <p className="text-label-sm text-error-red bg-error-container/40 border border-error-container rounded-lg px-3 py-2">
                  {error}
                </p>
              )}
              {saved && (
                <p className="text-label-sm text-green-700 bg-green-50 border border-green-200 rounded-lg px-3 py-2">
                  Settings saved. New sessions will use the updated range.
                </p>
              )}

              <div className="flex justify-end">
                <Button type="submit" loading={saving}>
                  Save Settings
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppLayout>
  );
}

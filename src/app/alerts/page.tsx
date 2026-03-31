'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { severityColor, timeAgo } from '@/lib/utils';

interface Alert {
  id: string;
  alert_type: string;
  severity: string;
  title: string;
  message: string;
  suggested_action: string | null;
  resolved: boolean;
  created_at: string;
  guests: { name: string; phone_number: string } | null;
}

export default function AlertsPage() {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [filter, setFilter] = useState<'all' | 'open' | 'resolved'>('open');

  useEffect(() => {
    fetchAlerts();

    const channel = supabase
      .channel('alerts-page')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'alerts' },
        () => fetchAlerts(),
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [filter]);

  async function fetchAlerts() {
    let query = supabase
      .from('alerts')
      .select('*, guests(name, phone_number)')
      .order('created_at', { ascending: false })
      .limit(50);

    if (filter === 'open') query = query.eq('resolved', false);
    if (filter === 'resolved') query = query.eq('resolved', true);

    const { data } = await query;
    if (data) setAlerts(data);
  }

  async function resolveAlert(alertId: string) {
    await supabase
      .from('alerts')
      .update({ resolved: true, resolved_at: new Date().toISOString() })
      .eq('id', alertId);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">🔔 Alerts</h1>
          <p className="text-gray-500 mt-1">
            AI-detected guest satisfaction issues
          </p>
        </div>

        {/* Filter Tabs */}
        <div className="flex gap-2">
          {(['open', 'all', 'resolved'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                filter === f
                  ? 'bg-amber-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Alert List */}
      <div className="space-y-4">
        {alerts.length === 0 && (
          <div className="text-center py-12 text-gray-400">
            <p className="text-4xl mb-3">✅</p>
            <p>No {filter === 'open' ? 'open' : ''} alerts</p>
          </div>
        )}

        {alerts.map((alert) => (
          <div
            key={alert.id}
            className={`rounded-xl border p-6 ${
              alert.resolved ? 'bg-gray-50 opacity-60' : 'bg-white'
            } shadow-sm`}
          >
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-semibold ${severityColor(alert.severity)}`}
                  >
                    {alert.severity.toUpperCase()}
                  </span>
                  <span className="text-sm text-gray-400">
                    {timeAgo(alert.created_at)}
                  </span>
                  {alert.resolved && (
                    <span className="text-green-600 text-xs font-medium">
                      ✓ Resolved
                    </span>
                  )}
                </div>

                <h3 className="text-lg font-semibold text-gray-900">
                  {alert.title}
                </h3>

                <p className="text-sm text-gray-600 mt-2 whitespace-pre-wrap">
                  {alert.message}
                </p>

                {alert.suggested_action && (
                  <div className="mt-3 p-3 bg-amber-50 rounded-lg border border-amber-200">
                    <p className="text-sm font-medium text-amber-800">
                      💡 Suggested Action:
                    </p>
                    <p className="text-sm text-amber-700 mt-1">
                      {alert.suggested_action}
                    </p>
                  </div>
                )}

                {alert.guests && (
                  <p className="text-xs text-gray-400 mt-3">
                    Guest: {alert.guests.name || alert.guests.phone_number}
                  </p>
                )}
              </div>

              {!alert.resolved && (
                <button
                  onClick={() => resolveAlert(alert.id)}
                  className="ml-6 px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-medium hover:bg-green-700 transition-colors"
                >
                  ✓ Mark Resolved
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
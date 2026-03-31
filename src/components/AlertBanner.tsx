'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { severityColor, timeAgo } from '@/lib/utils';

interface Alert {
  id: string;
  title: string;
  message: string;
  severity: string;
  suggested_action: string;
  resolved: boolean;
  created_at: string;
  guests?: { name: string; phone_number: string; room_number: string };
}

export default function AlertBanner() {
  const [alerts, setAlerts] = useState<Alert[]>([]);

  useEffect(() => {
    // Fetch unresolved alerts
    fetchAlerts();

    // Subscribe to new alerts in real-time
    const channel = supabase
      .channel('realtime-alerts')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'alerts' },
        (payload) => {
          setAlerts((prev) => [payload.new as Alert, ...prev]);

          // Play notification sound (optional)
          if (typeof window !== 'undefined') {
            new Audio('/notification.mp3').play().catch(() => {});
          }
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  async function fetchAlerts() {
    const { data } = await supabase
      .from('alerts')
      .select('*, guests(name, phone_number, room_number)')
      .eq('resolved', false)
      .order('created_at', { ascending: false })
      .limit(10);

    if (data) setAlerts(data);
  }

  async function resolveAlert(alertId: string) {
    await supabase
      .from('alerts')
      .update({ resolved: true, resolved_at: new Date().toISOString() })
      .eq('id', alertId);

    setAlerts((prev) => prev.filter((a) => a.id !== alertId));
  }

  if (alerts.length === 0) return null;

  return (
    <div className="space-y-3">
      {alerts.map((alert) => (
        <div
          key={alert.id}
          className={`rounded-lg border p-4 ${severityColor(alert.severity)} animate-pulse-once`}
        >
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <span className="font-semibold">{alert.title}</span>
                <span className="text-xs opacity-70">
                  {timeAgo(alert.created_at)}
                </span>
              </div>
              <p className="text-sm opacity-90">{alert.message}</p>
              {alert.suggested_action && (
                <p className="text-sm mt-2 font-medium">
                  💡 Suggested: {alert.suggested_action}
                </p>
              )}
            </div>
            <button
              onClick={() => resolveAlert(alert.id)}
              className="ml-4 px-3 py-1 text-xs font-medium bg-white/80 rounded-md hover:bg-white transition-colors"
            >
              ✓ Resolve
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
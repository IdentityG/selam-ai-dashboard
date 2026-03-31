'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { timeAgo } from '@/lib/utils';

export default function MaintenancePage() {
  const [tickets, setTickets] = useState<any[]>([]);
  const [filter, setFilter] = useState('open');

  useEffect(() => {
    fetchTickets();

    const channel = supabase
      .channel('maintenance-updates')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'maintenance_tickets' },
        () => fetchTickets(),
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [filter]);

  async function fetchTickets() {
    const { data } = await supabase
      .from('maintenance_tickets')
      .select(
        '*, maintenance_assets(name, category, health_score), guests(name, room_number, phone_number)',
      )
      .eq('status', filter)
      .order('created_at', { ascending: false })
      .limit(30);

    setTickets(data || []);
  }

  async function updateTicketStatus(
    id: string,
    status: string,
  ) {
    await supabase
      .from('maintenance_tickets')
      .update({
        status,
        ...(status === 'resolved' && {
          resolved_at: new Date().toISOString(),
        }),
      })
      .eq('id', id);
  }

  const priorityStyle: Record<string, string> = {
    critical: 'bg-red-100 text-red-800 border-l-4 border-red-500',
    high: 'bg-orange-50 text-orange-800 border-l-4 border-orange-500',
    medium: 'bg-yellow-50 text-yellow-800 border-l-4 border-yellow-400',
    low: 'bg-gray-50 text-gray-700 border-l-4 border-gray-300',
  };

  const sourceIcon: Record<string, string> = {
    guest_complaint: '💬',
    ai_prediction: '🤖',
    pattern_detection: '🔍',
    manual: '✋',
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">
          🔧 Maintenance Intelligence
        </h1>
        <p className="text-gray-500 mt-1">
          AI-generated maintenance tickets from guest conversations and predictions
        </p>
      </div>

      {/* Closed Loop Explainer */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border border-blue-200 p-4">
        <p className="text-sm text-blue-800">
          <span className="font-semibold">🔄 Closed Loop Active:</span>{' '}
          When a guest reports an issue via WhatsApp, Selam AI automatically
          creates a maintenance ticket, identifies the affected asset, and
          degrades its health score. No manual reporting needed.
        </p>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2">
        {['open', 'assigned', 'in_progress', 'resolved'].map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              filter === s
                ? 'bg-amber-600 text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            {s.replace('_', ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
          </button>
        ))}
      </div>

      {/* Tickets */}
      <div className="space-y-4">
        {tickets.length === 0 && (
          <div className="text-center py-12 text-gray-400">
            <p className="text-4xl mb-3">✅</p>
            <p>No {filter} tickets</p>
          </div>
        )}

        {tickets.map((ticket) => (
          <div
            key={ticket.id}
            className={`rounded-xl p-5 shadow-sm ${priorityStyle[ticket.priority]}`}
          >
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-lg">
                    {sourceIcon[ticket.source] || '📋'}
                  </span>
                  <span className="font-bold text-xs uppercase tracking-wide">
                    {ticket.priority}
                  </span>
                  <span className="text-xs px-2 py-0.5 bg-white/60 rounded-full">
                    {ticket.source.replace('_', ' ')}
                  </span>
                  <span className="text-xs text-gray-500">
                    {timeAgo(ticket.created_at)}
                  </span>
                </div>

                <h3 className="font-semibold text-gray-900 mb-1">
                  {ticket.title}
                </h3>

                <p className="text-sm text-gray-700 mb-2">
                  {ticket.description}
                </p>

                <div className="flex flex-wrap gap-3 text-xs text-gray-600">
                  {ticket.room_number && (
                    <span>🚪 Room {ticket.room_number}</span>
                  )}
                  {ticket.guests && (
                    <span>
                      👤 {ticket.guests.name || ticket.guests.phone_number}
                    </span>
                  )}
                  {ticket.maintenance_assets && (
                    <span>
                      ⚙️ {ticket.maintenance_assets.name} (Health:{' '}
                      {ticket.maintenance_assets.health_score}%)
                    </span>
                  )}
                </div>
              </div>

              {filter !== 'resolved' && (
                <div className="flex gap-2 ml-4">
                  {filter === 'open' && (
                    <button
                      onClick={() =>
                        updateTicketStatus(ticket.id, 'in_progress')
                      }
                      className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-xs font-medium hover:bg-blue-700"
                    >
                      Start Work
                    </button>
                  )}
                  <button
                    onClick={() =>
                      updateTicketStatus(ticket.id, 'resolved')
                    }
                    className="px-3 py-1.5 bg-green-600 text-white rounded-lg text-xs font-medium hover:bg-green-700"
                  >
                    ✓ Resolve
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
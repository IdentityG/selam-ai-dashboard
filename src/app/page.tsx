'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import MetricCard from '@/components/MetricCard';
import AlertBanner from '@/components/AlertBanner';
import SentimentChart from '@/components/SentimentChart';

interface DashboardStats {
  total_guests: number;
  active_conversations: number;
  avg_satisfaction: number;
  unresolved_alerts: number;
  messages_today: number;
  positive_sentiment_pct: number;
}

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentGuests, setRecentGuests] = useState<any[]>([]);

  useEffect(() => {
    fetchStats();
    fetchRecentGuests();

    // Refresh stats when new messages come in
    const channel = supabase
      .channel('dashboard-refresh')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'messages' },
        () => {
          fetchStats();
          fetchRecentGuests();
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  async function fetchStats() {
    const { data } = await supabase.rpc('get_dashboard_stats');
    if (data) setStats(data);
  }

  async function fetchRecentGuests() {
    const { data } = await supabase
      .from('guests')
      .select('*')
      .order('updated_at', { ascending: false })
      .limit(5);
    if (data) setRecentGuests(data);
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900">
          ☕ Selam AI Dashboard
        </h1>
        <p className="text-gray-500 mt-1">
          Real-time resort guest intelligence
        </p>
      </div>

      {/* Alerts */}
      <AlertBanner />

      {/* Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <MetricCard
          icon="👥"
          title="Total Guests"
          value={stats?.total_guests ?? '—'}
          subtitle="All time"
        />
        <MetricCard
          icon="💬"
          title="Active Today"
          value={stats?.active_conversations ?? '—'}
          subtitle="Conversations in last 24h"
          trend="up"
        />
        <MetricCard
          icon="😊"
          title="Avg Satisfaction"
          value={stats?.avg_satisfaction ? `${stats.avg_satisfaction}/5` : '—'}
          subtitle="Guest satisfaction score"
          trend={
            stats?.avg_satisfaction && stats.avg_satisfaction >= 4
              ? 'up'
              : 'neutral'
          }
        />
        <MetricCard
          icon="⚠️"
          title="Open Alerts"
          value={stats?.unresolved_alerts ?? '—'}
          subtitle="Requires attention"
          trend={
            stats?.unresolved_alerts && stats.unresolved_alerts > 0
              ? 'down'
              : 'neutral'
          }
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <SentimentChart />
        </div>

        {/* Recent Guests */}
        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            🕐 Recent Guests
          </h3>
          <div className="space-y-3">
            {recentGuests.map((guest) => (
              <a
                key={guest.id}
                href={`/guests/${guest.id}`}
                className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 transition-colors border border-gray-100"
              >
                <div>
                  <p className="font-medium text-gray-900">
                    {guest.name || guest.phone_number}
                  </p>
                  <p className="text-xs text-gray-500">
                    {guest.guest_type || 'Unknown type'} •{' '}
                    {guest.total_messages} messages
                  </p>
                </div>
                <div className="text-right">
                  <p
                    className={`text-sm font-semibold ${
                      guest.satisfaction_score >= 4
                        ? 'text-green-600'
                        : guest.satisfaction_score >= 3
                          ? 'text-yellow-600'
                          : 'text-red-600'
                    }`}
                  >
                    {guest.satisfaction_score}/5
                  </p>
                  <p className="text-xs text-gray-400">
                    {guest.language?.toUpperCase()}
                  </p>
                </div>
              </a>
            ))}
          </div>
        </div>
      </div>

      {/* Messages Today */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">
              📨 Messages Today
            </h3>
            <p className="text-4xl font-bold text-amber-600 mt-2">
              {stats?.messages_today ?? 0}
            </p>
          </div>
          <div className="text-right">
            <p className="text-sm text-gray-500">Positive Sentiment</p>
            <p className="text-3xl font-bold text-green-600">
              {stats?.positive_sentiment_pct ?? 0}%
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
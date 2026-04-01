'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import MetricCard from '@/components/MetricCard';
import Link from 'next/link';

interface OpsStats {
  maintenance: {
    open_tickets: number;
    in_progress: number;
    resolved_today: number;
    avg_resolution_hours: number;
    guest_triggered: number;
    ai_predicted: number;
    critical_assets: number;
  };
  inventory: {
    total_items: number;
    low_stock: number;
    critical_stock: number;
    out_of_stock: number;
    imported_at_risk: number;
  };
  staffing: {
    total_staff: number;
    scheduled_today: number;
    ai_recommendations: number;
  };
  patterns: {
    active_patterns: number;
    investigating: number;
  };
}

export default function OperationsPage() {
  const [stats, setStats] = useState<OpsStats | null>(null);
  const [assets, setAssets] = useState<any[]>([]);
  const [patterns, setPatterns] = useState<any[]>([]);
  const [fetchError, setFetchError] = useState<string | null>(null);

  useEffect(() => {
    fetchData();

    const channel = supabase
      .channel('ops-updates')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'maintenance_tickets' },
        () => fetchData(),
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'issue_patterns' },
        () => fetchData(),
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  async function fetchData() {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
    setFetchError(null);

    try {
      const [statsRes, assetsRes, patternsRes] = await Promise.all([
        fetch(`${apiUrl}/api/operations/stats`).then((r) => {
          if (!r.ok) throw new Error(`stats: ${r.status}`);
          return r.json();
        }),
        fetch(`${apiUrl}/api/operations/assets`).then((r) => {
          if (!r.ok) throw new Error(`assets: ${r.status}`);
          return r.json();
        }),
        fetch(`${apiUrl}/api/operations/patterns`).then((r) => {
          if (!r.ok) throw new Error(`patterns: ${r.status}`);
          return r.json();
        }),
      ]);

      setStats(statsRes);
      setAssets(Array.isArray(assetsRes) ? assetsRes : []);
      setPatterns(Array.isArray(patternsRes) ? patternsRes : []);
    } catch (err: any) {
      setFetchError(
        `Backend unreachable: ${err.message}. Make sure the backend is running on ${apiUrl}`,
      );
    }
  }

  const healthColor = (score: number) => {
    if (score >= 70) return 'bg-green-500';
    if (score >= 40) return 'bg-yellow-500';
    return 'bg-red-500';
  };

  const statusBadge = (status: string) => {
    const styles: Record<string, string> = {
      operational: 'bg-green-100 text-green-800',
      degraded: 'bg-yellow-100 text-yellow-800',
      failed: 'bg-red-100 text-red-800',
      maintenance: 'bg-blue-100 text-blue-800',
    };
    return styles[status] || 'bg-gray-100 text-gray-800';
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">
          🏢 Operations Intelligence
        </h1>
        <p className="text-gray-500 mt-1">
          AI-powered operational monitoring and predictions
        </p>
      </div>

      {/* Error Banner */}
      {fetchError && (
        <div className="bg-red-50 border border-red-300 rounded-xl p-4 text-red-700 text-sm">
          ⚠️ {fetchError}
        </div>
      )}

      {/* Quick Links */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Link
          href="/operations/maintenance"
          className="bg-white rounded-xl border border-gray-200 p-4 hover:shadow-md transition-shadow text-center"
        >
          <span className="text-2xl">🔧</span>
          <p className="font-medium mt-2">Maintenance</p>
          <p className="text-sm text-gray-500">
            {stats?.maintenance.open_tickets || 0} open tickets
          </p>
        </Link>
        <Link
          href="/operations/staff"
          className="bg-white rounded-xl border border-gray-200 p-4 hover:shadow-md transition-shadow text-center"
        >
          <span className="text-2xl">👷</span>
          <p className="font-medium mt-2">Staff</p>
          <p className="text-sm text-gray-500">
            {stats?.staffing.ai_recommendations || 0} AI recommendations
          </p>
        </Link>
        <Link
          href="/operations/inventory"
          className="bg-white rounded-xl border border-gray-200 p-4 hover:shadow-md transition-shadow text-center"
        >
          <span className="text-2xl">📦</span>
          <p className="font-medium mt-2">Inventory</p>
          <p className="text-sm text-gray-500">
            {(stats?.inventory.critical_stock || 0) +
              (stats?.inventory.out_of_stock || 0)}{' '}
            items at risk
          </p>
        </Link>
        <Link
          href="/operations/forecast"
          className="bg-white rounded-xl border border-gray-200 p-4 hover:shadow-md transition-shadow text-center"
        >
          <span className="text-2xl">📈</span>
          <p className="font-medium mt-2">Forecast</p>
          <p className="text-sm text-gray-500">7-day demand outlook</p>
        </Link>
      </div>

      {/* Metrics */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
          <MetricCard
            icon="🎫"
            title="Open Tickets"
            value={stats.maintenance.open_tickets}
            trend={stats.maintenance.open_tickets > 3 ? 'down' : 'neutral'}
          />
          <MetricCard
            icon="🤖"
            title="AI-Created Tickets"
            value={stats.maintenance.guest_triggered}
            subtitle="From guest chats (7d)"
          />
          <MetricCard
            icon="⚡"
            title="Critical Assets"
            value={stats.maintenance.critical_assets}
            trend={stats.maintenance.critical_assets > 0 ? 'down' : 'up'}
          />
          <MetricCard
            icon="📦"
            title="Low Stock Items"
            value={stats.inventory.low_stock + stats.inventory.critical_stock}
            trend={stats.inventory.critical_stock > 0 ? 'down' : 'neutral'}
          />
          <MetricCard
            icon="🌍"
            title="Imports at Risk"
            value={stats.inventory.imported_at_risk}
            subtitle="Forex/logistics risk"
          />
          <MetricCard
            icon="🔴"
            title="Active Patterns"
            value={stats.patterns.active_patterns}
            subtitle="Recurring issues"
          />
        </div>
      )}

      {/* Issue Patterns */}
      {patterns.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            🔍 Detected Issue Patterns
          </h3>
          <div className="space-y-4">
            {patterns
              .filter((p: any) => p.status === 'active')
              .map((pattern: any) => (
                <div
                  key={pattern.id}
                  className={`p-4 rounded-lg border ${
                    pattern.severity === 'critical'
                      ? 'bg-red-50 border-red-300'
                      : pattern.severity === 'high'
                        ? 'bg-orange-50 border-orange-300'
                        : 'bg-yellow-50 border-yellow-300'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-2">
                    <span
                      className={`px-2 py-0.5 rounded text-xs font-bold ${
                        pattern.severity === 'critical'
                          ? 'bg-red-200 text-red-900'
                          : pattern.severity === 'high'
                            ? 'bg-orange-200 text-orange-900'
                            : 'bg-yellow-200 text-yellow-900'
                      }`}
                    >
                      {pattern.severity.toUpperCase()}
                    </span>
                    <span className="text-sm text-gray-600">
                      {pattern.occurrence_count} guests affected
                    </span>
                  </div>
                  <p className="font-medium text-gray-900">
                    {pattern.description}
                  </p>
                  {pattern.ai_root_cause && (
                    <p className="text-sm text-gray-600 mt-2">
                      🧠 Root Cause: {pattern.ai_root_cause}
                    </p>
                  )}
                  {pattern.ai_recommendation && (
                    <p className="text-sm text-amber-800 mt-1 font-medium">
                      💡 {pattern.ai_recommendation}
                    </p>
                  )}
                  {pattern.affected_rooms &&
                    (pattern.affected_rooms as string[]).length > 0 && (
                      <p className="text-xs text-gray-500 mt-2">
                        Rooms:{' '}
                        {(pattern.affected_rooms as string[]).join(', ')}
                      </p>
                    )}
                </div>
              ))}
          </div>
        </div>
      )}

      {/* Asset Health Grid */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          🏗️ Asset Health Monitor
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {assets.map((asset: any) => (
            <div
              key={asset.id}
              className="border border-gray-200 rounded-lg p-4 hover:shadow-sm transition-shadow"
            >
              <div className="flex items-center justify-between mb-2">
                <span
                  className={`px-2 py-0.5 rounded text-xs font-medium ${statusBadge(asset.status)}`}
                >
                  {asset.status}
                </span>
                <span className="text-xs text-gray-400">
                  {asset.category}
                </span>
              </div>
              <p className="font-medium text-sm text-gray-900 mb-2">
                {asset.name}
              </p>
              <div className="w-full bg-gray-200 rounded-full h-2.5">
                <div
                  className={`h-2.5 rounded-full ${healthColor(asset.health_score)}`}
                  style={{ width: `${asset.health_score}%` }}
                />
              </div>
              <div className="flex justify-between mt-1">
                <span className="text-xs text-gray-500">
                  Health: {asset.health_score}%
                </span>
                <span className="text-xs text-gray-400">
                  {asset.total_guest_complaints} complaints
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
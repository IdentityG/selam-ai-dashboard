'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import Link from 'next/link';

interface StaffRecommendation {
  department: string;
  currentStaff: number;
  recommendedStaff: number;
  reason: string;
  urgency: 'normal' | 'attention' | 'urgent';
}

interface StaffMember {
  id: string;
  name: string;
  department: string;
  role: string;
  status: string;
}

const urgencyColor = (urgency: string) => {
  if (urgency === 'urgent') return 'bg-red-100 text-red-800 border-red-300';
  if (urgency === 'attention') return 'bg-yellow-100 text-yellow-800 border-yellow-300';
  return 'bg-green-50 text-green-800 border-green-200';
};

const urgencyBadge = (urgency: string) => {
  if (urgency === 'urgent') return 'bg-red-200 text-red-900';
  if (urgency === 'attention') return 'bg-yellow-200 text-yellow-900';
  return 'bg-green-200 text-green-900';
};

const deptLabel: Record<string, string> = {
  front_desk: '🛎️ Front Desk',
  housekeeping: '🧹 Housekeeping',
  kitchen: '👨‍🍳 Kitchen',
  restaurant: '🍽️ Restaurant',
  spa: '💆 Spa',
  maintenance: '🔧 Maintenance',
  activities: '🎯 Activities',
};

export default function StaffPage() {
  const [recommendations, setRecommendations] = useState<StaffRecommendation[]>([]);
  const [members, setMembers] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split('T')[0],
  );

  useEffect(() => {
    fetchData();
  }, [selectedDate]);

  async function fetchData() {
    setLoading(true);
    setError(null);
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

    try {
      const [recsRes, membersData] = await Promise.all([
        fetch(`${apiUrl}/api/operations/staff/recommendations/${selectedDate}`).then((r) => {
          if (!r.ok) throw new Error(`Staff recommendations: ${r.status}`);
          return r.json();
        }),
        supabase.from('staff_members').select('*').order('department'),
      ]);

      setRecommendations(Array.isArray(recsRes) ? recsRes : []);
      setMembers((membersData.data || []) as StaffMember[]);
    } catch (err: any) {
      setError(err.message || 'Failed to load staff data. Is the backend running?');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 text-sm text-gray-500 mb-1">
            <Link href="/operations" className="hover:text-amber-600">
              Operations
            </Link>
            <span>›</span>
            <span>Staff Intelligence</span>
          </div>
          <h1 className="text-3xl font-bold text-gray-900">👷 Staff Intelligence</h1>
          <p className="text-gray-500 mt-1">
            AI-powered staffing recommendations based on demand signals
          </p>
        </div>
        <div>
          <label className="block text-xs text-gray-500 mb-1">Forecast Date</label>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm"
          />
        </div>
      </div>

      {/* Error State */}
      {error && (
        <div className="bg-red-50 border border-red-300 rounded-xl p-4 text-red-700 text-sm">
          ⚠️ {error}
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="text-center py-12 text-gray-400">
          <p className="text-4xl mb-3">⏳</p>
          <p>Loading staff intelligence...</p>
        </div>
      )}

      {/* AI Recommendations */}
      {!loading && !error && recommendations.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            🤖 AI Staffing Recommendations for {selectedDate}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {recommendations.map((rec) => (
              <div
                key={rec.department}
                className={`rounded-lg border p-4 ${urgencyColor(rec.urgency)}`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="font-semibold text-sm">
                    {deptLabel[rec.department] || rec.department}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded text-xs font-bold ${urgencyBadge(rec.urgency)}`}
                  >
                    {rec.urgency.toUpperCase()}
                  </span>
                </div>
                <div className="flex items-center gap-4 mt-3">
                  <div className="text-center">
                    <p className="text-2xl font-bold">{rec.currentStaff}</p>
                    <p className="text-xs opacity-70">Current</p>
                  </div>
                  <div className="text-xl opacity-50">→</div>
                  <div className="text-center">
                    <p
                      className={`text-2xl font-bold ${
                        rec.recommendedStaff > rec.currentStaff
                          ? 'text-red-700'
                          : rec.recommendedStaff < rec.currentStaff
                          ? 'text-green-700'
                          : ''
                      }`}
                    >
                      {rec.recommendedStaff}
                    </p>
                    <p className="text-xs opacity-70">Recommended</p>
                  </div>
                </div>
                <p className="text-xs mt-3 opacity-80">{rec.reason}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* No Recommendations */}
      {!loading && !error && recommendations.length === 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <div className="text-center py-8 text-gray-400">
            <p className="text-4xl mb-3">📊</p>
            <p>No staffing recommendations yet for {selectedDate}</p>
            <p className="text-sm mt-1">
              Recommendations are generated from guest demand signals
            </p>
          </div>
        </div>
      )}

      {/* Staff Members List */}
      {!loading && members.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            👥 Staff Roster ({members.length} members)
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-gray-500 text-left">
                  <th className="pb-3 pr-4 font-medium">Name</th>
                  <th className="pb-3 pr-4 font-medium">Department</th>
                  <th className="pb-3 pr-4 font-medium">Role</th>
                  <th className="pb-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {members.map((member) => (
                  <tr key={member.id}>
                    <td className="py-3 pr-4 font-medium text-gray-900">{member.name}</td>
                    <td className="py-3 pr-4 text-gray-600">
                      {deptLabel[member.department] || member.department}
                    </td>
                    <td className="py-3 pr-4 text-gray-600">{member.role}</td>
                    <td className="py-3">
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                          member.status === 'active'
                            ? 'bg-green-100 text-green-800'
                            : 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {member.status || 'active'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

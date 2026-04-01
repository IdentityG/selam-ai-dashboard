// src/app/briefing/page.tsx

'use client';

import { useEffect, useState } from 'react';

interface Briefing {
  date: string;
  summary: string;
  guestHighlights: {
    name: string;
    room: string;
    status: string;
    priority: 'normal' | 'attention' | 'urgent';
    note: string;
  }[];
  actionItems: {
    priority: string;
    department: string;
    action: string;
    guestName?: string;
  }[];
  insights: string[];
}

export default function BriefingPage() {
  const [briefing, setBriefing] = useState<Briefing | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';
    fetch(`${apiUrl}/api/briefing/today`)
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then((data) => {
        setBriefing(data);
        setLoading(false);
      })
      .catch((err) => {
        setError(err.message || 'Failed to load briefing');
        setLoading(false);
      });
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-gray-400 animate-pulse">
          ☕ Generating briefing...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border border-red-300 rounded-xl p-6 text-red-700">
        <p className="font-semibold mb-1">⚠️ Could not load briefing</p>
        <p className="text-sm">{error}</p>
        <p className="text-sm mt-2 text-red-500">Make sure the backend is running on port 3001.</p>
      </div>
    );
  }

  if (!briefing) {
    return <p className="text-gray-400">No briefing available.</p>;
  }

  const priorityStyles = {
    urgent: 'border-l-4 border-red-500 bg-red-50',
    attention: 'border-l-4 border-yellow-500 bg-yellow-50',
    normal: 'border-l-4 border-green-500 bg-green-50',
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">
          📋 Daily Staff Briefing
        </h1>
        <p className="text-gray-500 mt-1">{briefing.date}</p>
      </div>

      {/* AI Summary */}
      <div className="bg-gradient-to-r from-amber-50 to-orange-50 rounded-xl border border-amber-200 p-6">
        <h3 className="font-semibold text-amber-900 mb-2">
          ☕ AI Summary
        </h3>
        <p className="text-amber-800">{briefing.summary}</p>
      </div>

      {/* Insights */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h3 className="font-semibold text-gray-900 mb-3">
          💡 Today's Insights
        </h3>
        <div className="space-y-2">
          {(briefing.insights ?? []).length === 0 && (
            <p className="text-sm text-gray-400">No insights yet.</p>
          )}
          {(briefing.insights ?? []).map((insight, i) => (
            <p key={i} className="text-sm text-gray-700">
              {insight}
            </p>
          ))}
        </div>
      </div>

      {/* Action Items */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h3 className="font-semibold text-gray-900 mb-4">
          ✅ Action Items ({(briefing.actionItems ?? []).length})
        </h3>
        <div className="space-y-3">
          {(briefing.actionItems ?? []).length === 0 && (
            <p className="text-sm text-gray-400">No action items.</p>
          )}
          {(briefing.actionItems ?? []).map((item, i) => (
            <div
              key={i}
              className={`p-4 rounded-lg ${
                item.priority === 'high'
                  ? 'bg-red-50 border border-red-200'
                  : item.priority === 'medium'
                    ? 'bg-yellow-50 border border-yellow-200'
                    : 'bg-gray-50 border border-gray-200'
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                <span
                  className={`text-xs font-bold px-2 py-0.5 rounded ${
                    item.priority === 'high'
                      ? 'bg-red-200 text-red-800'
                      : item.priority === 'medium'
                        ? 'bg-yellow-200 text-yellow-800'
                        : 'bg-gray-200 text-gray-800'
                  }`}
                >
                  {item.priority.toUpperCase()}
                </span>
                <span className="text-xs text-gray-500">
                  {item.department}
                </span>
              </div>
              <p className="text-sm text-gray-800">{item.action}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Guest Highlights */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h3 className="font-semibold text-gray-900 mb-4">
          👥 Guest Status
        </h3>
        <div className="space-y-3">
          {(briefing.guestHighlights ?? []).length === 0 && (
            <p className="text-sm text-gray-400">No active guests.</p>
          )}
          {(briefing.guestHighlights ?? []).map((guest, i) => (
            <div
              key={i}
              className={`p-4 rounded-lg ${priorityStyles[guest.priority]}`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="font-medium text-gray-900">
                  {guest.name}
                </span>
                <span className="text-xs text-gray-500">
                  Room {guest.room}
                </span>
              </div>
              <p className="text-xs text-gray-600 mb-1">{guest.status}</p>
              <p className="text-sm text-gray-800">{guest.note}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
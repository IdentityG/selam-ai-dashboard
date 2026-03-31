'use client';

import { useEffect, useState } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Area,
  AreaChart,
} from 'recharts';
import { supabase } from '@/lib/supabase';

interface SentimentPoint {
  time: string;
  score: number;
}

export default function SentimentChart() {
  const [data, setData] = useState<SentimentPoint[]>([]);

  useEffect(() => {
    fetchSentimentData();

    // Real-time updates
    const channel = supabase
      .channel('sentiment-updates')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: 'role=eq.guest',
        },
        (payload) => {
          if (payload.new.sentiment_score) {
            setData((prev) => [
              ...prev.slice(-29),
              {
                time: new Date(payload.new.created_at).toLocaleTimeString(
                  'en',
                  { hour: '2-digit', minute: '2-digit' },
                ),
                score: payload.new.sentiment_score,
              },
            ]);
          }
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  async function fetchSentimentData() {
    const { data: messages } = await supabase
      .from('messages')
      .select('sentiment_score, created_at')
      .eq('role', 'guest')
      .not('sentiment_score', 'is', null)
      .order('created_at', { ascending: true })
      .limit(30);

    if (messages) {
      setData(
        messages.map((m) => ({
          time: new Date(m.created_at).toLocaleTimeString('en', {
            hour: '2-digit',
            minute: '2-digit',
          }),
          score: m.sentiment_score,
        })),
      );
    }
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">
        📈 Guest Sentiment — Live
      </h3>
      <ResponsiveContainer width="100%" height={250}>
        <AreaChart data={data}>
          <defs>
            <linearGradient id="sentimentGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis dataKey="time" tick={{ fontSize: 12 }} stroke="#9ca3af" />
          <YAxis domain={[1, 5]} tick={{ fontSize: 12 }} stroke="#9ca3af" />
          <Tooltip
            formatter={(value: number) => [`${value}/5`, 'Sentiment']}
          />
          <Area
            type="monotone"
            dataKey="score"
            stroke="#10b981"
            strokeWidth={2}
            fill="url(#sentimentGrad)"
            dot={{ fill: '#10b981', r: 4 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
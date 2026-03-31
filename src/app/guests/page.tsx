'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase';
import { sentimentColor, timeAgo } from '@/lib/utils';

interface Guest {
  id: string;
  name: string | null;
  phone_number: string;
  language: string;
  guest_type: string | null;
  satisfaction_score: number;
  total_messages: number;
  updated_at: string;
}

export default function GuestsPage() {
  const [guests, setGuests] = useState<Guest[]>([]);

  useEffect(() => {
    fetchGuests();

    const channel = supabase
      .channel('guests-list')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'guests' },
        () => fetchGuests(),
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  async function fetchGuests() {
    const { data } = await supabase
      .from('guests')
      .select('*')
      .order('updated_at', { ascending: false });

    if (data) setGuests(data);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">👥 Guests</h1>
        <p className="text-gray-500 mt-1">
          All guest profiles and conversations
        </p>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              <th className="text-left px-6 py-4 text-sm font-semibold text-gray-600">
                Guest
              </th>
              <th className="text-left px-6 py-4 text-sm font-semibold text-gray-600">
                Type
              </th>
              <th className="text-left px-6 py-4 text-sm font-semibold text-gray-600">
                Language
              </th>
              <th className="text-left px-6 py-4 text-sm font-semibold text-gray-600">
                Sentiment
              </th>
              <th className="text-left px-6 py-4 text-sm font-semibold text-gray-600">
                Messages
              </th>
              <th className="text-left px-6 py-4 text-sm font-semibold text-gray-600">
                Last Active
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {guests.map((guest) => (
              <tr
                key={guest.id}
                className="hover:bg-gray-50 transition-colors"
              >
                <td className="px-6 py-4">
                  <Link
                    href={`/guests/${guest.id}`}
                    className="font-medium text-gray-900 hover:text-amber-600"
                  >
                    {guest.name || 'Unknown Guest'}
                  </Link>
                  <p className="text-xs text-gray-400">
                    {guest.phone_number}
                  </p>
                </td>
                <td className="px-6 py-4">
                  <span className="px-2 py-1 text-xs rounded-full bg-gray-100 text-gray-700">
                    {guest.guest_type || '—'}
                  </span>
                </td>
                <td className="px-6 py-4 text-sm text-gray-600">
                  {guest.language?.toUpperCase()}
                </td>
                <td className="px-6 py-4">
                  <span
                    className={`font-semibold ${sentimentColor(guest.satisfaction_score)}`}
                  >
                    {guest.satisfaction_score}/5
                  </span>
                </td>
                <td className="px-6 py-4 text-sm text-gray-600">
                  {guest.total_messages}
                </td>
                <td className="px-6 py-4 text-sm text-gray-400">
                  {timeAgo(guest.updated_at)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
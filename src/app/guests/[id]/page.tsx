'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import ConversationView from '@/components/ConversationView';
import { sentimentColor } from '@/lib/utils';

interface Guest {
  id: string;
  name: string | null;
  phone_number: string;
  language: string;
  guest_type: string | null;
  preferences: Record<string, any>;
  satisfaction_score: number;
  total_messages: number;
  room_number: string | null;
  check_in: string | null;
  check_out: string | null;
  created_at: string;
}

export default function GuestDetailPage() {
  const { id } = useParams();
  const [guest, setGuest] = useState<Guest | null>(null);

  useEffect(() => {
    fetchGuest();

    const channel = supabase
      .channel(`guest-${id}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'guests',
          filter: `id=eq.${id}`,
        },
        (payload) => setGuest(payload.new as Guest),
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [id]);

  async function fetchGuest() {
    const { data } = await supabase
      .from('guests')
      .select('*')
      .eq('id', id)
      .single();

    if (data) setGuest(data);
  }

  if (!guest) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-gray-400">Loading guest profile...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            {guest.name || 'Unknown Guest'}
          </h1>
          <p className="text-gray-500 mt-1">{guest.phone_number}</p>
        </div>
        <div
          className={`text-4xl font-bold ${sentimentColor(guest.satisfaction_score)}`}
        >
          {guest.satisfaction_score}/5
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Guest Info */}
        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <h3 className="font-semibold text-gray-900 mb-4">
            👤 Guest Profile
          </h3>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-500">Type</span>
              <span className="font-medium">
                {guest.guest_type || '—'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Language</span>
              <span className="font-medium">
                {guest.language?.toUpperCase()}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Room</span>
              <span className="font-medium">
                {guest.room_number || '—'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Messages</span>
              <span className="font-medium">{guest.total_messages}</span>
            </div>
            {guest.preferences &&
              Object.keys(guest.preferences).length > 0 && (
                <div className="pt-3 border-t">
                  <p className="text-gray-500 mb-2">Preferences</p>
                  {guest.preferences.interests && (
                    <div className="flex flex-wrap gap-1">
                      {guest.preferences.interests.map(
                        (interest: string) => (
                          <span
                            key={interest}
                            className="px-2 py-1 text-xs bg-amber-100 text-amber-800 rounded-full"
                          >
                            {interest}
                          </span>
                        ),
                      )}
                    </div>
                  )}
                  {guest.preferences.special_occasion && (
                    <p className="mt-2 text-amber-600 font-medium">
                      🎉 {guest.preferences.special_occasion}
                    </p>
                  )}
                </div>
              )}
          </div>
        </div>

        {/* Conversation */}
        <div className="lg:col-span-2">
          <ConversationView guestId={guest.id} />
        </div>
      </div>
    </div>
  );
}
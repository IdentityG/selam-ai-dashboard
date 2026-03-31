'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { sentimentBg, timeAgo } from '@/lib/utils';

interface Message {
  id: string;
  role: 'guest' | 'assistant';
  content: string;
  sentiment_score: number | null;
  created_at: string;
}

export default function ConversationView({ guestId }: { guestId: string }) {
  const [messages, setMessages] = useState<Message[]>([]);

  useEffect(() => {
    fetchMessages();

    // Real-time new messages
    const channel = supabase
      .channel(`conversation-${guestId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `guest_id=eq.${guestId}`,
        },
        (payload) => {
          setMessages((prev) => [...prev, payload.new as Message]);
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [guestId]);

  async function fetchMessages() {
    const { data } = await supabase
      .from('messages')
      .select('*')
      .eq('guest_id', guestId)
      .order('created_at', { ascending: true });

    if (data) setMessages(data);
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      <div className="bg-gray-900 text-white px-6 py-4">
        <h3 className="font-semibold">💬 Live Conversation</h3>
      </div>

      <div className="p-4 space-y-4 max-h-[600px] overflow-y-auto bg-gray-50">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.role === 'guest' ? 'justify-start' : 'justify-end'}`}
          >
            <div
              className={`max-w-[75%] rounded-2xl px-4 py-3 ${
                msg.role === 'guest'
                  ? 'bg-white border border-gray-200 rounded-bl-md'
                  : 'bg-amber-600 text-white rounded-br-md'
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-semibold opacity-70">
                  {msg.role === 'guest' ? '👤 Guest' : '☕ Selam'}
                </span>
                {msg.role === 'guest' && msg.sentiment_score && (
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full ${sentimentBg(msg.sentiment_score)}`}
                  >
                    {msg.sentiment_score}/5
                  </span>
                )}
              </div>
              <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
              <p
                className={`text-xs mt-2 ${msg.role === 'guest' ? 'text-gray-400' : 'text-amber-200'}`}
              >
                {timeAgo(msg.created_at)}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
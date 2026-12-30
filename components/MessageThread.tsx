"use client";

import { useEffect, useMemo, useState } from "react";
import { Send } from "lucide-react";
import { sendMessage } from "@/app/actions";
import { createClient } from "@/lib/supabase/client";

type Message = {
  id: string;
  match_id: string;
  sender_id: string;
  body: string;
  created_at: string;
};

export function MessageThread({
  matchId,
  currentUserId,
  peerName,
  initialMessages,
}: {
  matchId: string;
  currentUserId: string;
  peerName: string;
  initialMessages: Message[];
}) {
  const supabase = useMemo(() => createClient(), []);
  const [messages, setMessages] = useState(initialMessages);
  const sendToMatch = sendMessage.bind(null, matchId);

  useEffect(() => {
    setMessages(initialMessages);
  }, [initialMessages]);

  useEffect(() => {
    const channel = supabase
      .channel(`messages:${matchId}`)
      .on("postgres_changes", {
        event: "INSERT",
        schema: "public",
        table: "messages",
        filter: `match_id=eq.${matchId}`,
      }, (payload) => {
        const row = payload.new;
        if (
          typeof row.id !== "string" ||
          typeof row.match_id !== "string" ||
          typeof row.sender_id !== "string" ||
          typeof row.body !== "string" ||
          typeof row.created_at !== "string"
        ) return;

        const incoming: Message = {
          id: row.id,
          match_id: row.match_id,
          sender_id: row.sender_id,
          body: row.body,
          created_at: row.created_at,
        };
        setMessages((current) => current.some((message) => message.id === incoming.id)
          ? current
          : [...current, incoming]);
      })
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [matchId, supabase]);

  return (
    <div className="chat-panel">
      <header className="chat-heading">
        <span className="match-avatar">{peerName.slice(0, 1).toUpperCase()}</span>
        <span>
          <strong>{peerName}</strong>
          <span className="chat-status"><span className="online-dot" /> Your mutual match</span>
        </span>
      </header>
      <div className="message-list" aria-live="polite">
        {messages.length ? messages.map((message) => {
          const mine = message.sender_id === currentUserId;
          return (
            <div className={`message-bubble${mine ? " mine" : ""}`} key={message.id}>
              {message.body}
              <time className="message-time" dateTime={message.created_at}>
                {new Date(message.created_at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}
              </time>
            </div>
          );
        }) : (
          <p className="chat-empty">No messages yet. Start with something you both have in common.</p>
        )}
      </div>
      <form action={sendToMatch} className="conversation-form">
        <input
          name="body"
          type="text"
          maxLength={2000}
          placeholder={`Send ${peerName} a thoughtful hello...`}
          aria-label="Message"
          required
        />
        <button type="submit" className="button" aria-label="Send message"><Send size={17} /></button>
      </form>
    </div>
  );
}
